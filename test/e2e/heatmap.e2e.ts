import { $, $$, browser, expect } from '@wdio/globals';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { obsidianPage } from 'wdio-obsidian-service';

const block = (yaml: string) => `\n\n本文\n\n\`\`\`daygrid\n${yaml}\n\`\`\`\n`;

// A month far before the demo notes, so the expected result can be written out by hand.
const FIXTURE = {
	'日記/2025-02-01.md': '- [x] 読書\n- [ ] ストレッチ\n',
	'日記/2025-02-02.md': '---\n読書: true\n歩数: 8000\n起床: 07:00\n---\n',
	'日記/2025-02-03.md': '---\n読書: false\n歩数: 7999\n起床: 07:01\n---\n- [ ] ストレッチ\n',
	'日記/2025-02-04.md': '## 習慣\n- [x] 読書 #habit 📅 2025-02-04 ✅ 2025-02-04\n- [x] 読書メモを書く\n',
	'日記/2025-02-05.md': '```\n- [x] 読書\n```\n',
	'日記/2025-02-06.md': '---\n歩数: "10,500歩"\n起床: "06:15"\n---\n> - [X] ストレッチ\n',
	'日記/メモ 2025-02-07.md': '- [x] 読書\n',
	'2025-02-08.md': '- [x] 読書\n',
};
const HABITS = `habits:
  - 読書
  - ストレッチ
  - name: 8,000歩
    property: 歩数
    min: 8000
  - name: 早起き
    property: 起床
    max: 07:00`;

/** Days of the month drawn as done, per habit row. */
async function doneByHabit(): Promise<Record<string, number[]>> {
	return browser.execute(() => {
		const result: Record<string, number[]> = {};
		for (const row of Array.from(document.querySelectorAll('.workspace-leaf.mod-active .daygrid-month tbody tr'))) {
			const name = row.querySelector('th')?.textContent ?? '';
			result[name] = Array.from(row.querySelectorAll<HTMLElement>('[data-status="done"]')).map((cell) =>
				Number(cell.dataset.date?.slice(8)),
			);
		}
		return result;
	});
}

/** Obsidian indexes new notes one by one, so wait for the whole result, not for its first part. */
async function expectDone(expected: Record<string, number[]>): Promise<void> {
	const matches = async () => isDeepStrictEqual(await doneByHabit(), expected);
	// On a timeout, fall through to the assertion, which shows the difference.
	await browser.waitUntil(matches).catch(() => undefined);
	expect(await doneByHabit()).toEqual(expected);
}

async function openPage(yaml: string): Promise<void> {
	await obsidianPage.write('検証.md', block(yaml));
	await obsidianPage.openFile('検証.md');
	await $('.workspace-leaf.mod-active .daygrid').waitForExist();
}

const today = () => browser.executeObsidian(({ obsidian }) => obsidian.moment.utc().local().format('YYYY-MM-DD'));
const status = (habit: string, date: string) =>
	browser.execute(
		(name, iso) => {
			const rows = Array.from(document.querySelectorAll('.daygrid-month tbody tr'));
			const row = rows.find((el) => el.querySelector('th')?.textContent === name);
			return row?.querySelector<HTMLElement>(`[data-date="${iso}"]`)?.dataset.status;
		},
		habit,
		date,
	);

/** Uses the real settings tab. Recent desktop versions show it in a window of its own, so no plain click(). */
async function chooseWeekStart(value: string): Promise<void> {
	await browser.executeObsidian(async ({ app }, option) => {
		interface SettingsDialog {
			open(): void;
			close(): void;
			openTabById(id: string): void;
			activeTab: { containerEl: HTMLElement };
		}
		const { setting } = app as unknown as { setting: SettingsDialog };
		setting.open();
		setting.openTabById('daygrid');
		await new Promise((resolve) => window.setTimeout(resolve, 300));
		const dropdown = setting.activeTab.containerEl.querySelector('select');
		if (!dropdown) throw new Error('no dropdown in the settings tab');
		dropdown.value = option;
		dropdown.dispatchEvent(new Event('change', { bubbles: true }));
		setting.close();
	}, value);
}

describe('daygrid', () => {
	beforeEach(async () => {
		await browser.executeObsidian(({ app }) => {
			app.workspace.detachLeavesOfType('markdown');
		});
		// Not resetVault(): in wdio-obsidian-service 3.5.0 it garbles Japanese text in the notes it restores.
		for (const path of ['.obsidian/daily-notes.json', `日記/${await today()}.md`]) {
			await obsidianPage.write(path, readFileSync(`test/output/vault/${path}`, 'utf8'));
		}
		for (const [path, text] of Object.entries(FIXTURE)) await obsidianPage.write(path, text);
	});

	it('runs with no other community plugin', async () => {
		const plugins = await browser.executeObsidian(({ app }) =>
			Object.keys((app as unknown as { plugins: { plugins: object } }).plugins.plugins),
		);
		expect(plugins.filter((id) => !id.startsWith('wdio'))).toEqual(['daygrid']);
	});

	it('draws tasks and properties from daily notes in one month table', async () => {
		await openPage(`month: 2025-02\n${HABITS}`);
		await expectDone({
			読書: [1, 2, 4],
			ストレッチ: [6],
			'8,000歩': [2, 6],
			早起き: [2, 6],
		});
		await expect($$('.daygrid-month tbody tr:first-child [data-date]')).toBeElementsArrayOfSize(28);
	});

	it('draws a year grid per habit, with only the name over it', async () => {
		await openPage('habits: 読書');
		await expect($('.daygrid-habit > .daygrid-name')).toHaveText('読書');
		await expect($$('.daygrid-habit > *')).toBeElementsArrayOfSize(2);
		const days = await $$('.daygrid-year [data-date]').length;
		expect(days === 365 || days === 366).toBe(true);
	});

	it('is as large as the text of the note, whatever size the reader chose', async () => {
		await openPage(`view: month\n${HABITS}\n\`\`\`\n\n\`\`\`daygrid\nhabits: 読書`);
		await $('.workspace-leaf.mod-active .daygrid-year').waitForExist();
		const measure = (chosen: string) =>
			browser.execute((size) => {
				// Obsidian sets the same variable when the font size in the settings changes.
				document.body.style.setProperty('--font-text-size', size);
				const page = document.querySelector('.workspace-leaf.mod-active .view-content');
				const all = (selector: string) => Array.from(page?.querySelectorAll<HTMLElement>(selector) ?? []);
				const texts = all('.daygrid *').filter((el) => el.children.length === 0 && el.textContent && !el.closest('button'));
				return {
					text: [...new Set(texts.map((el) => getComputedStyle(el).fontSize))],
					yearCell: all('.daygrid-year .daygrid-cell')[0]?.offsetWidth,
					monthCell: all('.daygrid-month .daygrid-cell')[0]?.offsetWidth,
				};
			}, chosen);
		expect(await measure('16px')).toEqual({ text: ['16px'], yearCell: 16, monthCell: 20 });
		expect(await measure('24px')).toEqual({ text: ['24px'], yearCell: 24, monthCell: 30 });
		await browser.execute(() => document.body.style.removeProperty('--font-text-size'));
	});

	it('scrolls sideways, with today in view and the habit names in place', async () => {
		await openPage(`view: month\n${HABITS}\n\`\`\`\n\n\`\`\`daygrid\nhabits: 読書`);
		await $('.workspace-leaf.mod-active .daygrid-year').waitForExist();
		const measure = () =>
			browser.execute(() =>
				Array.from(document.querySelectorAll('.workspace-leaf.mod-active .daygrid-scroll')).map((scroller) => {
					const box = scroller.getBoundingClientRect();
					const name = scroller.querySelector('tbody th')?.getBoundingClientRect();
					const cell = scroller.querySelector('.is-today.daygrid-cell')?.getBoundingClientRect();
					return {
						scrolls: scroller.scrollWidth > scroller.clientWidth,
						todayInView:
							cell !== undefined && cell.left >= (name?.right ?? box.left) - 1 && cell.right <= box.right + 1,
						nameInPlace: !name || Math.abs(name.left - box.left) <= 1,
					};
				}),
			);
		const expected = Array(2).fill({ scrolls: true, todayInView: true, nameInPlace: true });
		await browser.waitUntil(async () => isDeepStrictEqual(await measure(), expected)).catch(() => undefined);
		expect(await measure()).toEqual(expected);
	});

	// Obsidian draws a block before it puts it on the page, and takes it off while it is far out of view.
	it('keeps its place when Obsidian puts the block on the page late or again', async () => {
		const places = await browser.executeObsidian(async ({ app, obsidian }) => {
			const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
			const frames = async (count: number) => {
				for (let i = 0; i < count; i++) await new Promise((resolve) => window.requestAnimationFrame(resolve));
			};
			const page = createDiv();
			page.setCssProps({ width: '300px', position: 'fixed' });
			const component = new obsidian.Component();
			component.load();
			await obsidian.MarkdownRenderer.render(app, '```daygrid\nhabits: 読書\n```', page, '', component);
			let scroller = page.querySelector('.daygrid-scroll');
			while (!scroller) {
				await wait(30);
				scroller = page.querySelector('.daygrid-scroll');
			}

			const seen: Record<string, [actual: number, wanted: number]> = {};
			/** Waits for the heatmap to scroll to `wanted`, and checks that it stays there. */
			const check = async (name: string, wanted: number) => {
				for (let tries = 0; tries < 100 && Math.abs(scroller.scrollLeft - wanted) > 20; tries++) await wait(30);
				await frames(4);
				seen[name] = [Math.round(scroller.scrollLeft), Math.round(wanted)];
			};
			const leaveAndReturn = async (pause?: () => Promise<unknown>) => {
				page.remove();
				await pause?.();
				document.body.append(page);
			};

			await wait(300);
			document.body.append(page);
			const end = scroller.scrollWidth - scroller.clientWidth;
			await check('late', end);
			await leaveAndReturn(() => wait(100));
			await check('again', end);
			await leaveAndReturn(() => frames(1));
			await check('again after one frame', end);
			await leaveAndReturn();
			await check('again at once', end);
			page.hide();
			await frames(2);
			page.show();
			await check('hidden and shown', end);

			// The reader's last scroll is lost when the block leaves in the same moment, but not the place before it.
			scroller.scrollTo({ left: 300 });
			await leaveAndReturn();
			await check('again while scrolling', end);

			scroller.scrollTo({ left: 200 });
			await frames(3);
			await leaveAndReturn(() => wait(100));
			await check('scrolled, again', 200);
			await leaveAndReturn();
			await check('scrolled, again at once', 200);
			component.unload();
			page.remove();
			return seen;
		});
		for (const [name, [actual, wanted]] of Object.entries(places)) {
			expect(wanted).toBeGreaterThan(99);
			expect({ name, near: Math.abs(actual - wanted) <= 20, actual }).toEqual({ name, near: true, actual });
		}
	});

	it('redraws when a task is ticked in the daily note', async () => {
		const date = await today();
		await openPage('view: month\nhabits:\n  - 読書\n  - 禁酒');
		await browser.waitUntil(async () => (await status('読書', date)) === 'missed');

		// Tick the real checkbox in the daily note, in a second tab.
		await browser.executeObsidian(async ({ app, obsidian }, path) => {
			const file = app.vault.getAbstractFileByPath(path);
			if (file instanceof obsidian.TFile) {
				await app.workspace.getLeaf('tab').openFile(file, { state: { mode: 'preview' } });
			}
		}, `日記/${date}.md`);
		await $('.workspace-leaf.mod-active .markdown-reading-view').$('li*=読書').$('input').click();

		await browser.waitUntil(async () => (await status('読書', date)) === 'done');
		expect(await obsidianPage.read(`日記/${date}.md`)).toContain('- [x] 読書');
	});

	it('redraws when a property changes', async () => {
		const date = await today();
		await openPage('view: month\nhabits: 禁酒');
		await browser.waitUntil(async () => (await status('禁酒', date)) === 'missed');
		await browser.executeObsidian(async ({ app, obsidian }, path) => {
			const file = app.vault.getAbstractFileByPath(path);
			if (file instanceof obsidian.TFile) {
				await app.fileManager.processFrontMatter(file, (properties: Record<string, unknown>) => {
					properties['禁酒'] = true;
				});
			}
		}, `日記/${date}.md`);
		await browser.waitUntil(async () => (await status('禁酒', date)) === 'done');
	});

	it('opens the daily note when a day is clicked', async () => {
		await openPage('month: 2025-02\nhabits: 読書');
		await $('[data-date="2025-02-02"]').click();
		await browser.waitUntil(
			async () =>
				(await browser.executeObsidian(({ app }) => app.workspace.getActiveFile()?.path)) === '日記/2025-02-02.md',
		);
	});

	it('moves to another month', async () => {
		await openPage('month: 2025-03\nhabits: 読書');
		await $('.daygrid-nav button:first-child').click();
		await expect($('.daygrid-period')).toHaveText('2025-02');
		await expectDone({ 読書: [1, 2, 4] });
	});

	it('follows another folder and a nested date format', async () => {
		await obsidianPage.write(
			'.obsidian/daily-notes.json',
			JSON.stringify({ folder: 'log', format: 'YYYY/MM/YYYY-MM-DD' }),
		);
		await obsidianPage.write('log/2025/02/2025-02-10.md', '- [x] 読書\n');
		await openPage('month: 2025-02\nhabits: 読書');
		await expectDone({ 読書: [10] });
	});

	it('explains a mistake in the block', async () => {
		await openPage('habits: 読書\nveiw: month');
		await expect($('.daygrid-error')).toHaveText(/veiw/);
	});

	it('inserts a starter block', async () => {
		await obsidianPage.write('空.md', '');
		await obsidianPage.openFile('空.md');
		await browser.executeObsidianCommand('daygrid:insert-block');
		await browser.waitUntil(async () => (await obsidianPage.read('空.md')).includes('```daygrid'));
	});

	it('redraws when a setting changes', async () => {
		await openPage('habits: 読書');
		const firstRow = () =>
			browser.execute(() => {
				const week = document.querySelectorAll('.daygrid-year .daygrid-week')[20];
				const date = week?.querySelector<HTMLElement>('[data-date]')?.dataset.date;
				return date && new Date(`${date}T00:00:00Z`).getUTCDay();
			});
		await browser.waitUntil(async () => (await firstRow()) === 0);
		await chooseWeekStart('monday');
		await browser.waitUntil(async () => (await firstRow()) === 1);
		await chooseWeekStart('auto');
	});

	// Last, because it restarts Obsidian in Japanese.
	it('takes pictures of the demo page in Japanese', async () => {
		await browser.execute(() => {
			window.localStorage.setItem('language', 'ja');
		});
		await browser.executeObsidianCommand('app:reload');
		await browser.waitUntil(
			async () =>
				await browser
					.executeObsidian(({ app, obsidian }) => app.workspace.layoutReady && obsidian.moment.locale() === 'ja')
					.catch(() => false),
		);
		await browser.executeObsidian(async ({ app, obsidian }) => {
			const file = app.vault.getAbstractFileByPath('習慣.md');
			if (file instanceof obsidian.TFile) {
				await app.workspace.getLeaf().openFile(file, { state: { mode: 'preview' } });
			}
		});
		await expect($('.markdown-reading-view .daygrid-year .daygrid-cell')).toExist();
		await expect($('.markdown-reading-view').$('.daygrid-period=直近1年')).toExist();
		await browser.pause(500);
		const kind = (await obsidianPage.getPlatform()).isMobile ? 'mobile' : 'desktop';
		await browser.saveScreenshot(`test/output/${kind}-${browser.getObsidianVersion()}.png`);
	});
});
