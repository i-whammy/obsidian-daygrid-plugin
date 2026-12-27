import type { ConfigProblem } from '../domain/block-config';
import type { DailyNotesLocation } from '../domain/daily-note';
import type { Status } from '../domain/habit';

/** Every word the plugin shows, per language. */
export interface Messages {
	status: Record<Status, string>;
	doneDays(count: number): string;
	streak(count: number): string;
	last12Months: string;
	previous: string;
	next: string;
	noDailyNotes(location: DailyNotesLocation): string;
	problem(problem: ConfigProblem): string;
	insertCommand: string;
	sampleHabits: string[];
	folder: { name: string; desc: string };
	format: { name: string; desc: string };
	weekStart: { name: string; auto: string; sunday: string; monday: string };
}

const ja: Messages = {
	status: { done: '実施', missed: '未実施', none: '記録なし' },
	doneDays: (count) => `実施 ${count}日`,
	streak: (count) => `連続 ${count}日`,
	last12Months: '直近1年',
	previous: '前へ',
	next: '次へ',
	noDailyNotes: ({ folder, format }) =>
		`Daily noteが見つかりません（フォルダ: ${folder || '保管庫の直下'}、日付の書式: ${format}）。プラグインの設定で変更できます。`,
	problem(problem) {
		switch (problem.code) {
			case 'yaml':
				return `YAMLとして読めません: ${problem.detail}`;
			case 'not-a-map':
				return '「habits:」から始まる設定を書いてください';
			case 'no-habits':
				return '「habits」に習慣を1つ以上書いてください';
			case 'habit-without-name':
				return `habitsの${problem.position}番目に「name」がありません`;
			case 'unknown-key':
				return `「${problem.key}」という項目はありません（使える項目: ${problem.known.join(', ')}）`;
			case 'view':
				return '「view」は year か month です';
			case 'year':
				return '「year」は 2026 のような西暦で書いてください';
			case 'month':
				return '「month」は 2026-12 のような形で書いてください';
			case 'number':
				return `「${problem.key}」は 30 や 07:00 のような数値か時刻で書いてください`;
			case 'condition-on-task':
				return '「min」「max」「is」はプロパティにだけ使えます。「task」と一緒に使うときは「property」も書いてください';
		}
	},
	insertCommand: 'ヒートマップのブロックを挿入',
	sampleHabits: ['読書', '運動'],
	folder: {
		name: 'Daily notesのフォルダ',
		desc: '空欄なら、コアプラグイン「デイリーノート」の設定を使います。',
	},
	format: {
		name: '日付の書式',
		desc: '空欄なら、コアプラグイン「デイリーノート」の設定を使います。例: YYYY-MM-DD',
	},
	weekStart: { name: '週の始まり', auto: '言語に合わせる', sunday: '日曜日', monday: '月曜日' },
};

const en: Messages = {
	status: { done: 'Done', missed: 'Not done', none: 'No record' },
	doneDays: (count) => `${count} days done`,
	streak: (count) => `${count} day streak`,
	last12Months: 'Last 12 months',
	previous: 'Previous',
	next: 'Next',
	noDailyNotes: ({ folder, format }) =>
		`No daily notes found (folder: ${folder || 'vault root'}, date format: ${format}). You can change both in the plugin settings.`,
	problem(problem) {
		switch (problem.code) {
			case 'yaml':
				return `This is not valid YAML: ${problem.detail}`;
			case 'not-a-map':
				return 'Start the block with "habits:"';
			case 'no-habits':
				return 'List at least one habit under "habits"';
			case 'habit-without-name':
				return `Habit ${problem.position} has no "name"`;
			case 'unknown-key':
				return `Unknown key "${problem.key}" (known keys: ${problem.known.join(', ')})`;
			case 'view':
				return '"view" must be year or month';
			case 'year':
				return '"year" must look like 2026';
			case 'month':
				return '"month" must look like 2026-12';
			case 'number':
				return `"${problem.key}" must be a number or a time, such as 30 or 07:00`;
			case 'condition-on-task':
				return '"min", "max" and "is" only apply to properties. Add "property" when you also use "task"';
		}
	},
	insertCommand: 'Insert heatmap block',
	sampleHabits: ['Reading', 'Exercise'],
	folder: {
		name: 'Daily notes folder',
		desc: 'Leave empty to use the settings of the daily notes core plugin.',
	},
	format: {
		name: 'Date format',
		desc: 'Leave empty to use the settings of the daily notes core plugin. Example: YYYY-MM-DD',
	},
	weekStart: { name: 'First day of the week', auto: 'Follow the language', sunday: 'Sunday', monday: 'Monday' },
};

/** Messages for a moment.js locale such as "ja" or "en-gb". */
export function messagesFor(locale: string): Messages {
	return locale.startsWith('ja') ? ja : en;
}
