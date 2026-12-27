import type { Metadata } from "next";
import { PdfToExcelTool } from "@/components/tools/pdf-to-excel";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("pdf-to-excel");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PdfToExcelPage() {
  return (
    <ToolPage slug="pdf-to-excel">
      <PdfToExcelTool />
    </ToolPage>
  );
}
