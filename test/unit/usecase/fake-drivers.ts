import { vi } from 'vitest';
import { parse } from 'yaml';
import type { DailyNotesLocation } from '../../../src/domain/daily-note';
import type { VaultDriver } from '../../../src/usecase/port/vault-driver';
import type { YamlDriver } from '../../../src/usecase/port/yaml-driver';

export interface FakeNote {
	properties?: Record<string, unknown>;
	taskLines?: string[];
}

/** A vault in memory. It reads only names like 2026-12-27, whatever the format. */
export function fakeVault(notes: Record<string, FakeNote>, core: Partial<DailyNotesLocation> = {}) {
	return {
		readDailyNotesSettings: () => Promise.resolve(core),
		listNotePaths: () => Object.keys(notes),
		parseDate: vi.fn<VaultDriver['parseDate']>((name) => (/^\d{4}-\d{2}-\d{2}$/.test(name) ? name : null)),
		readProperties: (path: string) => notes[path]?.properties ?? {},
		readTaskLines: (path: string) => Promise.resolve(notes[path]?.taskLines ?? []),
		openNote: vi.fn<VaultDriver['openNote']>(() => Promise.resolve()),
	} satisfies VaultDriver;
}

export const fakeYaml: YamlDriver = { parse: (source) => parse(source) as unknown };
