"use client";

import { useEffect, useState } from "react";
import { api, inrs, Page, when } from "@/components/admin/kit";

type Order = {
  id: string;
  templateId: string;
  plan: string;
  addons: string[];
  amount: number;
  price?: number;
  saleName?: string;
  discountKind?: string;
  couponCode?: string;
  discount?: number;
  credit?: number;
  status: string;
  provider: string;
  createdAt: number;
  paidAt?: number;
  attribution?: { source?: string; campaign?: string };
  buyer: { name: string; phone: string; email: string } | null;
};

/** Every order with what was bought, the discounts and the buyer. */
export default function OrdersAdmin() {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [status, setStatus] = useState("paid");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Order[]>(`/api/admin/orders${status ? `?status=${status}` : ""}`).then(setRows).catch((e) => setError(e.message));
  }, [status]);
  const total = rows?.filter((o) => o.status === "paid").reduce((s, o) => s + o.amount, 0) ?? 0;
  return (
    <Page title="Orders" intro={rows ? `${rows.length} orders · ${inrs(total)} paid` : undefined} actions={
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-full bg-white px-3 text-sm ring-1 ring-stone-900/10">
        <option value="paid">Paid</option>
        <option value="created">Not paid</option>
        <option value="">All</option>
      </select>
    }>
      {error && <p className="text-destructive">{error}</p>}
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-900/5">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="text-left text-stone-500">
            <tr>
              {["When", "Order", "Design", "Plan", "Buyer", "List", "Discounts", "Paid", "Source", "Via"].map((h) => (
                <th key={h} className="px-3 py-2 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows?.map((o) => (
              <tr key={o.id} className="border-t border-stone-100 align-top">
                <td className="px-3 py-2 whitespace-nowrap">{when(o.paidAt ?? o.createdAt)}</td>
                <td className="px-3 py-2 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td className="px-3 py-2">{o.templateId}</td>
                <td className="px-3 py-2">
                  {o.plan}
                  {o.addons.length ? ` + ${o.addons.join(", ")}` : ""}
                </td>
                <td className="px-3 py-2">{o.buyer ? `${o.buyer.name || "—"} ${o.buyer.phone ? `+${o.buyer.phone}` : o.buyer.email}` : "—"}</td>
                <td className="px-3 py-2 tabular-nums">{o.price ? inrs(o.price) : ""}</td>
                <td className="px-3 py-2 text-xs text-stone-600">
                  {[o.saleName, o.couponCode ? `code ${o.couponCode}` : o.discountKind, o.credit ? `credit ${inrs(o.credit)}` : ""].filter(Boolean).join(" · ")}
                </td>
                <td className="px-3 py-2 font-medium tabular-nums">{inrs(o.amount)}</td>
                <td className="px-3 py-2 text-xs">{o.attribution?.source ?? "direct"}</td>
                <td className="px-3 py-2 text-xs">{o.provider}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
