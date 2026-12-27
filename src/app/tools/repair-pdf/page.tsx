import type { Metadata } from "next";
import { RepairPdfTool } from "@/components/tools/repair-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("repair-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function RepairPdfPage() {
  return (
    <ToolPage slug="repair-pdf">
      <RepairPdfTool />
    </ToolPage>
  );
}
