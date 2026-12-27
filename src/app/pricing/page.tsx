import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Pricing</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">Simple plans that scale with your needs</h1>
          <p className="mt-4 text-lg text-slate-600">Every live tool is free today. Paid plans are coming soon.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { plan: "Free", price: "$0", details: ["All live tools", "No account needed", "Files processed in your browser"], available: true },
            { plan: "Pro", price: "$12", details: ["Unlimited access", "Fast processing", "Advanced settings"], available: false },
            { plan: "Business", price: "$29", details: ["Team workspaces", "Priority support", "Custom integrations"], available: false },
          ].map((option) => (
            <div key={option.plan} className="rounded-[30px] border border-slate-200 bg-white p-7 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-2xl font-black text-slate-900">{option.plan}</h2>
                {option.available ? null : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Coming soon</span>
                )}
              </div>
              <div className="mt-6 text-4xl font-black text-slate-900">{option.price}<span className="text-base font-medium text-slate-500">/mo</span></div>
              <ul className="mt-6 space-y-3 text-sm text-slate-600">
                {option.details.map((detail) => (
                  <li key={detail}>• {detail}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
