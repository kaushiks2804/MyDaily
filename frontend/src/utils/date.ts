/** Returns YYYY-MM-DD in the user's local timezone */
export function getLocalToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDisplayDate(iso?: string): string {
  if (!iso) return 'No date';
  const d = parseIsoDate(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const d = parseIsoDate(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTime(time?: string): string {
  if (!time) return '';
  const [hh, mm] = time.split(':').map(Number);
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${ampm}`;
}

export function daysBetweenInclusive(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  const diffMs = e.getTime() - s.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export function getMonthDateBounds(year: number, monthIndex0: number): { start: string; end: string } {
  const start = new Date(year, monthIndex0, 1);
  const end = new Date(year, monthIndex0 + 1, 0); // leap-year safe
  return { start: formatIsoDate(start), end: formatIsoDate(end) };
}

export function getMonthName(month1to12: number): string {
  return new Date(2026, month1to12 - 1, 1).toLocaleDateString('en-US', { month: 'long' });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function buildCalendarCells(
  year: number,
  month1to12: number,
  weekStartsOn: 'MONDAY' | 'SUNDAY' = 'MONDAY'
): { date: string; day: number; inMonth: boolean }[] {
  const firstDay = new Date(year, month1to12 - 1, 1);
  const daysInMonth = new Date(year, month1to12, 0).getDate();
  const prevMonthDays = new Date(year, month1to12 - 1, 0).getDate();

  let leadingOffset = firstDay.getDay(); // 0=Sun..6=Sat
  if (weekStartsOn === 'MONDAY') {
    leadingOffset = (leadingOffset + 6) % 7;
  }

  const cells: { date: string; day: number; inMonth: boolean }[] = [];

  for (let i = leadingOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const d = new Date(year, month1to12 - 2, day);
    cells.push({ date: formatIsoDate(d), day, inMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month1to12 - 1, day);
    cells.push({ date: formatIsoDate(d), day, inMonth: true });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const d = new Date(year, month1to12, nextDay);
    cells.push({ date: formatIsoDate(d), day: nextDay, inMonth: false });
    nextDay++;
  }

  return cells;
}
