import type { BlockConfig } from './config';
import { addDays, addMonths, addYears, daysBetween, monthRange, weekday, type IsoDate } from './dates';
import { judgeDay, type DayRecord, type Habit, type Status } from './record';

/** The first and last day to draw. `offset` is how many pages the reader moved. */
export function visibleRange(config: BlockConfig, today: IsoDate, offset: number): [IsoDate, IsoDate] {
	if (config.view === 'month') return monthRange(addMonths(config.month ?? today.slice(0, 7), offset));
	if (config.year !== undefined) {
		const year = String(config.year + offset).padStart(4, '0');
		return [`${year}-01-01`, `${year}-12-31`];
	}
	const end = addYears(today, offset);
	return [addDays(addYears(end, -1), 1), end];
}

/** Days grouped into calendar weeks; null pads the first and last week. */
export function toWeeks(from: IsoDate, to: IsoDate, weekStart: number): (IsoDate | null)[][] {
	const cells: (IsoDate | null)[] = daysBetween(from, to);
	const lead = (weekday(from) - weekStart + 7) % 7;
	cells.unshift(...Array<null>(lead).fill(null));
	while (cells.length % 7 !== 0) cells.push(null);
	const weeks: (IsoDate | null)[][] = [];
	for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
	return weeks;
}

export interface HabitResult {
	habit: Habit;
	statuses: Map<IsoDate, Status>;
	doneDays: number;
	streak: number;
}

export function evaluate(
	habit: Habit,
	days: Map<IsoDate, DayRecord>,
	range: [IsoDate, IsoDate],
	today: IsoDate,
): HabitResult {
	const statuses = new Map<IsoDate, Status>();
	for (const date of daysBetween(...range)) statuses.set(date, judgeDay(habit, days.get(date)));

	const doneDays = [...statuses].filter(([date, status]) => status === 'done' && date <= today).length;

	// Today still counts as open: an unfinished today does not break yesterday's streak.
	let streak = 0;
	let day = judgeDay(habit, days.get(today)) === 'done' ? today : addDays(today, -1);
	while (judgeDay(habit, days.get(day)) === 'done') {
		streak++;
		day = addDays(day, -1);
	}
	return { habit, statuses, doneDays, streak };
}
