import { PluginSettingTab, Setting, type App, type SettingDefinitionItem } from 'obsidian';
import type { Settings } from '../domain/settings';
import type HabitHeatmapPlugin from '../main';
import { changeSetting } from '../usecase/settings';

export class HabitHeatmapSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: HabitHeatmapPlugin,
	) {
		super(app, plugin);
	}

	/** Obsidian 1.13 and later draw the tab, and index it for search, from this. */
	getSettingDefinitions(): SettingDefinitionItem<keyof Settings>[] {
		const { folder, format, weekStart } = this.plugin.messages;
		return [
			{ ...folder, control: { type: 'folder', key: 'folder' } },
			{ ...format, control: { type: 'text', key: 'format' } },
			{ name: weekStart.name, control: { type: 'dropdown', key: 'weekStart', options: this.weekStartOptions() } },
		];
	}

	async setControlValue(key: keyof Settings, value: string): Promise<void> {
		const { plugin } = this;
		const { settings, saved } = changeSetting(plugin.drivers.settings, plugin.settings, key, value);
		plugin.settings = settings;
		await saved;
		plugin.events.trigger('settings-changed');
	}

	/** Fallback for Obsidian before 1.13. Can go once minAppVersion is 1.13.0. */
	display(): void {
		const { settings, messages } = this.plugin;
		this.containerEl.empty();
		for (const key of ['folder', 'format'] as const) {
			new Setting(this.containerEl)
				.setName(messages[key].name)
				.setDesc(messages[key].desc)
				.addText((input) => input.setValue(settings[key]).onChange((value) => this.setControlValue(key, value)));
		}
		new Setting(this.containerEl).setName(messages.weekStart.name).addDropdown((input) =>
			input
				.addOptions(this.weekStartOptions())
				.setValue(settings.weekStart)
				.onChange((value) => this.setControlValue('weekStart', value)),
		);
	}

	private weekStartOptions(): Record<Settings['weekStart'], string> {
		const { auto, sunday, monday } = this.plugin.messages.weekStart;
		return { auto, sunday, monday };
	}
}
