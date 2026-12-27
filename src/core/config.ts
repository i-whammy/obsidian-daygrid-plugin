import type { Strings } from '../i18n';
import { normalizeName, normalizeTask, toNumber, type Condition, type Habit } from './record';

export interface BlockConfig {
	habits: Habit[];
	view: 'year' | 'month';
	/** Calendar year; undefined means the last 12 months. */
	year?: number;
	/** "YYYY-MM"; undefined means the current month. */
	month?: string;
	color?: string;
}

/** Thrown for mistakes in the block; the message is shown in the note. */
export class ConfigError extends Error {}

const BLOCK_KEYS = ['habits', 'view', 'year', 'month', 'color'];
const HABIT_KEYS = ['name', 'task', 'property', 'min', 'max', 'is', 'color'];

function isMap(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
	return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value).trim() : '';
}

function list(value: unknown): string[] {
	return (Array.isArray(value) ? value : [value]).map(text).filter((item) => item !== '');
}

function checkKeys(map: Record<string, unknown>, known: string[], s: Strings): void {
	for (const key of Object.keys(map)) {
		if (!known.includes(key)) throw new ConfigError(s.errUnknownKey(key, known.join(', ')));
	}
}

function parseCondition(raw: Record<string, unknown>, s: Strings): Condition | undefined {
	const condition: Condition = {};
	for (const key of ['min', 'max'] as const) {
		if (raw[key] === undefined) continue;
		const number = toNumber(raw[key]);
		if (number === null) throw new ConfigError(s.errNumber(key));
		condition[key] = number;
	}
	if (raw.is !== undefined) condition.is = list(raw.is).map(normalizeName);
	return Object.keys(condition).length > 0 ? condition : undefined;
}

function parseHabit(raw: unknown, index: number, s: Strings): Habit {
	const map = isMap(raw) ? raw : { name: raw };
	checkKeys(map, HABIT_KEYS, s);
	const name = text(map.name);
	if (name === '') throw new ConfigError(s.errHabitItem(index + 1));

	const condition = parseCondition(map, s);
	const tasks = list(map.task);
	const properties = list(map.property);
	if (condition && tasks.length > 0 && properties.length === 0) throw new ConfigError(s.errTaskCondition);
	if (tasks.length === 0 && properties.length === 0) {
		// Only a name: look for it in both places. A condition can only be checked on a property.
		properties.push(name);
		if (!condition) tasks.push(name);
	}
	return {
		name,
		tasks: tasks.map(normalizeTask).filter((task) => task !== ''),
		properties: properties.map(normalizeName),
		condition,
		color: text(map.color) || undefined,
	};
}

export function parseConfig(raw: unknown, s: Strings): BlockConfig {
	if (!isMap(raw)) throw new ConfigError(s.errNotMap);
	checkKeys(raw, BLOCK_KEYS, s);

	const habits = Array.isArray(raw.habits) ? raw.habits : raw.habits ? [raw.habits] : [];
	if (habits.length === 0) throw new ConfigError(s.errHabits);

	const view = text(raw.view) || (raw.month !== undefined ? 'month' : 'year');
	if (view !== 'year' && view !== 'month') throw new ConfigError(s.errView);

	const year = text(raw.year);
	if (raw.year !== undefined && !/^\d{4}$/.test(year)) throw new ConfigError(s.errYear);
	const month = text(raw.month);
	if (raw.month !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new ConfigError(s.errMonth);

	return {
		habits: habits.map((habit, index) => parseHabit(habit, index, s)),
		view,
		year: year ? Number(year) : undefined,
		month: month || undefined,
		color: text(raw.color) || undefined,
	};
}
