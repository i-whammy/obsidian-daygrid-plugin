import { moment, normalizePath, TFile, type App } from 'obsidian';
import type { IsoDate } from './core/dates';
import { parseTaskLine, type DayRecord, type TaskEntry } from './core/record';
import type { HabitHeatmapSettings } from './settings';

export interface DailyNotesLocation {
	folder: string;
	format: string;
}

export interface DailyNote extends DayRecord {
	file: TFile;
}

const DEFAULT_FORMAT = 'YYYY-MM-DD';

/** Finds daily notes and reads their tasks and properties, without any other plugin. */
export class DailyNotes {
	private taskCache = new Map<string, { mtime: number; tasks: TaskEntry[] }>();

	constructor(
		private app: App,
		private settings: () => HabitHeatmapSettings,
	) {}

	/** Plugin settings win; otherwise the file where the core plugin keeps its own settings. */
	async location(): Promise<DailyNotesLocation> {
		let core: Partial<DailyNotesLocation> = {};
		try {
			const path = normalizePath(`${this.app.vault.configDir}/daily-notes.json`);
			if (await this.app.vault.adapter.exists(path)) {
				core = JSON.parse(await this.app.vault.adapter.read(path)) as Partial<DailyNotesLocation>;
			}
		} catch (error) {
			console.warn('Habit Heatmap: could not read the daily notes settings', error);
		}
		const { folder, format } = this.settings();
		const path = normalizePath(folder || core.folder || '/');
		return { folder: path === '/' ? '' : path, format: format || core.format || DEFAULT_FORMAT };
	}

	async load({ folder, format }: DailyNotesLocation): Promise<Map<IsoDate, DailyNote>> {
		const prefix = folder === '' ? '' : `${folder}/`;
		const days = new Map<IsoDate, DailyNote>();
		const files = this.app.vault.getMarkdownFiles().filter((file) => file.path.startsWith(prefix));
		await Promise.all(
			files.map(async (file) => {
				const name = file.path.slice(prefix.length, -'.md'.length);
				const date = moment(name, format, true);
				if (!date.isValid()) return;
				const iso = date.format('YYYY-MM-DD');
				const properties = this.app.metadataCache.getFileCache(file)?.frontmatter ?? {};
				days.set(iso, { file, properties, tasks: await this.tasks(file) });
			}),
		);
		return days;
	}

	private async tasks(file: TFile): Promise<TaskEntry[]> {
		const cache = this.app.metadataCache.getFileCache(file);
		// The metadata cache already knows which list items are tasks (and skips code blocks).
		const items = cache?.listItems?.filter((item) => item.task !== undefined) ?? [];
		if (items.length === 0) return [];
		const cached = this.taskCache.get(file.path);
		if (cached?.mtime === file.stat.mtime) return cached.tasks;

		const lines = (await this.app.vault.cachedRead(file)).split('\n');
		const tasks = items
			.map((item) => parseTaskLine(lines[item.position.start.line] ?? ''))
			.filter((task): task is TaskEntry => task !== null);
		this.taskCache.set(file.path, { mtime: file.stat.mtime, tasks });
		return tasks;
	}
}
