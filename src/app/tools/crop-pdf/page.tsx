import type { Metadata } from "next";
import { CropPdfTool } from "@/components/tools/crop-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("crop-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function CropPdfPage() {
  return (
    <ToolPage slug="crop-pdf">
      <CropPdfTool />
    </ToolPage>
  );
}
