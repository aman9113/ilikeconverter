import type { Metadata } from "next";
import { SelectPagesTool } from "@/components/tools/select-pages-tool";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("extract-pages");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function ExtractPagesPage() {
  return (
    <ToolPage slug="extract-pages">
      <SelectPagesTool mode="extract" />
    </ToolPage>
  );
}
