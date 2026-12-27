import type { Metadata } from "next";
import { ServerConvertTool } from "@/components/tools/server-convert";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("pdf-to-powerpoint");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PdfToPowerpointPage() {
  return (
    <ToolPage slug="pdf-to-powerpoint">
      <ServerConvertTool tool="pdf-to-powerpoint" />
    </ToolPage>
  );
}
