import { moment, normalizePath, type App } from 'obsidian';
import type { DailyNotesLocation } from '../domain/daily-note';
import type { IsoDate } from '../domain/date';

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

export function createVaultDriver(app: App): VaultDriver {
	const taskLines = new Map<string, { mtime: number; lines: string[] }>();

	const cacheOf = (path: string) => {
		const file = app.vault.getFileByPath(path);
		return file ? app.metadataCache.getFileCache(file) : null;
	};

	return {
		async readDailyNotesSettings() {
			// The core plugin has no public API; this file is where it keeps its settings.
			const path = normalizePath(`${app.vault.configDir}/daily-notes.json`);
			try {
				if (!(await app.vault.adapter.exists(path))) return {};
				return JSON.parse(await app.vault.adapter.read(path)) as Partial<DailyNotesLocation>;
			} catch (error) {
				console.warn('Habit Stamps: could not read the daily notes settings', error);
				return {};
			}
		},

		listNotePaths: () => app.vault.getMarkdownFiles().map((file) => file.path),

		parseDate(name, format) {
			const date = moment.utc(name, format, true);
			return date.isValid() ? date.format('YYYY-MM-DD') : null;
		},

		readProperties: (path) => cacheOf(path)?.frontmatter ?? {},

		async readTaskLines(path) {
			const file = app.vault.getFileByPath(path);
			const items = cacheOf(path)?.listItems?.filter((item) => item.task !== undefined) ?? [];
			if (!file || items.length === 0) return [];

			const known = taskLines.get(path);
			if (known?.mtime === file.stat.mtime) return known.lines;
			const text = (await app.vault.cachedRead(file)).split('\n');
			const lines = items.map((item) => text[item.position.start.line] ?? '');
			taskLines.set(path, { mtime: file.stat.mtime, lines });
			return lines;
		},

		async openNote(path, inNewTab) {
			const file = app.vault.getFileByPath(path);
			if (file) await app.workspace.getLeaf(inNewTab).openFile(file);
		},
	};
}
