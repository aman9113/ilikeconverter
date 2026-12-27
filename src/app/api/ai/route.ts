import Anthropic, { CredentialsError } from "@anthropic-ai/sdk";
import { ERROR_MARKER } from "@/lib/ai-shared";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

// Base64 grows files by a third; the API accepts requests up to 32 MB.
const MAX_BYTES = 20 * 1024 * 1024;
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-6";

const LENGTHS = {
  short: "a short summary: a one-sentence overview and 3 to 5 key points",
  medium: "a summary with a short overview paragraph, 5 to 8 key points, and any important numbers, dates, names or decisions",
  detailed: "a detailed summary organized by the document's own sections, with key points under each section heading, followed by important numbers, dates, decisions and action items",
} as const;

function buildPrompt(mode: string, form: FormData): string | null {
  if (mode === "summary") {
    const length = String(form.get("length") ?? "medium") as keyof typeof LENGTHS;
    const language = String(form.get("language") ?? "").trim() || "the same language as the document";
    if (!(length in LENGTHS)) return null;
    return `Write ${LENGTHS[length]} of the attached PDF. Write it in ${language}. Use Markdown headings and bullet points. Base everything only on the document; if something is unclear or missing, say so rather than guessing. Output only the summary.`;
  }
  if (mode === "translate") {
    const language = String(form.get("language") ?? "").trim();
    if (!language || language.length > 40) return null;
    return `Translate the complete text of the attached PDF into ${language}. Translate everything, from the first page to the last, without summarizing or skipping anything. Keep the document's structure using Markdown: headings, paragraphs, bullet lists and tables. Keep names, numbers, codes and URLs unchanged. Output only the translation.`;
  }
  return null;
}

export async function POST(request: Request) {
  const limit = rateLimit(`ai:${clientIp(request)}`, Number(process.env.AI_REQUESTS_PER_HOUR ?? 10), 60 * 60 * 1000);
  if (!limit.ok) {
    return Response.json({ error: "You've reached the hourly limit for AI tools. Please try again later." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Send the file as multipart form data." }, { status: 400 });
  }
  const file = form.get("file");
  const mode = String(form.get("mode") ?? "");
  if (!(file instanceof File)) return Response.json({ error: "No file was uploaded." }, { status: 400 });
  if (!file.name.toLowerCase().endsWith(".pdf")) return Response.json({ error: "Please upload a PDF." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "AI tools accept PDFs up to 20 MB." }, { status: 413 });
  const prompt = buildPrompt(mode, form);
  if (!prompt) return Response.json({ error: "Invalid options." }, { status: 400 });

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const client = new Anthropic();
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));
      try {
        const stream = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 64000,
          output_config: { effort: "medium" },
          // If a safety classifier declines, the API retries on a fallback model in the same call.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          messages: [
            {
              role: "user",
              content: [
                { type: "document", source: { type: "base64", media_type: "application/pdf", data } },
                { type: "text", text: prompt },
              ],
            },
          ],
        });
        stream.on("text", (delta) => send(delta));
        const message = await stream.finalMessage();
        if (message.stop_reason === "max_tokens") {
          send("\n\n_(The output reached its maximum length. For very long documents, split the PDF and process each part.)_");
        } else if (message.stop_reason === "refusal") {
          send(`\n${ERROR_MARKER}This document can't be processed by the AI tools.`);
        }
      } catch (error) {
        console.error("AI request failed", error);
        let message = "The AI service is unavailable right now. Please try again later.";
        if (error instanceof CredentialsError || error instanceof Anthropic.AuthenticationError) message = "The AI tools are not configured yet: the server has no valid Anthropic API key.";
        else if (error instanceof Anthropic.RateLimitError) message = "The AI service is busy. Please try again in a minute.";
        else if (error instanceof Anthropic.BadRequestError) message = "This PDF couldn't be processed. It may be too long (over 600 pages), damaged or password-protected.";
        send(`\n${ERROR_MARKER}${message}`);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
