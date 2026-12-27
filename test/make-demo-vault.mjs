// Writes a small vault whose notes end today, so streaks and "today" can be tried and tested.
// Usage: node test/make-demo-vault.mjs <folder>
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DAYS = 180;

/** Repeatable pseudo-random number in [0, 1) for one habit on one day. */
function chance(day, salt) {
	const x = Math.sin(day * 12.9898 + salt * 78.233) * 43758.5453;
	return x - Math.floor(x);
}

function dailyNote(daysAgo) {
	const box = (done) => (done ? 'x' : ' ');
	// Reading: done on the last 5 days before today, missed on the 6th, open today.
	const reading = daysAgo === 0 ? false : daysAgo <= 5 ? true : daysAgo === 6 ? false : chance(daysAgo, 1) < 0.8;
	const stretch = daysAgo > 0 && chance(daysAgo, 2) < 0.55;
	const steps = daysAgo === 0 ? '' : 3000 + Math.round(chance(daysAgo, 3) * 9000);
	const minutes = 6 * 60 + Math.round(chance(daysAgo, 4) * 100);
	const wake = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
	return `---
歩数: ${steps}
起床: "${wake}"
禁酒: ${daysAgo > 0 && chance(daysAgo, 5) < 0.7}
---
## 習慣

- [${box(reading)}] 読書
- [${box(stretch)}] ストレッチ

## メモ

`;
}

const TEMPLATE = `---
歩数:
起床:
禁酒: false
---
## 習慣

- [ ] 読書
- [ ] ストレッチ

## メモ

`;

const HABITS = `habits:
  - 読書
  - ストレッチ
  - 禁酒
  - name: 8,000歩
    property: 歩数
    min: 8000
  - name: 7時までに起きる
    property: 起床
    max: 07:00
`;

const DASHBOARD = `今月の一覧です。マスを押すと、その日のノートが開きます。

\`\`\`habit-heatmap
view: month
${HABITS}\`\`\`

## 直近1年

\`\`\`habit-heatmap
${HABITS}\`\`\`
`;

export function makeDemoVault(root) {
	const write = (file, text) => {
		const target = path.join(root, file);
		mkdirSync(path.dirname(target), { recursive: true });
		writeFileSync(target, text);
	};
	write('.obsidian/daily-notes.json', JSON.stringify({ folder: '日記', format: 'YYYY-MM-DD', template: 'テンプレート/Daily note' }));
	write('テンプレート/Daily note.md', TEMPLATE);
	write('習慣.md', DASHBOARD);
	for (let daysAgo = 0; daysAgo < DAYS; daysAgo++) {
		const d = new Date();
		d.setDate(d.getDate() - daysAgo);
		const iso = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
		write(`日記/${iso}.md`, dailyNote(daysAgo));
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2]) {
	// Never write into a vault someone already uses.
	if (existsSync(process.argv[2])) throw new Error(`${process.argv[2]} already exists`);
	makeDemoVault(process.argv[2]);
}
