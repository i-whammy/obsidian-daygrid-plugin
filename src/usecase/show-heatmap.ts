import { ConfigError, parseConfig, type ConfigProblem } from '../domain/block-config';
import type { DailyNotesLocation } from '../domain/daily-note';
import { buildHeatmap, type Heatmap } from '../domain/heatmap';
import { firstWeekday, type Settings } from '../domain/settings';
import type { CalendarDriver } from '../driver/calendar-driver';
import type { VaultDriver } from '../driver/vault-driver';
import type { YamlDriver } from '../driver/yaml-driver';
import { collectDailyNotes } from './collect-daily-notes';

export interface ShowHeatmapDrivers {
	vault: VaultDriver;
	calendar: CalendarDriver;
	yaml: YamlDriver;
}

export interface ShowHeatmapRequest {
	/** The text inside the code block. */
	source: string;
	/** How many pages the reader moved; negative is back. */
	offset: number;
	settings: Settings;
}

export type ShowHeatmapResult =
	| { kind: 'heatmap'; heatmap: Heatmap }
	| { kind: 'no-daily-notes'; location: DailyNotesLocation }
	| { kind: 'invalid'; problem: ConfigProblem };

export async function showHeatmap(
	{ vault, calendar, yaml }: ShowHeatmapDrivers,
	{ source, offset, settings }: ShowHeatmapRequest,
): Promise<ShowHeatmapResult> {
	let raw: unknown;
	try {
		raw = yaml.parse(source);
	} catch (error) {
		const detail = error instanceof Error ? error.message : '';
		return { kind: 'invalid', problem: { code: 'yaml', detail } };
	}

	try {
		const config = parseConfig(raw);
		const { location, notes } = await collectDailyNotes(vault, settings);
		if (notes.size === 0) return { kind: 'no-daily-notes', location };
		const weekStart = firstWeekday(settings, calendar.localeWeekStart());
		return { kind: 'heatmap', heatmap: buildHeatmap({ config, notes, today: calendar.today(), offset, weekStart }) };
	} catch (error) {
		if (error instanceof ConfigError) return { kind: 'invalid', problem: error.problem };
		throw error;
	}
}
