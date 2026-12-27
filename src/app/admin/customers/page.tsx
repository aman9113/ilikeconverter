import Link from "next/link";
import { requireCmsAdmin } from "@/lib/cms-auth";

function date(value: string | null) {
  return value ? new Date(value).toISOString().slice(0, 16).replace("T", " ") : "Never";
}

export default async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  const { supabase } = await requireCmsAdmin();
  const n = Number((await searchParams).page);
  const page = Number.isInteger(n) && n > 0 && n < 2147483647 ? n : 1;
  const { data, error } = await supabase.rpc("list_customer_accounts", { page_number: page });
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <Link href="/admin" className="text-blue-700">← Website admin</Link>
      <h1 className="mt-6 text-3xl font-black">Customer accounts</h1>
      <p className="mt-2 text-sm text-slate-600">Newest first. All times are in UTC. Administrator accounts are excluded.</p>
      {error ? <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-4">
        {error.code === "PGRST202" ? "The customer directory needs the Supabase customer_directory migration." : "Unable to load accounts. Please try again."}
      </p> : !data?.length ? <p className="mt-8">No accounts on this page.</p> :
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100"><tr>{["Name","Email","Registered","Email status","Last login"].map(label => <th key={label} className="p-4">{label}</th>)}</tr></thead>
          <tbody>{data.slice(0,25).map(row => <tr key={row.id} className="border-t border-slate-200">
            <td className="max-w-xs break-words p-4">{row.full_name || "—"}</td>
            <td className="p-4">{row.email}</td>
            <td className="whitespace-nowrap p-4">{date(row.registered)}</td>
            <td className="p-4">{row.verified ? "Verified" : "Pending"}</td>
            <td className="whitespace-nowrap p-4">{date(row.last_login)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      <nav className="mt-6 flex gap-5 text-blue-700">
        {page > 1 && <Link href={"/admin/customers?page=" + (page - 1)}>Previous</Link>}
        {data && data.length > 25 && <Link href={"/admin/customers?page=" + (page + 1)}>Next</Link>}
      </nav>
    </main>
  );
}
