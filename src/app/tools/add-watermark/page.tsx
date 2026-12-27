import type { Metadata } from "next";
import { AddWatermarkTool } from "@/components/tools/add-watermark";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("add-watermark");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function AddWatermarkPage() {
  return (
    <ToolPage slug="add-watermark">
      <AddWatermarkTool />
    </ToolPage>
  );
}
