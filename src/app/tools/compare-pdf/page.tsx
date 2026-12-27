import type { Metadata } from "next";
import { ComparePdfTool } from "@/components/tools/compare-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("compare-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function ComparePdfPage() {
  return (
    <ToolPage slug="compare-pdf">
      <ComparePdfTool />
    </ToolPage>
  );
}
