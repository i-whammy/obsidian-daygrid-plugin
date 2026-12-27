import { Events, moment, Plugin } from 'obsidian';
import { DEFAULT_SETTINGS, type Settings } from './domain/settings';
import { createCalendarDriver } from './driver/calendar-driver';
import { createEditorDriver } from './driver/editor-driver';
import { createSettingsDriver } from './driver/settings-driver';
import { createVaultDriver } from './driver/vault-driver';
import { createYamlDriver } from './driver/yaml-driver';
import { messagesFor } from './handler/messages';
import { startPlugin } from './handler/start-plugin';

/** The entry point. Creates the drivers here, so that no other layer has to know how they are made. */
export default class HabitHeatmapPlugin extends Plugin {
	settings: Settings = DEFAULT_SETTINGS;
	messages = messagesFor(moment.locale());
	events = new Events();
	drivers = {
		vault: createVaultDriver(this.app),
		calendar: createCalendarDriver(),
		yaml: createYamlDriver(),
		settings: createSettingsDriver(this),
		editor: createEditorDriver,
	};

	async onload(): Promise<void> {
		await startPlugin(this);
	}
}
