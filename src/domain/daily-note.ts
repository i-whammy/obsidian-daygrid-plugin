import type { IsoDate } from './date';
import type { DayRecord } from './habit';
import type { Settings } from './settings';

/** Where daily notes live and how they are named. An empty folder is the vault root. */
export interface DailyNotesLocation {
	folder: string;
	format: string;
}

export interface DailyNote extends DayRecord {
	path: string;
}

export type DailyNotes = Map<IsoDate, DailyNote>;

const DEFAULT_FORMAT = 'YYYY-MM-DD';

function cleanFolder(folder: string): string {
	return folder
		.normalize('NFC')
		.replace(/[\\/]+/g, '/')
		.replace(/^\/|\/$/g, '')
		.trim();
}

/** The plugin's own settings win over those of the daily notes core plugin. */
export function resolveLocation(settings: Settings, core: Partial<DailyNotesLocation>): DailyNotesLocation {
	return {
		folder: cleanFolder(settings.folder || core.folder || ''),
		format: settings.format || core.format || DEFAULT_FORMAT,
	};
}

/**
 * The part of a note's path that the date format describes, such as "2026/12/2026-12-27".
 * Null when the note is outside the daily notes folder.
 */
export function datedName(path: string, { folder }: DailyNotesLocation): string | null {
	const prefix = folder === '' ? '' : `${folder}/`;
	return path.startsWith(prefix) && path.endsWith('.md') ? path.slice(prefix.length, -'.md'.length) : null;
}
