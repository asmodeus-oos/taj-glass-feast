import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, TrendingUp, Wallet } from "lucide-react";

import { useI18n } from "@/i18n";
import { getAdminAnalytics } from "@/lib/admin.functions";
import { formatPrice } from "@/lib/format";

export function AdminAnalytics() {
  const { lang } = useI18n();
  const fetchAnalytics = useServerFn(getAdminAnalytics);
  const query = useQuery({
    queryKey: ["admin-analytics", 14],
    queryFn: () => fetchAnalytics({ data: { days: 14 } }),
  });

  const data = query.data;
  const maxRevenue = data ? Math.max(1, ...data.byDay.map((d) => d.revenue)) : 1;

  if (query.isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted/40" />
        ))}
      </div>
    );
  }
  if (!data) return null;

  const stat = [
    {
      icon: Wallet,
      label: lang === "ar" ? "إجمالي المبيعات (14 يوم)" : "Revenue (14 days)",
      value: formatPrice(data.revenue, lang),
    },
    {
      icon: BarChart3,
      label: lang === "ar" ? "عدد الطلبات" : "Orders",
      value: String(data.orderCount),
    },
    {
      icon: TrendingUp,
      label: lang === "ar" ? "متوسط قيمة الطلب" : "Avg. order value",
      value: formatPrice(data.avgOrderValue, lang),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {stat.map(({ icon: Icon, label, value }) => (
          <div key={label} className="glass-card rounded-3xl p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
              <Icon className="size-4 text-accent" />
              {label}
            </div>
            <p className="num mt-2 text-2xl font-black text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {/* Revenue bar chart (last 14 days) */}
      <div className="glass-card rounded-3xl p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-black text-foreground">
          {lang === "ar" ? "المبيعات اليومية" : "Daily revenue"}
        </h3>
        <div className="flex h-40 items-end gap-1.5">
          {data.byDay.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-accent/50 to-accent transition-all"
                style={{ height: `${Math.max(2, (d.revenue / maxRevenue) * 100)}%` }}
                title={`${d.date}: ${formatPrice(d.revenue, lang)} · ${d.orders}`}
              />
              <span className="num text-[9px] text-muted-foreground">{d.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top items */}
      <div className="glass-card rounded-3xl p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-black text-foreground">
          {lang === "ar" ? "الأطباق الأكثر مبيعاً" : "Top selling items"}
        </h3>
        {data.topItems.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {lang === "ar" ? "لا توجد بيانات بعد" : "No data yet"}
          </p>
        ) : (
          <ul className="space-y-2">
            {data.topItems.map((it, i) => (
              <li key={it.name} className="flex items-center gap-3 text-xs">
                <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-black text-accent">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate font-bold text-foreground">{it.name}</span>
                <span className="num shrink-0 text-muted-foreground">{it.qty}×</span>
                <span className="num shrink-0 font-black text-accent">
                  {formatPrice(it.revenue, lang)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
