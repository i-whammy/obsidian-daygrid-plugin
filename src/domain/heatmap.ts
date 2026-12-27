import type { BlockConfig } from './block-config';
import type { DailyNotes } from './daily-note';
import { addDays, addMonths, addYears, daysBetween, monthRange, weekday, type IsoDate } from './date';
import { judgeDay, type Habit, type Status } from './habit';

/** Everything there is to draw, with no trace of how it is drawn. */
export interface Heatmap {
	view: 'year' | 'month';
	period: Period;
	color?: string;
	days: Day[];
	/** Year view only: the days as calendar weeks. */
	weeks: Week[];
	rows: HabitRow[];
}

export type Period =
	| { kind: 'last-12-months' }
	| { kind: 'year' | 'month'; label: string }
	| { kind: 'range'; from: IsoDate; to: IsoDate };

export interface Day {
	date: IsoDate;
	/** 0 = Sunday … 6 = Saturday */
	weekday: number;
	when: 'past' | 'today' | 'future';
	/** The daily note to open, if there is one. */
	notePath: string | null;
}

export interface Week {
	/** Positions in `days`; null pads the first and last week. */
	days: (number | null)[];
	/** 0 = January; null when no month name belongs over this week. */
	monthLabel: number | null;
}

export interface HabitRow {
	name: string;
	color?: string;
	/** One per day, in the order of `days`. */
	statuses: Status[];
	doneDays: number;
	streak: number;
}

export interface HeatmapInput {
	config: BlockConfig;
	notes: DailyNotes;
	today: IsoDate;
	/** How many pages the reader moved; negative is back. */
	offset: number;
	/** 0 = Sunday, 1 = Monday */
	weekStart: number;
}

export function buildHeatmap({ config, notes, today, offset, weekStart }: HeatmapInput): Heatmap {
	const range = visibleRange(config, today, offset);
	const days = daysBetween(...range).map(
		(date): Day => ({
			date,
			weekday: weekday(date),
			when: date === today ? 'today' : date < today ? 'past' : 'future',
			notePath: notes.get(date)?.path ?? null,
		}),
	);
	return {
		view: config.view,
		period: describePeriod(config, range, today),
		color: config.color,
		days,
		weeks: config.view === 'year' ? toWeeks(days, weekStart) : [],
		rows: config.habits.map((habit) => evaluateHabit(habit, notes, days, today)),
	};
}

/** The first and last day to draw. */
export function visibleRange(config: BlockConfig, today: IsoDate, offset: number): [IsoDate, IsoDate] {
	if (config.view === 'month') return monthRange(addMonths(config.month ?? today.slice(0, 7), offset));
	if (config.year !== undefined) {
		const year = String(config.year + offset).padStart(4, '0');
		return [`${year}-01-01`, `${year}-12-31`];
	}
	const end = addYears(today, offset);
	return [addDays(addYears(end, -1), 1), end];
}

function describePeriod(config: BlockConfig, [from, to]: [IsoDate, IsoDate], today: IsoDate): Period {
	if (config.view === 'month') return { kind: 'month', label: from.slice(0, 7) };
	if (config.year !== undefined) return { kind: 'year', label: from.slice(0, 4) };
	return to === today ? { kind: 'last-12-months' } : { kind: 'range', from, to };
}

function toWeeks(days: Day[], weekStart: number): Week[] {
	const cells: (number | null)[] = days.map((_, index) => index);
	const lead = ((days[0]?.weekday ?? weekStart) - weekStart + 7) % 7;
	cells.unshift(...Array<null>(lead).fill(null));
	while (cells.length % 7 !== 0) cells.push(null);

	const weeks: Week[] = [];
	let lastLabel = -3;
	for (let i = 0; i < cells.length; i += 7) {
		const week = cells.slice(i, i + 7);
		const dates = week.map((index) => (index === null ? undefined : days[index]?.date));
		// Name a month over the week that holds its first day, unless two names would touch.
		const first = dates.find((date) => date?.endsWith('-01')) ?? (i === 0 ? dates.find((date) => date) : undefined);
		const labelled = first !== undefined && weeks.length - lastLabel >= 3;
		if (labelled) lastLabel = weeks.length;
		weeks.push({ days: week, monthLabel: labelled ? Number(first.slice(5, 7)) - 1 : null });
	}
	return weeks;
}

function evaluateHabit(habit: Habit, notes: DailyNotes, days: Day[], today: IsoDate): HabitRow {
	const statuses = days.map((day) => judgeDay(habit, notes.get(day.date)));
	const isDone = (date: IsoDate) => judgeDay(habit, notes.get(date)) === 'done';

	// Today still counts as open: an unfinished today does not break yesterday's streak.
	let streak = 0;
	for (let date = isDone(today) ? today : addDays(today, -1); isDone(date); date = addDays(date, -1)) streak++;

	return {
		name: habit.name,
		color: habit.color,
		statuses,
		doneDays: statuses.filter((status, index) => status === 'done' && days[index]?.when !== 'future').length,
		streak,
	};
}
