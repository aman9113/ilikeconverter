import type { Metadata } from "next";
import { OrganizePdfTool } from "@/components/tools/organize-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("organize-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function OrganizePdfPage() {
  return (
    <ToolPage slug="organize-pdf">
      <OrganizePdfTool />
    </ToolPage>
  );
}
