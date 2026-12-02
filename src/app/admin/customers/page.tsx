"use client";

import { useEffect, useState } from "react";
import { api, inrs, Page, when } from "@/components/admin/kit";

type Customer = { id: string; name: string; phone: string; email: string; createdAt: number; lastLoginAt: number; orders: number; amount: number };

/** Accounts and how much each has bought. */
export default function CustomersAdmin() {
  const [rows, setRows] = useState<Customer[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    api<Customer[]>("/api/admin/customers").then(setRows).catch(() => {});
  }, []);
  const shown = rows?.filter((c) => `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page title="Customers" intro={rows ? `${rows.length} accounts` : undefined} actions={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, email" className="h-10 rounded-full bg-white px-4 text-sm ring-1 ring-stone-900/10" />}>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-900/5">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-stone-500">
            <tr>
              {["Name", "Phone", "Email", "Joined", "Last sign-in", "Orders", "Spent"].map((h) => (
                <th key={h} className="px-3 py-2 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown?.map((c) => (
              <tr key={c.id} className="border-t border-stone-100">
                <td className="px-3 py-2">{c.name || "—"}</td>
                <td className="px-3 py-2">{c.phone ? `+${c.phone}` : ""}</td>
                <td className="px-3 py-2">{c.email}</td>
                <td className="px-3 py-2 whitespace-nowrap">{when(c.createdAt)}</td>
                <td className="px-3 py-2 whitespace-nowrap">{when(c.lastLoginAt)}</td>
                <td className="px-3 py-2 tabular-nums">{c.orders}</td>
                <td className="px-3 py-2 tabular-nums">{inrs(c.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
