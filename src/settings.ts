import { PluginSettingTab, Setting, type App, type SettingDefinitionItem } from 'obsidian';
import type HabitHeatmapPlugin from './main';

export interface HabitHeatmapSettings {
	/** Empty: follow the daily notes core plugin. */
	folder: string;
	/** Empty: follow the daily notes core plugin. */
	format: string;
	weekStart: 'auto' | 'sunday' | 'monday';
}

export const DEFAULT_SETTINGS: HabitHeatmapSettings = { folder: '', format: '', weekStart: 'auto' };

export class HabitHeatmapSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: HabitHeatmapPlugin,
	) {
		super(app, plugin);
	}

	/** Obsidian 1.13 and later draw the tab, and index it for search, from this. */
	getSettingDefinitions(): SettingDefinitionItem<keyof HabitHeatmapSettings>[] {
		const s = this.plugin.strings;
		return [
			{ name: s.setFolder, desc: s.setFolderDesc, control: { type: 'folder', key: 'folder' } },
			{ name: s.setFormat, desc: s.setFormatDesc, control: { type: 'text', key: 'format' } },
			{ name: s.setWeekStart, control: { type: 'dropdown', key: 'weekStart', options: this.weekStartOptions() } },
		];
	}

	async setControlValue(key: keyof HabitHeatmapSettings, value: string): Promise<void> {
		Object.assign(this.plugin.settings, { [key]: value.trim() });
		await this.plugin.saveSettings();
	}

	/** Fallback for Obsidian before 1.13. Can go once minAppVersion is 1.13.0. */
	display(): void {
		const { settings, strings: s } = this.plugin;
		this.containerEl.empty();
		new Setting(this.containerEl)
			.setName(s.setFolder)
			.setDesc(s.setFolderDesc)
			.addText((input) => input.setValue(settings.folder).onChange((value) => this.setControlValue('folder', value)));
		new Setting(this.containerEl)
			.setName(s.setFormat)
			.setDesc(s.setFormatDesc)
			.addText((input) => input.setValue(settings.format).onChange((value) => this.setControlValue('format', value)));
		new Setting(this.containerEl)
			.setName(s.setWeekStart)
			.addDropdown((input) =>
				input
					.addOptions(this.weekStartOptions())
					.setValue(settings.weekStart)
					.onChange((value) => this.setControlValue('weekStart', value)),
			);
	}

	private weekStartOptions(): Record<HabitHeatmapSettings['weekStart'], string> {
		const s = this.plugin.strings;
		return { auto: s.weekAuto, sunday: s.weekSunday, monday: s.weekMonday };
	}
}
