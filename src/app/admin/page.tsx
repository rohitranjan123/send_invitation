"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Card, inrs, Page } from "@/components/admin/kit";

type Overview = {
  today: { orders: number; revenue: number };
  week: { orders: number; revenue: number };
  month: { orders: number; revenue: number };
  all: { orders: number; revenue: number };
  customers: number;
  newMessages: number;
  topTemplates: { id: string; name: string; orders: number; revenue: number }[];
  sources: { source: string; visits: number; orders: number; revenue: number }[];
};

/** Sales, buyers, sources and what needs attention, at a glance. */
export default function AdminHome() {
  const [d, setD] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Overview>("/api/admin/overview").then(setD).catch((e) => setError(e.message));
  }, []);
  return (
    <Page title="Dashboard" intro="Everything on the site is managed from here: prices, sales, offers, templates, features, content and SEO.">
      {error && <p className="text-destructive">{error}</p>}
      {d && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {(
              [
                ["Today", d.today],
                ["Last 7 days", d.week],
                ["Last 30 days", d.month],
                ["All time", d.all],
              ] as const
            ).map(([label, v]) => (
              <Card key={label}>
                <p className="text-sm text-stone-500">{label}</p>
                <p className="font-display text-4xl">{inrs(v.revenue)}</p>
                <p className="text-sm text-stone-600">{v.orders} paid orders</p>
              </Card>
            ))}
            <Card>
              <p className="text-sm text-stone-500">Customers</p>
              <p className="font-display text-4xl">{d.customers}</p>
              <Link href="/admin/messages" className={`text-sm ${d.newMessages ? "font-medium text-[#7a1230]" : "text-stone-600"}`}>
                {d.newMessages} new message{d.newMessages === 1 ? "" : "s"}
              </Link>
            </Card>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Best-selling templates">
              <table className="w-full text-sm">
                <thead className="text-left text-stone-500">
                  <tr>
                    <th className="py-1 font-normal">Template</th>
                    <th className="py-1 text-right font-normal">Orders</th>
                    <th className="py-1 text-right font-normal">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {d.topTemplates.map((t) => (
                    <tr key={t.id} className="border-t border-stone-100">
                      <td className="py-1.5">
                        <Link href={`/admin/templates/${t.id}`} className="hover:underline">
                          {t.name}
                        </Link>
                      </td>
                      <td className="py-1.5 text-right tabular-nums">{t.orders}</td>
                      <td className="py-1.5 text-right tabular-nums">{inrs(t.revenue)}</td>
                    </tr>
                  ))}
                  {!d.topTemplates.length && (
                    <tr>
                      <td colSpan={3} className="py-3 text-stone-500">
                        No sales yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Card>
            <Card title="Where visitors and buyers come from">
              <p className="-mt-2 text-xs text-stone-500">From utm_source on links (shares add it automatically), first visit wins.</p>
              <table className="w-full text-sm">
                <thead className="text-left text-stone-500">
                  <tr>
                    <th className="py-1 font-normal">Source</th>
                    <th className="py-1 text-right font-normal">Visits</th>
                    <th className="py-1 text-right font-normal">Orders</th>
                    <th className="py-1 text-right font-normal">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {d.sources.map((s) => (
                    <tr key={s.source} className="border-t border-stone-100">
                      <td className="py-1.5">{s.source}</td>
                      <td className="py-1.5 text-right tabular-nums">{s.visits}</td>
                      <td className="py-1.5 text-right tabular-nums">{s.orders}</td>
                      <td className="py-1.5 text-right tabular-nums">{inrs(s.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}
