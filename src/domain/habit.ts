/** What one daily note says about one habit. Only "done" fills a cell. */
export type Status = 'done' | 'missed' | 'none';

export interface Condition {
	min?: number;
	max?: number;
	is?: string[];
}

export interface Habit {
	name: string;
	/** Normalized task texts to look for in the note body. */
	tasks: string[];
	/** Normalized property names to look for in the frontmatter. */
	properties: string[];
	condition?: Condition;
	color?: string;
}

export interface TaskEntry {
	text: string;
	done: boolean;
}

/** What a daily note holds that habits are judged by. */
export interface DayRecord {
	properties: Record<string, unknown>;
	tasks: TaskEntry[];
}

const TASK_LINE = /^[\s>]*(?:[-*+]|\d+[.)])\s+\[(.)\]\s+(.*)$/u;
const NEGATIVE = new Set(['false', 'no', 'n', 'off', 'skip', '×', '✗', '✘', '❌', 'なし', '無し', 'いいえ', '未実施']);

export function normalizeName(text: string): string {
	return text.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Drops what people and other plugins append to a task: tags, dates, block ids, inline fields. */
export function normalizeTask(text: string): string {
	return normalizeName(
		text
			.replace(/%%.*?%%/g, ' ')
			.replace(/\s\^[\w-]+\s*$/, ' ')
			.replace(/[[(][^[\]()]*::[^[\]()]*[\])]/g, ' ')
			.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
			.replace(/🔁[^📅⏳🛫➕✅❌🔺⏫🔼🔽⏬#]*/gu, ' ')
			.replace(/[📅⏳🛫➕✅❌]\uFE0F?\s*\d{4}-\d{2}-\d{2}/gu, ' ')
			.replace(/[🔺⏫🔼🔽⏬]\uFE0F?/gu, ' ')
			.replace(/(^|\s)#[^\s#]+/g, ' ')
			.replace(/\*\*|__|~~|==|`/g, ''),
	);
}

export function parseTaskLine(line: string): TaskEntry | null {
	const match = TASK_LINE.exec(line);
	if (!match) return null;
	return { text: normalizeTask(match[2] ?? ''), done: match[1] === 'x' || match[1] === 'X' };
}

/** Reads 8200, "8,200歩", "30 min" and "06:45" (as minutes). Anything else is null. */
export function toNumber(value: unknown): number | null {
	if (typeof value === 'number') return Number.isFinite(value) ? value : null;
	if (typeof value === 'boolean') return value ? 1 : 0;
	if (typeof value !== 'string') return null;
	const text = value.normalize('NFKC').trim();
	const time = /^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?$/.exec(text);
	if (time) return Number(time[1]) * 60 + Number(time[2]);
	const number = /^[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d+)?/.exec(text)?.[0].replace(/,/g, '');
	return number && /\d/.test(number) ? Number(number) : null;
}

export function judgeValue(value: unknown, condition?: Condition): Status {
	if (Array.isArray(value)) {
		const statuses = value.map((item) => judgeValue(item, condition));
		return merge(statuses);
	}
	if (value === null || value === undefined || value === '') return 'none';
	if (condition) {
		if (condition.is) {
			const isScalar = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
			const text = isScalar ? normalizeName(String(value)) : '';
			return condition.is.includes(text) ? 'done' : 'missed';
		}
		const number = toNumber(value);
		if (number === null) return 'missed';
		const ok = number >= (condition.min ?? -Infinity) && number <= (condition.max ?? Infinity);
		return ok ? 'done' : 'missed';
	}
	if (typeof value === 'boolean') return value ? 'done' : 'missed';
	if (typeof value === 'number') return value > 0 ? 'done' : 'missed';
	if (typeof value === 'string') {
		const text = normalizeName(value);
		if (text === '') return 'none';
		return NEGATIVE.has(text) || toNumber(text) === 0 ? 'missed' : 'done';
	}
	return 'missed';
}

function merge(statuses: Status[]): Status {
	if (statuses.includes('done')) return 'done';
	return statuses.includes('missed') ? 'missed' : 'none';
}

/** A habit counts as done when any matching task or property says so. */
export function judgeDay(habit: Habit, day: DayRecord | undefined): Status {
	if (!day) return 'none';
	const fromTasks = day.tasks
		.filter((task) => habit.tasks.includes(task.text))
		.map((task): Status => (task.done ? 'done' : 'missed'));
	const fromProperties = Object.entries(day.properties)
		.filter(([key]) => habit.properties.includes(normalizeName(key)))
		.map(([, value]) => judgeValue(value, habit.condition));
	return merge([...fromTasks, ...fromProperties]);
}
