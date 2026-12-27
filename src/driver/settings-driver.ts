import type { Plugin } from 'obsidian';
import type { Settings } from '../domain/settings';

export interface SettingsDriver {
	load(): Promise<unknown>;
	save(settings: Settings): Promise<void>;
}

export function createSettingsDriver(plugin: Plugin): SettingsDriver {
	return {
		load: () => plugin.loadData() as Promise<unknown>,
		save: (settings) => plugin.saveData(settings),
	};
}
