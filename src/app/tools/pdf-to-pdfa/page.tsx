import type { Metadata } from "next";
import { ServerConvertTool } from "@/components/tools/server-convert";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("pdf-to-pdfa");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PdfToPdfaPage() {
  return (
    <ToolPage slug="pdf-to-pdfa">
      <ServerConvertTool tool="pdf-to-pdfa" />
    </ToolPage>
  );
}
