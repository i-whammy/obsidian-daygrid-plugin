import type { DailyNotesLocation } from '../../domain/daily-note';
import type { IsoDate } from '../../domain/date';

/** The vault, as far as the use cases need it. */
export interface VaultDriver {
	/** The settings of the daily notes core plugin; empty when there are none. */
	readDailyNotesSettings(): Promise<Partial<DailyNotesLocation>>;
	listNotePaths(): string[];
	/** Reads a name such as "2026-12-27" strictly by a moment.js format. */
	parseDate(name: string, format: string): IsoDate | null;
	readProperties(path: string): Record<string, unknown>;
	/** The lines that Obsidian itself takes for tasks, so not those in code blocks. */
	readTaskLines(path: string): Promise<string[]>;
	openNote(path: string, inNewTab: boolean): Promise<void>;
}
