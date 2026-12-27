import { describe, expect, it } from 'vitest';
import type { BlockConfig } from '../../src/core/config';
import { addDays, addMonths, addYears, monthRange, weekday } from '../../src/core/dates';
import { evaluate, toWeeks, visibleRange } from '../../src/core/grid';
import type { DayRecord, Habit } from '../../src/core/record';

const habit: Habit = { name: '読書', tasks: ['読書'], properties: [] };
const config = (extra: Partial<BlockConfig>): BlockConfig => ({ habits: [habit], view: 'year', ...extra });
const notes = (entries: Record<string, boolean>) =>
	new Map<string, DayRecord>(
		Object.entries(entries).map(([date, done]) => [date, { properties: {}, tasks: [{ text: '読書', done }] }]),
	);

describe('dates', () => {
	it('crosses months, years and leap days', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(addMonths('2026-01', -1)).toBe('2025-12');
		expect(monthRange('2028-02')).toEqual(['2028-02-01', '2028-02-29']);
		expect(addYears('2028-02-29', -1)).toBe('2027-02-28');
		expect(addYears('2028-02-29', 4)).toBe('2032-02-29');
		expect(weekday('2026-12-27')).toBe(0);
	});
});

describe('visibleRange', () => {
	it('pages through months, calendar years and rolling years', () => {
		expect(visibleRange(config({ view: 'month' }), '2026-12-27', -1)).toEqual(['2026-11-01', '2026-11-30']);
		expect(visibleRange(config({ year: 2026 }), '2026-12-27', 0)).toEqual(['2026-01-01', '2026-12-31']);
		expect(visibleRange(config({}), '2026-12-27', 0)).toEqual(['2025-12-28', '2026-12-27']);
		expect(visibleRange(config({}), '2026-12-27', -1)).toEqual(['2024-12-28', '2025-12-27']);
	});
});

describe('toWeeks', () => {
	it('puts every day on its weekday', () => {
		for (const weekStart of [0, 1]) {
			const weeks = toWeeks('2026-01-01', '2026-12-31', weekStart);
			expect(weeks.flat().filter(Boolean)).toHaveLength(365);
			for (const week of weeks) {
				expect(week).toHaveLength(7);
				week.forEach((date, row) => date && expect(weekday(date)).toBe((weekStart + row) % 7));
			}
		}
	});
});

describe('evaluate', () => {
	const range: [string, string] = ['2026-12-01', '2026-12-31'];

	it('counts done days in the range and the streak beyond it', () => {
		const days = notes({ '2026-11-29': true, '2026-11-30': true, '2026-12-01': true, '2026-12-02': true });
		const result = evaluate(habit, days, range, '2026-12-02');
		expect(result.doneDays).toBe(2);
		expect(result.streak).toBe(4);
		expect(result.statuses.get('2026-12-03')).toBe('none');
	});
	it('keeps the streak while today is still open', () => {
		const days = notes({ '2026-12-25': true, '2026-12-26': true, '2026-12-27': false });
		expect(evaluate(habit, days, range, '2026-12-27').streak).toBe(2);
	});
	it('ends the streak after a day without a record', () => {
		const days = notes({ '2026-12-24': true, '2026-12-26': true });
		expect(evaluate(habit, days, range, '2026-12-27').streak).toBe(1);
		expect(evaluate(habit, days, range, '2026-12-28').streak).toBe(0);
	});
	it('does not count days that are still ahead', () => {
		const days = notes({ '2026-12-27': true, '2026-12-28': true });
		expect(evaluate(habit, days, range, '2026-12-27').doneDays).toBe(1);
	});
});
