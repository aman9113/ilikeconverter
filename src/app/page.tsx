import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Star } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ToolCard } from "@/components/tool-card";
import { faqItems, toolCategories, tools } from "@/data/tools";

const featureHighlights = [
  { title: "Fast processing", text: "Most tools work in seconds, right in your browser." },
  { title: "Private by design", text: "Most tools run on your device, so your files never leave it." },
  { title: "No sign-up needed", text: "Open a tool and start working. No account required." },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-slate-50 text-slate-900">
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-[36px] bg-gradient-to-br from-[#f8f5f2] via-white to-[#eef5ff] p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)] ring-1 ring-slate-200 sm:p-10 lg:p-14">
            <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" /> PDF tools for work & life
                </div>
                <h1 className="mt-6 max-w-xl text-4xl font-black tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                  Every PDF tool you need, in one simple workspace.
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
                  Merge, split, compress, convert, edit, sign and protect documents in seconds. A clean, fast PDF experience for personal and business use.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link href="/tools/merge-pdf" className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
                    Start free
                  </Link>
                  <Link href="/tools" className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
                    Browse all tools
                  </Link>
                </div>
                <div className="mt-8 flex items-center gap-6 text-sm text-slate-600">
                  <div className="flex items-center gap-2"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Free to use</div>
                  <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Private by design</div>
                </div>
              </div>

              <div className="rounded-[32px] border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div className="flex gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-400" />
                    <span className="h-3 w-3 rounded-full bg-amber-400" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400" />
                  </div>
                  <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">workspace</div>
                </div>
                <div className="space-y-4 p-5">
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-500">
                      <span>Upload</span>
                      <span>2 files</span>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 text-lg font-black text-white">A</div>
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-lg font-black text-white">B</div>
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-lg font-black text-white">+</div>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-950 p-4 text-sm text-slate-200">
                    <div className="mb-3 text-xs uppercase tracking-[0.2em] text-slate-400">Result</div>
                    <div className="rounded-xl bg-slate-800 p-3 font-mono text-xs leading-6 text-sky-200">
                      <div>{"// merged.pdf"}</div>
                      <div>{"status: ready"}</div>
                      <div>{"pages: 28"}</div>
                      <div>{"size: 2.4 MB"}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {featureHighlights.map((feature) => (
              <div key={feature.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 inline-flex rounded-2xl bg-slate-100 p-2 text-slate-800"><CheckCircle2 className="h-5 w-5" /></div>
                <h2 className="text-xl font-bold text-slate-900">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Popular tools</p>
              <h2 className="mt-2 text-3xl font-black text-slate-900">Everything for your PDF workflow</h2>
            </div>
            <Link href="/tools" className="hidden items-center gap-2 text-sm font-semibold text-slate-700 sm:inline-flex">
              Explore all tools <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {[...tools].sort((a, b) => Number(b.available) - Number(a.available)).map((tool) => (
              <ToolCard key={tool.slug} name={tool.name} description={tool.description} accent={tool.accent} href={tool.href} available={tool.available} />
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-center justify-between gap-3">
            <h2 className="text-3xl font-black text-slate-900">Browse by category</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {toolCategories.map((category) => {
              const items = tools.filter((tool) => tool.category === category.name).slice(0, 3);
              return (
                <div key={category.slug} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-700">{category.name}</div>
                  <ul className="space-y-3">
                    {items.map((tool) => (
                      <li key={tool.slug}>
                        <Link href={tool.href} className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                          <span>{tool.name}</span>
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[32px] bg-slate-900 p-8 text-white shadow-xl">
              <div className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Why choose us</div>
              <h2 className="mt-6 text-3xl font-black">Built for professionals and everyday users.</h2>
              <div className="mt-8 space-y-5">
                {[
                  "Clean, responsive interface on every device.",
                  "Most tools run in your browser, so documents never leave your device.",
                  "Every tool page says exactly how your file is handled.",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400" />
                    <p className="text-slate-200">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {[
                { title: "1. Upload", desc: "Drag and drop or browse from your device." },
                { title: "2. Arrange", desc: "Put your files in the order you want them to appear." },
                { title: "3. Download", desc: "Save the finished file in seconds." },
              ].map((step) => (
                <div key={step.title} className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-lg font-black text-white">{step.title.charAt(0)}</div>
                  <h3 className="text-xl font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="mb-8 max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">Simple plans</p>
              <h2 className="mt-2 text-3xl font-black text-slate-900">Choose the right level for your workflow</h2>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {[
                { plan: "Free", price: "$0", details: ["All live tools", "No account needed", "Files processed in your browser"], featured: false, available: true },
                { plan: "Pro", price: "$12", details: ["Unlimited tool access", "Priority processing", "Advanced settings"], featured: true, available: false },
                { plan: "Business", price: "$29", details: ["Team workspaces", "Admin controls", "Custom integrations"], featured: false, available: false },
              ].map((option) => (
                <div key={option.plan} className={`rounded-[28px] border p-6 ${option.featured ? "border-slate-900 bg-slate-900 text-white shadow-xl" : "border-slate-200 bg-slate-50 text-slate-900"}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">{option.plan}</h3>
                    {option.featured ? <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-300">Popular</span> : null}
                  </div>
                  <div className="mt-6 text-4xl font-black">{option.price}<span className="text-base font-medium opacity-70">/mo</span></div>
                  <ul className="mt-6 space-y-3 text-sm">
                    {option.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400" />{detail}</li>
                    ))}
                  </ul>
                  {option.available ? (
                    <Link href="/tools/merge-pdf" className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-4 py-3 text-sm font-semibold transition ${option.featured ? "bg-white text-slate-900 hover:bg-slate-100" : "bg-slate-900 text-white hover:bg-slate-800"}`}>
                      Start free
                    </Link>
                  ) : (
                    <span aria-disabled="true" className={`mt-8 inline-flex w-full cursor-not-allowed items-center justify-center rounded-full px-4 py-3 text-sm font-semibold ${option.featured ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"}`}>
                      Coming soon
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">FAQ</p>
            <h2 className="mt-2 text-3xl font-black text-slate-900">Everything you need to know</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {faqItems.map((item) => (
              <div key={item.question} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">{item.question}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
          <div className="rounded-[32px] bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 p-8 text-white shadow-xl sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-100">Ready to work smarter?</p>
                <h2 className="mt-2 text-3xl font-black">Turn your PDFs into a productive workflow.</h2>
              </div>
              <Link href="/tools/merge-pdf" className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100">
                Start now
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
