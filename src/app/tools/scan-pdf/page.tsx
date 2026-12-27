import type { Metadata } from "next";
import { ImagesToPdfTool } from "@/components/tools/images-to-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("scan-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function ScanPdfPage() {
  return (
    <ToolPage slug="scan-pdf">
      <ImagesToPdfTool variant="scan" />
    </ToolPage>
  );
}
