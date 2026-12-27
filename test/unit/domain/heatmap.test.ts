import { describe, expect, it } from 'vitest';
import type { BlockConfig } from '../../../src/domain/block-config';
import type { DailyNotes } from '../../../src/domain/daily-note';
import type { Habit } from '../../../src/domain/habit';
import { buildHeatmap, visibleRange, type HeatmapInput } from '../../../src/domain/heatmap';

const habit: Habit = { name: '読書', tasks: ['読書'], properties: [] };
const config = (extra: Partial<BlockConfig>): BlockConfig => ({ habits: [habit], view: 'month', ...extra });
const notesOf = (entries: Record<string, boolean>): DailyNotes =>
	new Map(
		Object.entries(entries).map(([date, done]) => [
			date,
			{ path: `日記/${date}.md`, properties: {}, tasks: [{ text: '読書', done }] },
		]),
	);
const build = (input: Partial<HeatmapInput>) =>
	buildHeatmap({ config: config({}), notes: new Map(), today: '2026-12-27', offset: 0, weekStart: 0, ...input });

describe('visibleRange', () => {
	it('pages through months, calendar years and rolling years', () => {
		expect(visibleRange(config({}), '2026-12-27', -1)).toEqual(['2026-11-01', '2026-11-30']);
		expect(visibleRange(config({ view: 'year', year: 2026 }), '2026-12-27', 0)).toEqual(['2026-01-01', '2026-12-31']);
		expect(visibleRange(config({ view: 'year' }), '2026-12-27', 0)).toEqual(['2025-12-28', '2026-12-27']);
		expect(visibleRange(config({ view: 'year' }), '2026-12-27', -1)).toEqual(['2024-12-28', '2025-12-27']);
	});
});

describe('buildHeatmap', () => {
	it('describes each day', () => {
		const { days } = build({ notes: notesOf({ '2026-12-26': true }) });
		expect(days).toHaveLength(31);
		expect(days[25]).toEqual({ date: '2026-12-26', weekday: 6, when: 'past', notePath: '日記/2026-12-26.md' });
		expect(days[26]).toMatchObject({ when: 'today', notePath: null });
		expect(days[27]).toMatchObject({ when: 'future' });
	});

	it('names the period', () => {
		expect(build({}).period).toEqual({ kind: 'month', label: '2026-12' });
		expect(build({ config: config({ view: 'year', year: 2025 }) }).period).toEqual({ kind: 'year', label: '2025' });
		expect(build({ config: config({ view: 'year' }) }).period).toEqual({ kind: 'last-12-months' });
		expect(build({ config: config({ view: 'year' }), offset: -1 }).period).toEqual({
			kind: 'range',
			from: '2024-12-28',
			to: '2025-12-27',
		});
	});

	it('puts every day of a year on its weekday', () => {
		for (const weekStart of [0, 1]) {
			const { days, weeks } = build({ config: config({ view: 'year', year: 2026 }), weekStart });
			expect(weeks.flatMap((week) => week.days).filter((index) => index !== null)).toEqual(days.map((_, i) => i));
			for (const week of weeks) {
				expect(week.days).toHaveLength(7);
				week.days.forEach((index, row) => {
					if (index !== null) expect(days[index]?.weekday).toBe((weekStart + row) % 7);
				});
			}
		}
	});

	it('labels each month once, over the week with its first day', () => {
		const { days, weeks } = build({ config: config({ view: 'year', year: 2026 }) });
		const labelled = weeks.filter((week) => week.monthLabel !== null);
		expect(labelled.map((week) => week.monthLabel)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
		for (const week of labelled) {
			expect(week.days.some((index) => index !== null && days[index]?.date.endsWith('-01'))).toBe(true);
		}
	});
});

describe('the count and the streak', () => {
	const rowOf = (entries: Record<string, boolean>, today: string) => build({ notes: notesOf(entries), today }).rows[0];

	it('counts done days in the range and the streak beyond it', () => {
		const row = rowOf({ '2026-11-29': true, '2026-11-30': true, '2026-12-01': true, '2026-12-02': true }, '2026-12-02');
		expect(row).toMatchObject({ doneDays: 2, streak: 4 });
		expect(row?.statuses.slice(0, 3)).toEqual(['done', 'done', 'none']);
	});
	it('keeps the streak while today is still open', () => {
		expect(rowOf({ '2026-12-25': true, '2026-12-26': true, '2026-12-27': false }, '2026-12-27')?.streak).toBe(2);
	});
	it('ends the streak after a day without a record', () => {
		const entries = { '2026-12-24': true, '2026-12-26': true };
		expect(rowOf(entries, '2026-12-27')?.streak).toBe(1);
		expect(rowOf(entries, '2026-12-28')?.streak).toBe(0);
	});
	it('does not count days that are still ahead', () => {
		expect(rowOf({ '2026-12-27': true, '2026-12-28': true }, '2026-12-27')?.doneDays).toBe(1);
	});
});
