import type { Metadata } from "next";
import { RotatePdfTool } from "@/components/tools/rotate-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("rotate-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function RotatePdfPage() {
  return (
    <ToolPage slug="rotate-pdf">
      <RotatePdfTool />
    </ToolPage>
  );
}
