/** App calendar dates use China local time (matches PRD / user expectation). */
export const APP_TIMEZONE = 'Asia/Shanghai';

/** Format instant as YYYY-MM-DD in {@link APP_TIMEZONE}. */
export function formatDateInAppTimezone(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(date);
}

export function getTodayInAppTimezone(): string {
  return formatDateInAppTimezone(new Date());
}

/** Add calendar days to a YYYY-MM-DD string (timezone-agnostic date math). */
export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return utc.toISOString().slice(0, 10);
}
