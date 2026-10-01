const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

/** Working hours may cross midnight ("10:00" -> "02:00"). */
export function isOpenNow(
  hours: Record<string, [string, string]> | null | undefined,
  now = new Date(),
) {
  if (!hours) return false;
  const minutes = now.getHours() * 60 + now.getMinutes();

  const check = (dayKey: string, offsetDay: boolean) => {
    const range = hours[dayKey];
    if (!range) return false;
    const [open, close] = range;
    const toMin = (s: string) => {
      const [h = 0, m = 0] = s.split(":").map(Number);
      return h * 60 + m;
    };
    const start = toMin(open);
    let end = toMin(close);
    const crosses = end <= start;
    if (crosses) end += 24 * 60;
    const value = offsetDay ? minutes + 24 * 60 : minutes;
    return value >= start && value < end;
  };

  const todayKey = DAYS[now.getDay()] ?? "sun";
  const yesterdayKey = DAYS[(now.getDay() + 6) % 7] ?? "sun";
  return check(todayKey, false) || check(yesterdayKey, true);
}

export function mapsUrl(lat: number | null, lng: number | null) {
  if (lat == null || lng == null) return "https://www.google.com/maps";
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
