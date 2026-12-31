import { describe, expect, it } from 'vitest';
import { judgeDay, judgeValue, normalizeTask, parseTaskLine, toNumber, type Habit } from '../../../src/domain/habit';

describe('parseTaskLine', () => {
	it.each([
		['- [x] 読書', { text: '読書', done: true }],
		['- [X] 読書', { text: '読書', done: true }],
		['  * [ ] 読書', { text: '読書', done: false }],
		['1. [x] 読書', { text: '読書', done: true }],
		['> - [x] 読書', { text: '読書', done: true }],
		['- [-] 読書', { text: '読書', done: false }],
		['- [/] 読書', { text: '読書', done: false }],
	])('%s', (line, expected) => {
		expect(parseTaskLine(line)).toEqual(expected);
	});

	it('ignores lines that are not tasks', () => {
		expect(parseTaskLine('- 読書')).toBeNull();
		expect(parseTaskLine('- [x]読書')).toBeNull();
	});
});

describe('normalizeTask', () => {
	it.each([
		['読書 #habit', '読書'],
		['#habit/daily 読書', '読書'],
		['読書 ✅ 2026-12-27', '読書'],
		['読書 🔁 every day 📅 2026-12-27 ✅ 2026-12-27', '読書'],
		['読書 🔼', '読書'],
		['読書 [completion:: 2026-12-27]', '読書'],
		['読書 ^abc123', '読書'],
		['[[読書]]', '読書'],
		['[[habits/reading|読書]]', '読書'],
		['**読書**', '読書'],
		['読書 %%メモ%%', '読書'],
		['ＲＵＮ　５ｋｍ', 'run 5km'],
	])('%s', (text, expected) => {
		expect(normalizeTask(text)).toBe(expected);
	});

	it('keeps different habits apart', () => {
		expect(normalizeTask('読書メモを書く')).not.toBe(normalizeTask('読書'));
	});
});

describe('toNumber', () => {
	it.each([
		[8200, 8200],
		['8,200歩', 8200],
		['30 min', 30],
		['1.5h', 1.5],
		['-3', -3],
		['06:45', 405],
		['６:４５', 405],
		['たくさん', null],
		['', null],
		[null, null],
	])('%s', (value, expected) => {
		expect(toNumber(value)).toBe(expected);
	});
});

describe('judgeValue without a condition', () => {
	it.each([
		[true, 'done'],
		[false, 'missed'],
		[null, 'none'],
		['', 'none'],
		[undefined, 'none'],
		[30, 'done'],
		[0, 'missed'],
		['0', 'missed'],
		['ジョギング 3km', 'done'],
		['なし', 'missed'],
		['No', 'missed'],
		[[], 'none'],
		[['腕立て', '腹筋'], 'done'],
	])('%s', (value, expected) => {
		expect(judgeValue(value)).toBe(expected);
	});
});

describe('judgeValue with a condition', () => {
	it.each([
		[8000, { min: 8000 }, 'done'],
		[7999, { min: 8000 }, 'missed'],
		[0, { max: 2 }, 'done'],
		[3, { max: 2 }, 'missed'],
		[7, { min: 6, max: 8 }, 'done'],
		[9, { min: 6, max: 8 }, 'missed'],
		['06:45', { max: 420 }, 'done'],
		['07:01', { max: 420 }, 'missed'],
		['良い', { is: ['良い', '最高'] }, 'done'],
		['普通', { is: ['良い', '最高'] }, 'missed'],
		['たくさん', { min: 1 }, 'missed'],
		[null, { max: 2 }, 'none'],
	])('%s %o', (value, condition, expected) => {
		expect(judgeValue(value, condition)).toBe(expected);
	});
});

describe('judgeDay', () => {
	const habit: Habit = { name: '読書', tasks: ['読書'], properties: ['読書'] };
	const task = (done: boolean) => ({ text: '読書', done });

	it('has no record without a note or a matching entry', () => {
		expect(judgeDay(habit, undefined)).toBe('none');
		expect(judgeDay(habit, { properties: { 運動: true }, tasks: [] })).toBe('none');
	});
	it('is done when either place says so', () => {
		expect(judgeDay(habit, { properties: { 読書: false }, tasks: [task(true)] })).toBe('done');
		expect(judgeDay(habit, { properties: { 読書: true }, tasks: [task(false)] })).toBe('done');
	});
	it('is missed when it was recorded but not done', () => {
		expect(judgeDay(habit, { properties: {}, tasks: [task(false)] })).toBe('missed');
	});
	it('matches property names regardless of case', () => {
		const run: Habit = { name: 'Run', tasks: [], properties: ['run'] };
		expect(judgeDay(run, { properties: { RUN: true }, tasks: [] })).toBe('done');
	});
});
