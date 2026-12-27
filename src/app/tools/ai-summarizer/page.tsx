import type { Metadata } from "next";
import { AiTool } from "@/components/tools/ai-tool";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("ai-summarizer");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function AiSummarizerPage() {
  return (
    <ToolPage slug="ai-summarizer">
      <AiTool mode="summary" />
    </ToolPage>
  );
}
