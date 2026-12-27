/** Dates are plain "YYYY-MM-DD" strings here, so time zones never shift a day. */
export type IsoDate = string;

function toUtc(date: IsoDate): Date {
	return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: IsoDate, days: number): IsoDate {
	const d = toUtc(date);
	d.setUTCDate(d.getUTCDate() + days);
	return d.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(date: IsoDate): number {
	return toUtc(date).getUTCDay();
}

export function daysBetween(from: IsoDate, to: IsoDate): IsoDate[] {
	const days: IsoDate[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
	return days;
}

/** "2026-12" shifted by a number of months. */
export function addMonths(month: string, months: number): string {
	const d = toUtc(`${month}-01`);
	d.setUTCMonth(d.getUTCMonth() + months);
	return d.toISOString().slice(0, 7);
}

export function monthRange(month: string): [IsoDate, IsoDate] {
	return [`${month}-01`, addDays(`${addMonths(month, 1)}-01`, -1)];
}

/** Same day `years` years away; Feb 29 falls back to Feb 28. */
export function addYears(date: IsoDate, years: number): IsoDate {
	const year = String(Number(date.slice(0, 4)) + years).padStart(4, '0');
	const rest = date.slice(4);
	const isLeap = toUtc(`${year}-03-01`).getTime() - toUtc(`${year}-02-28`).getTime() > 86400000;
	return rest === '-02-29' && !isLeap ? `${year}-02-28` : year + rest;
}
