import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Contact</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">Talk to our team</h1>
          <div className="mt-6 space-y-4 text-slate-600">
            <p>
              Email:{" "}
              <a className="text-slate-900 underline" href="mailto:amansinghajay222@gmail.com">
                amansinghajay222@gmail.com
              </a>
            </p>
            <p>
              Support:{" "}
              <a className="text-slate-900 underline" href="mailto:amansinghajay222@gmail.com">
                amansinghajay222@gmail.com
              </a>
            </p>
            <p>
              LinkedIn:{" "}
              <a
                className="text-slate-900 underline"
                href="https://www.linkedin.com/in/aman-singh-seo-expert-india/"
                target="_blank"
                rel="noopener noreferrer"
              >
                aman-singh-seo-expert-india
              </a>
            </p>
            <p>
              Github:{" "}
              <a
                className="text-slate-900 underline"
                href="https://github.com/aman9113"
                target="_blank"
                rel="noopener noreferrer"
              >
                aman9113
              </a>
            </p>
            <p>
              Contact Number:{" "}
              <a className="text-slate-900 underline" href="tel:+917355069113">
                +91 7355069113
              </a>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
