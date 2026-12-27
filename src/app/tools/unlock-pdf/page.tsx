import type { Metadata } from "next";
import { UnlockPdfTool } from "@/components/tools/unlock-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("unlock-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function UnlockPdfPage() {
  return (
    <ToolPage slug="unlock-pdf">
      <UnlockPdfTool />
    </ToolPage>
  );
}
