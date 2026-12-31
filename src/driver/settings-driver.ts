import type { Plugin } from 'obsidian';
import type { SettingsDriver } from '../usecase/port/settings-driver';

export function createSettingsDriver(plugin: Plugin): SettingsDriver {
	return {
		load: () => plugin.loadData() as Promise<unknown>,
		save: (settings) => plugin.saveData(settings),
	};
}
