import type { Metadata } from "next";
import { PdfToMarkdownTool } from "@/components/tools/pdf-to-markdown";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("pdf-to-markdown");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PdfToMarkdownPage() {
  return (
    <ToolPage slug="pdf-to-markdown">
      <PdfToMarkdownTool />
    </ToolPage>
  );
}
