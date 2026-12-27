import { Events, moment, Plugin } from 'obsidian';
import { DailyNotes } from './daily-notes';
import { HeatmapBlock } from './heatmap-block';
import { strings } from './i18n';
import { DEFAULT_SETTINGS, HabitHeatmapSettingTab, type HabitHeatmapSettings } from './settings';

export default class HabitHeatmapPlugin extends Plugin {
	settings: HabitHeatmapSettings = DEFAULT_SETTINGS;
	strings = strings(moment.locale());
	events = new Events();
	dailyNotes = new DailyNotes(this.app, () => this.settings);

	async onload(): Promise<void> {
		this.settings = { ...DEFAULT_SETTINGS, ...((await this.loadData()) as Partial<HabitHeatmapSettings> | null) };
		this.registerMarkdownCodeBlockProcessor('habit-heatmap', (source, el, ctx) => {
			ctx.addChild(new HeatmapBlock(el, source, this));
		});
		this.addCommand({
			id: 'insert-block',
			name: this.strings.insertCommand,
			editorCallback: (editor) => editor.replaceSelection(this.strings.insertTemplate),
		});
		this.addSettingTab(new HabitHeatmapSettingTab(this.app, this));
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.events.trigger('settings-changed');
	}

	/** 0 = Sunday, 1 = Monday */
	weekStart(): number {
		if (this.settings.weekStart === 'auto') return moment.localeData().firstDayOfWeek();
		return this.settings.weekStart === 'monday' ? 1 : 0;
	}
}
