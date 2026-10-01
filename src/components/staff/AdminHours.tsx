import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { getBranchesForAdmin, updateBranchHours } from "@/lib/admin.functions";

const DAYS = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"] as const;
const DAY_LABELS: Record<(typeof DAYS)[number], { ar: string; en: string }> = {
  sat: { ar: "السبت", en: "Sat" },
  sun: { ar: "الأحد", en: "Sun" },
  mon: { ar: "الاثنين", en: "Mon" },
  tue: { ar: "الثلاثاء", en: "Tue" },
  wed: { ar: "الأربعاء", en: "Wed" },
  thu: { ar: "الخميس", en: "Thu" },
  fri: { ar: "الجمعة", en: "Fri" },
};

type Hours = Record<string, [string, string]>;

export function AdminHours() {
  const { lang } = useI18n();
  const queryClient = useQueryClient();
  const fetchBranches = useServerFn(getBranchesForAdmin);
  const saveHours = useServerFn(updateBranchHours);

  const branches = useQuery({ queryKey: ["admin-branches"], queryFn: () => fetchBranches() });
  const [branchId, setBranchId] = useState<string>("");
  const [hours, setHours] = useState<Hours>({});
  const [saving, setSaving] = useState(false);

  const branch = (branches.data ?? []).find((b: any) => b.id === branchId);

  useEffect(() => {
    if (!branchId && branches.data && branches.data.length > 0) {
      const first = branches.data[0];
      if (first) setBranchId(first.id);
    }
  }, [branches.data, branchId]);

  useEffect(() => {
    if (branch) setHours((branch.working_hours as Hours) ?? {});
  }, [branch]);

  const setDay = (day: string, idx: 0 | 1, value: string) => {
    setHours((prev) => {
      const current = prev[day] ?? ["10:00", "02:00"];
      const next: [string, string] = [current[0], current[1]];
      next[idx] = value;
      return { ...prev, [day]: next };
    });
  };

  const toggleDay = (day: string) => {
    setHours((prev) => {
      const copy = { ...prev };
      if (copy[day]) delete copy[day];
      else copy[day] = ["10:00", "02:00"];
      return copy;
    });
  };

  const save = async () => {
    if (!branchId) return;
    setSaving(true);
    try {
      await saveHours({ data: { branchId, workingHours: hours } });
      toast.success(lang === "ar" ? "تم حفظ مواعيد العمل" : "Opening hours saved");
      queryClient.invalidateQueries({ queryKey: ["admin-branches"] });
      queryClient.invalidateQueries({ queryKey: ["branch"] });
    } catch {
      toast.error(lang === "ar" ? "تعذر الحفظ" : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "rounded-lg border border-border bg-background px-2 py-1 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent";

  return (
    <div className="glass-card max-w-3xl rounded-3xl p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-black text-foreground">
          {lang === "ar" ? "مواعيد العمل" : "Opening hours"}
        </h2>
        {(branches.data ?? []).length > 1 ? (
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold"
          >
            {(branches.data ?? []).map((b: any) => (
              <option key={b.id} value={b.id}>
                {lang === "ar" ? b.name_ar : b.name_en}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <div className="space-y-2">
        {DAYS.map((day) => {
          const active = Boolean(hours[day]);
          return (
            <div
              key={day}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-background/50 p-3 text-xs"
            >
              <label className="flex w-32 items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleDay(day)}
                  className="size-4 rounded accent-accent"
                />
                {lang === "ar" ? DAY_LABELS[day].ar : DAY_LABELS[day].en}
              </label>
              {active ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={hours[day]?.[0] ?? "10:00"}
                    onChange={(e) => setDay(day, 0, e.target.value)}
                    className={inputClass}
                  />
                  <span className="text-muted-foreground">→</span>
                  <input
                    type="time"
                    value={hours[day]?.[1] ?? "02:00"}
                    onChange={(e) => setDay(day, 1, e.target.value)}
                    className={inputClass}
                  />
                </div>
              ) : (
                <span className="text-muted-foreground">{lang === "ar" ? "مغلق" : "Closed"}</span>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={saving || !branchId}
        onClick={save}
        className="tap mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-black text-accent-foreground shadow-md disabled:opacity-50"
      >
        <Save className="size-4" />
        {saving ? (lang === "ar" ? "جاري الحفظ…" : "Saving…") : lang === "ar" ? "حفظ" : "Save"}
      </button>
    </div>
  );
}
