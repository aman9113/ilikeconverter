import type { Metadata } from "next";
import { SplitPdfTool } from "@/components/tools/split-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("split-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function SplitPdfPage() {
  return (
    <ToolPage slug="split-pdf">
      <SplitPdfTool />
    </ToolPage>
  );
}
