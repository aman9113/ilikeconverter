import type { Metadata } from "next";
import { PdfFormsTool } from "@/components/tools/pdf-forms";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("pdf-forms");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PdfFormsPage() {
  return (
    <ToolPage slug="pdf-forms">
      <PdfFormsTool />
    </ToolPage>
  );
}
