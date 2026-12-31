import { describe, expect, it } from 'vitest';
import { addDays, addMonths, addYears, daysBetween, monthRange, weekday } from '../../../src/domain/date';

describe('date', () => {
	it('crosses months, years and leap days', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(addMonths('2026-01', -1)).toBe('2025-12');
		expect(monthRange('2028-02')).toEqual(['2028-02-01', '2028-02-29']);
		expect(addYears('2028-02-29', -1)).toBe('2027-02-28');
		expect(addYears('2028-02-29', 4)).toBe('2032-02-29');
	});
	it('knows the weekday', () => {
		expect(weekday('2026-12-27')).toBe(0);
	});
	it('lists both ends of a range', () => {
		expect(daysBetween('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
	});
});
