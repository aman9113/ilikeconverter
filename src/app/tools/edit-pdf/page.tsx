import type { Metadata } from "next";
import { EditPdfTool } from "@/components/tools/edit-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("edit-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function EditPdfPage() {
  return (
    <ToolPage slug="edit-pdf">
      <EditPdfTool />
    </ToolPage>
  );
}
