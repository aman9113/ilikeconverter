import type { Metadata } from "next";
import { ProtectPdfTool } from "@/components/tools/protect-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("protect-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function ProtectPdfPage() {
  return (
    <ToolPage slug="protect-pdf">
      <ProtectPdfTool />
    </ToolPage>
  );
}
