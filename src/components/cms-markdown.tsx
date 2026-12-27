import ReactMarkdown from "react-markdown";

export function CmsMarkdown({ children }: { children: string }) {
  return (
    <div className="space-y-4 text-slate-600 [&_a]:font-medium [&_a]:text-blue-700 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-slate-900 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-slate-900 [&_li]:ml-6 [&_li]:list-disc [&_ol_li]:list-decimal [&_p]:leading-8 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-slate-100 [&_ul]:space-y-2">
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
