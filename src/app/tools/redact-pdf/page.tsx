import type { Metadata } from "next";
import { RedactPdfTool } from "@/components/tools/redact-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("redact-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function RedactPdfPage() {
  return (
    <ToolPage slug="redact-pdf">
      <RedactPdfTool />
    </ToolPage>
  );
}
