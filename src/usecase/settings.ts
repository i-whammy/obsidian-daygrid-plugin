import { toSettings, withSetting, type Settings } from '../domain/settings';
import type { SettingsDriver } from '../driver/settings-driver';

export async function loadSettings(driver: SettingsDriver): Promise<Settings> {
	return toSettings(await driver.load());
}

/** The new settings apply at once; `saved` resolves when they are stored. */
export function changeSetting(
	driver: SettingsDriver,
	settings: Settings,
	key: keyof Settings,
	value: string,
): { settings: Settings; saved: Promise<void> } {
	const changed = withSetting(settings, key, value);
	return { settings: changed, saved: driver.save(changed) };
}
