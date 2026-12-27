import type { Metadata } from "next";
import { PdfMergeTool } from "@/components/pdf-merge-tool";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("merge-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function MergePdfPage() {
  return (
    <ToolPage slug="merge-pdf">
      <PdfMergeTool />
    </ToolPage>
  );
}
