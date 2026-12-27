import { CONVERSIONS, ConversionError, convertWithLibreOffice } from "@/lib/server/libreoffice";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

const MAX_BYTES = 50 * 1024 * 1024;

export async function POST(request: Request) {
  const limit = rateLimit(`convert:${clientIp(request)}`, 30, 10 * 60 * 1000);
  if (!limit.ok) {
    return Response.json({ error: "Too many conversions. Please wait a few minutes and try again." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Send the file as multipart form data." }, { status: 400 });
  }
  const tool = String(form.get("tool") ?? "");
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file was uploaded." }, { status: 400 });
  if (!(tool in CONVERSIONS)) return Response.json({ error: "Unknown conversion." }, { status: 400 });
  if (file.size === 0) return Response.json({ error: "The file is empty." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Files up to 50 MB can be converted." }, { status: 413 });

  try {
    const { bytes, outExt, mime } = await convertWithLibreOffice(tool, file.name, new Uint8Array(await file.arrayBuffer()));
    const name = `${file.name.replace(/\.[^.]+$/, "") || "document"}${tool === "pdf-to-pdfa" ? "-pdfa" : ""}.${outExt}`;
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ConversionError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something went wrong during conversion." }, { status: 500 });
  }
}
