import { debounce, Keymap, MarkdownRenderChild, moment, parseYaml, setIcon } from 'obsidian';
import { ConfigError, parseConfig, type BlockConfig } from './core/config';
import type { IsoDate } from './core/dates';
import { evaluate, toWeeks, visibleRange, type HabitResult } from './core/grid';
import type { DailyNote } from './daily-notes';
import type HabitHeatmapPlugin from './main';

/** One rendered `habit-heatmap` block. Redraws itself when a daily note changes. */
export class HeatmapBlock extends MarkdownRenderChild {
	private config: BlockConfig | null = null;
	private offset = 0;
	private drawn = '';
	private drawing = 0;
	private days = new Map<IsoDate, DailyNote>();

	constructor(
		containerEl: HTMLElement,
		private source: string,
		private plugin: HabitHeatmapPlugin,
	) {
		super(containerEl);
	}

	onload(): void {
		this.containerEl.addClass('habit-heatmap');
		try {
			this.config = parseConfig(this.parse(), this.plugin.strings);
		} catch (error) {
			if (!(error instanceof ConfigError)) throw error;
			this.containerEl.createDiv({ cls: 'habit-heatmap-error', text: `habit-heatmap: ${error.message}` });
			return;
		}

		const { metadataCache, vault } = this.plugin.app;
		const redraw = debounce(() => void this.draw(), 200);
		this.registerEvent(metadataCache.on('changed', redraw));
		this.registerEvent(metadataCache.on('resolved', redraw));
		this.registerEvent(vault.on('delete', redraw));
		this.registerEvent(vault.on('rename', redraw));
		this.registerEvent(this.plugin.events.on('settings-changed', redraw));
		// Picks up the new day after midnight; draw() does nothing when nothing changed.
		this.registerInterval(window.setInterval(redraw, 60_000));
		this.registerDomEvent(this.containerEl, 'click', (event) => this.openDay(event));
		void this.draw();
	}

	private parse(): unknown {
		try {
			return parseYaml(this.source);
		} catch (error) {
			const detail = error instanceof Error ? `: ${error.message}` : '';
			throw new ConfigError(this.plugin.strings.errYaml + detail);
		}
	}

	private async draw(): Promise<void> {
		const { config, plugin } = this;
		if (!config) return;
		const turn = ++this.drawing;
		const location = await plugin.dailyNotes.location();
		const days = await plugin.dailyNotes.load(location);
		if (turn !== this.drawing) return; // a newer draw has started

		const today = moment().format('YYYY-MM-DD');
		const range = visibleRange(config, today, this.offset);
		const results = config.habits.map((habit) => evaluate(habit, days, range, today));
		this.days = days;

		const weekStart = plugin.weekStart();
		const noteDates = [...days.keys()].filter((date) => date >= range[0] && date <= range[1]).sort();
		const state = JSON.stringify([today, range, weekStart, noteDates, results.map((r) => [[...r.statuses.values()], r.streak])]);
		if (state === this.drawn) return;
		this.drawn = state;

		const scrolled = this.containerEl.querySelector('.habit-heatmap-scroll')?.scrollLeft;
		this.containerEl.empty();
		if (days.size === 0) {
			this.containerEl.createDiv({
				cls: 'habit-heatmap-error',
				text: plugin.strings.noNotes(location.folder, location.format),
			});
			return;
		}
		if (config.color) this.setColor(this.containerEl, config.color);
		this.drawNavigation(range, today);
		if (config.view === 'month') this.drawMonth(results, today);
		else this.drawYear(results, range, today, weekStart);
		this.restoreScroll(scrolled, today);
	}

	private drawNavigation(range: [IsoDate, IsoDate], today: IsoDate): void {
		const { strings: s } = this.plugin;
		const nav = this.containerEl.createDiv({ cls: 'habit-heatmap-nav' });
		const button = (icon: string, label: string, step: number) => {
			const el = nav.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': label } });
			setIcon(el, icon);
			el.addEventListener('click', () => {
				this.offset += step;
				void this.draw();
			});
		};
		let label = `${range[0]} – ${range[1]}`;
		if (this.config?.view === 'month') label = range[0].slice(0, 7);
		else if (this.config?.year !== undefined) label = range[0].slice(0, 4);
		else if (range[1] === today) label = s.last12;

		button('chevron-left', s.previous, -1);
		nav.createSpan({ cls: 'habit-heatmap-period', text: label });
		button('chevron-right', s.next, 1);
	}

	/** One GitHub-style grid per habit: a column per week, a row per weekday. */
	private drawYear(results: HabitResult[], range: [IsoDate, IsoDate], today: IsoDate, weekStart: number): void {
		const { strings: s } = this.plugin;
		const weeks = toWeeks(...range, weekStart);
		const weekdays = moment.weekdaysMin();
		for (const result of results) {
			const section = this.containerEl.createDiv({ cls: 'habit-heatmap-habit' });
			if (result.habit.color) this.setColor(section, result.habit.color);
			const header = section.createDiv({ cls: 'habit-heatmap-header' });
			header.createSpan({ cls: 'habit-heatmap-name', text: result.habit.name });
			header.createSpan({
				cls: 'habit-heatmap-stats',
				text: `${s.doneDays(result.doneDays)} · ${s.streak(result.streak)}`,
			});

			const scroll = section.createDiv({ cls: 'habit-heatmap-scroll' });
			const grid = scroll.createDiv({ cls: 'habit-heatmap-year' });
			const labels = grid.createDiv({ cls: 'habit-heatmap-week habit-heatmap-weekdays' });
			labels.createDiv({ cls: 'habit-heatmap-month-label' });
			for (let i = 0; i < 7; i++) labels.createDiv({ text: i % 2 === 1 ? weekdays[(weekStart + i) % 7] : '' });

			let lastLabel = -3;
			weeks.forEach((week, index) => {
				const column = grid.createDiv({ cls: 'habit-heatmap-week' });
				// Name a month over the week that holds its first day, unless two names would touch.
				const first = week.find((date) => date?.endsWith('-01')) ?? (index === 0 ? week.find((date) => date) : null);
				const label = first && index - lastLabel >= 3 ? moment(first).format('MMM') : '';
				if (label) lastLabel = index;
				column.createDiv({ cls: 'habit-heatmap-month-label', text: label });
				for (const date of week) {
					const cell = column.createDiv({ cls: 'habit-heatmap-cell' });
					if (date) this.fillCell(cell, result, date, today);
				}
			});
		}
	}

	/** One table for all habits: a row per habit, a column per day. */
	private drawMonth(results: HabitResult[], today: IsoDate): void {
		const { strings: s } = this.plugin;
		const weekdays = moment.weekdaysMin();
		const scroll = this.containerEl.createDiv({ cls: 'habit-heatmap-scroll' });
		const table = scroll.createEl('table', { cls: 'habit-heatmap-month' });
		const head = table.createTHead().insertRow();
		head.createEl('th');
		for (const date of results[0]?.statuses.keys() ?? []) {
			const th = head.createEl('th', { cls: date === today ? 'is-today' : '' });
			th.createDiv({ text: weekdays[moment(date).day()] });
			th.createDiv({ text: String(Number(date.slice(8))) });
		}
		head.createEl('th');

		const body = table.createTBody();
		for (const result of results) {
			const row = body.insertRow();
			if (result.habit.color) this.setColor(row, result.habit.color);
			row.createEl('th', { cls: 'habit-heatmap-name', text: result.habit.name });
			for (const date of result.statuses.keys()) {
				this.fillCell(row.insertCell().createDiv({ cls: 'habit-heatmap-cell' }), result, date, today);
			}
			row.createEl('td', { cls: 'habit-heatmap-stats', text: s.doneDays(result.doneDays) });
		}
	}

	private fillCell(cell: HTMLElement, result: HabitResult, date: IsoDate, today: IsoDate): void {
		const status = result.statuses.get(date) ?? 'none';
		cell.dataset.date = date;
		cell.dataset.status = status;
		cell.toggleClass('is-today', date === today);
		cell.toggleClass('is-future', date > today);
		cell.toggleClass('has-note', this.days.has(date));
		if (date <= today) {
			// Obsidian shows aria-label as the hover tooltip.
			const day = moment(date).format('YYYY-MM-DD (dd)');
			cell.setAttribute('aria-label', `${day} ${result.habit.name}: ${this.plugin.strings[status]}`);
		}
	}

	private setColor(el: HTMLElement, color: string): void {
		el.style.setProperty('--habit-heatmap-done', color);
	}

	private restoreScroll(scrolled: number | undefined, today: IsoDate): void {
		window.requestAnimationFrame(() => {
			for (const el of Array.from(this.containerEl.querySelectorAll('.habit-heatmap-scroll'))) {
				if (scrolled !== undefined) {
					el.scrollLeft = scrolled;
					continue;
				}
				// First draw: bring today into view, which on narrow screens starts off-screen.
				const cell = el.querySelector(`[data-date="${today}"]`);
				if (cell) el.scrollLeft += cell.getBoundingClientRect().right + 8 - el.getBoundingClientRect().right;
			}
		});
	}

	private openDay(event: MouseEvent): void {
		const date = (event.target as HTMLElement).closest<HTMLElement>('.habit-heatmap-cell')?.dataset.date;
		const note = date ? this.days.get(date) : undefined;
		if (note) void this.plugin.app.workspace.getLeaf(Keymap.isModEvent(event)).openFile(note.file);
	}
}
