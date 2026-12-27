import type { Metadata } from "next";
import { SignPdfTool } from "@/components/tools/sign-pdf";
import { ToolPage } from "@/components/tool-page";
import { getTool } from "@/data/tools";
import { getToolMetadata } from "@/lib/cms";

const tool = getTool("sign-pdf");

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return getToolMetadata(tool.slug, `${tool.name} | iLikeConverter`, tool.description);
}

export default function SignPdfPage() {
  return (
    <ToolPage slug="sign-pdf">
      <SignPdfTool />
    </ToolPage>
  );
}
