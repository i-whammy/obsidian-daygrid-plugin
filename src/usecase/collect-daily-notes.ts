import { datedName, resolveLocation, type DailyNotes, type DailyNotesLocation } from '../domain/daily-note';
import { parseTaskLine } from '../domain/habit';
import type { Settings } from '../domain/settings';
import type { VaultDriver } from '../driver/vault-driver';

/** Finds the daily notes and reads what habits are judged by. */
export async function collectDailyNotes(
	vault: VaultDriver,
	settings: Settings,
): Promise<{ location: DailyNotesLocation; notes: DailyNotes }> {
	const location = resolveLocation(settings, await vault.readDailyNotesSettings());
	const notes: DailyNotes = new Map();
	await Promise.all(
		vault.listNotePaths().map(async (path) => {
			const name = datedName(path, location);
			const date = name === null ? null : vault.parseDate(name, location.format);
			if (date === null) return;
			const lines = await vault.readTaskLines(path);
			notes.set(date, {
				path,
				properties: vault.readProperties(path),
				tasks: lines.map(parseTaskLine).filter((task) => task !== null),
			});
		}),
	);
	return { location, notes };
}
