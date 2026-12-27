import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function ToolCard({
  name,
  description,
  accent,
  href,
  available,
}: {
  name: string;
  description: string;
  accent: string;
  href: string;
  available: boolean;
}) {
  return (
    <Link
      href={href}
      className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} ${available ? "" : "opacity-60"}`}>
          <span className="text-lg font-black text-white">{name.charAt(0)}</span>
        </div>
        {available ? null : (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Coming soon</span>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-slate-900">{name}</h3>
        <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-700" />
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </Link>
  );
}
