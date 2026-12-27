import type { Metadata } from "next";
import { PdfToJpgTool } from "@/components/tools/pdf-to-jpg";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("pdf-to-jpg");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PdfToJpgPage() {
  return (
    <ToolPage slug="pdf-to-jpg">
      <PdfToJpgTool />
    </ToolPage>
  );
}
