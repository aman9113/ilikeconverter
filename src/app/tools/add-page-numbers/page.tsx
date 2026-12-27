import type { Metadata } from "next";
import { AddPageNumbersTool } from "@/components/tools/add-page-numbers";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("add-page-numbers");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function AddPageNumbersPage() {
  return (
    <ToolPage slug="add-page-numbers">
      <AddPageNumbersTool />
    </ToolPage>
  );
}
