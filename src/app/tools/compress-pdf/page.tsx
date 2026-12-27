import type { Metadata } from "next";
import { CompressPdfTool } from "@/components/tools/compress-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("compress-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function CompressPdfPage() {
  return (
    <ToolPage slug="compress-pdf">
      <CompressPdfTool />
    </ToolPage>
  );
}
