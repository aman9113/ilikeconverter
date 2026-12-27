import type { Metadata } from "next";
import { OcrPdfTool } from "@/components/tools/ocr-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("ocr-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function OcrPdfPage() {
  return (
    <ToolPage slug="ocr-pdf">
      <OcrPdfTool />
    </ToolPage>
  );
}
