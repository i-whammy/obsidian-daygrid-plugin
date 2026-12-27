/** What the user can change in the settings tab. */
export interface Settings {
	/** Empty: follow the daily notes core plugin. */
	folder: string;
	/** Empty: follow the daily notes core plugin. */
	format: string;
	weekStart: 'auto' | 'sunday' | 'monday';
}

export const DEFAULT_SETTINGS: Settings = { folder: '', format: '', weekStart: 'auto' };

/** Fills in what saved data from another version lacks. */
export function toSettings(saved: unknown): Settings {
	return { ...DEFAULT_SETTINGS, ...(typeof saved === 'object' ? saved : {}) };
}

export function withSetting(settings: Settings, key: keyof Settings, value: string): Settings {
	return { ...settings, [key]: value.trim() };
}

/** 0 = Sunday, 1 = Monday. `localeDefault` is used while the setting follows the language. */
export function firstWeekday(settings: Settings, localeDefault: number): number {
	if (settings.weekStart === 'auto') return localeDefault;
	return settings.weekStart === 'monday' ? 1 : 0;
}
