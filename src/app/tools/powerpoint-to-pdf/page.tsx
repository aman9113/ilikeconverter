import type { Metadata } from "next";
import { ServerConvertTool } from "@/components/tools/server-convert";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("powerpoint-to-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function PowerpointToPdfPage() {
  return (
    <ToolPage slug="powerpoint-to-pdf">
      <ServerConvertTool tool="powerpoint-to-pdf" />
    </ToolPage>
  );
}
