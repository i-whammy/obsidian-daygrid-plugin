import type { Settings } from '../../domain/settings';

export interface SettingsDriver {
	load(): Promise<unknown>;
	save(settings: Settings): Promise<void>;
}
