import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ConfigError, parseConfig } from '../../src/core/config';
import { strings } from '../../src/i18n';

const ja = strings('ja');
const read = (yaml: string) => parseConfig(parse(yaml), ja);

describe('parseConfig', () => {
	it('looks for a bare name in tasks and properties', () => {
		expect(read('habits:\n  - 読書').habits).toEqual([
			{ name: '読書', tasks: ['読書'], properties: ['読書'], condition: undefined, color: undefined },
		]);
	});
	it('checks a condition on the property only', () => {
		const [habit] = read('habits:\n  - name: 歩数\n    min: 8000').habits;
		expect(habit).toMatchObject({ tasks: [], properties: ['歩数'], condition: { min: 8000 } });
	});
	it('reads times as minutes', () => {
		const [habit] = read('habits:\n  - name: 早起き\n    property: 起床\n    max: 07:00').habits;
		expect(habit).toMatchObject({ properties: ['起床'], condition: { max: 420 } });
	});
	it('accepts several task texts', () => {
		const [habit] = read('habits:\n  - name: 運動\n    task: [ジョギング, 筋トレ]').habits;
		expect(habit).toMatchObject({ tasks: ['ジョギング', '筋トレ'], properties: [] });
	});
	it('defaults to the last 12 months, and to month view when a month is given', () => {
		expect(read('habits: 読書')).toMatchObject({ view: 'year', year: undefined });
		expect(read('habits: 読書\nyear: 2026')).toMatchObject({ view: 'year', year: 2026 });
		expect(read('habits: 読書\nmonth: 2026-12')).toMatchObject({ view: 'month', month: '2026-12' });
		expect(read('habits: 読書\nview: month')).toMatchObject({ view: 'month', month: undefined });
	});
	it.each([
		['', ja.errNotMap],
		['- 読書', ja.errNotMap],
		['habits: []', ja.errHabits],
		['habits:\n  - min: 3', ja.errHabitItem(1)],
		['habits: 読書\nveiw: month', 'veiw'],
		['habits: 読書\nview: week', ja.errView],
		['habits: 読書\nmonth: 2026-13', ja.errMonth],
		['habits: 読書\nyear: 26', ja.errYear],
		['habits:\n  - name: 歩数\n    min: たくさん', ja.errNumber('min')],
		['habits:\n  - name: 歩数\n    task: 歩く\n    min: 3', ja.errTaskCondition],
	])('explains the mistake in %j', (yaml, message) => {
		expect(() => read(yaml)).toThrow(ConfigError);
		expect(() => read(yaml)).toThrow(message);
	});
});
