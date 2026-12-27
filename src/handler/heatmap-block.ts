import { debounce, Keymap, MarkdownRenderChild } from 'obsidian';
import type HabitHeatmapPlugin from '../main';
import { openDailyNote } from '../usecase/open-daily-note';
import { showHeatmap, type ShowHeatmapResult } from '../usecase/show-heatmap';
import { drawHeatmap, restoreScroll } from './heatmap-view';

/** One `habit-heatmap` block in a note. Obsidian loads and unloads it, and it redraws when notes change. */
export class HeatmapBlock extends MarkdownRenderChild {
	private offset = 0;
	private drawn = '';
	private latestRequest = 0;

	constructor(
		containerEl: HTMLElement,
		private source: string,
		private plugin: HabitHeatmapPlugin,
	) {
		super(containerEl);
	}

	onload(): void {
		this.containerEl.addClass('habit-heatmap');
		const { metadataCache, vault } = this.plugin.app;
		const redraw = debounce(() => void this.show(), 200);
		this.registerEvent(metadataCache.on('changed', redraw));
		this.registerEvent(metadataCache.on('resolved', redraw));
		this.registerEvent(vault.on('delete', redraw));
		this.registerEvent(vault.on('rename', redraw));
		this.registerEvent(this.plugin.events.on('settings-changed', redraw));
		// Picks up the new day after midnight; nothing is redrawn when nothing changed.
		this.registerInterval(window.setInterval(redraw, 60_000));
		this.registerDomEvent(this.containerEl, 'click', (event) => this.onClick(event));
		void this.show();
	}

	private async show(): Promise<void> {
		const request = ++this.latestRequest;
		const { drivers, settings } = this.plugin;
		const result = await showHeatmap(drivers, { source: this.source, offset: this.offset, settings });
		if (request !== this.latestRequest) return; // a newer request has started

		const state = JSON.stringify(result);
		if (state === this.drawn) return;
		this.drawn = state;
		this.draw(result);
	}

	private draw(result: ShowHeatmapResult): void {
		const { containerEl } = this;
		const { messages } = this.plugin;
		const scrolled = containerEl.querySelector('.habit-heatmap-scroll')?.scrollLeft;
		containerEl.empty();
		if (result.kind === 'heatmap') {
			drawHeatmap(containerEl, result.heatmap, messages, (pages) => {
				this.offset += pages;
				void this.show();
			});
			restoreScroll(containerEl, scrolled);
			return;
		}
		const text =
			result.kind === 'invalid'
				? `habit-heatmap: ${messages.problem(result.problem)}`
				: messages.noDailyNotes(result.location);
		containerEl.createDiv({ cls: 'habit-heatmap-error', text });
	}

	private onClick(event: MouseEvent): void {
		const path = (event.target as HTMLElement).closest<HTMLElement>('.habit-heatmap-cell')?.dataset.note;
		void openDailyNote(this.plugin.drivers.vault, path ?? null, Boolean(Keymap.isModEvent(event)));
	}
}
