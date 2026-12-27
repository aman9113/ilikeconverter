import type { Metadata } from "next";
import { SelectPagesTool } from "@/components/tools/select-pages-tool";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("remove-pages");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function RemovePagesPage() {
  return (
    <ToolPage slug="remove-pages">
      <SelectPagesTool mode="remove" />
    </ToolPage>
  );
}
