import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../src/domain/settings';
import { showHeatmap, type ShowHeatmapDrivers } from '../../../src/usecase/show-heatmap';
import { fakeVault, fakeYaml, type FakeNote } from './fake-drivers';

const drivers = (notes: Record<string, FakeNote>, localeWeekStart = 0): ShowHeatmapDrivers => ({
	vault: fakeVault(notes),
	calendar: { today: () => '2026-12-27', localeWeekStart: () => localeWeekStart },
	yaml: fakeYaml,
});
const request = (source: string) => ({ source, offset: 0, settings: DEFAULT_SETTINGS });

describe('showHeatmap', () => {
	it('turns a block and the daily notes into a heatmap', async () => {
		const result = await showHeatmap(
			drivers({
				'2026-12-25.md': { taskLines: ['- [x] 読書'], properties: { 歩数: 7999 } },
				'2026-12-26.md': { taskLines: ['- [x] 読書'], properties: { 歩数: 8000 } },
			}),
			request('view: month\nhabits:\n  - 読書\n  - name: 8,000歩\n    property: 歩数\n    min: 8000'),
		);
		if (result.kind !== 'heatmap') throw new Error(result.kind);
		expect(result.heatmap.rows.map(({ name, statuses }) => [name, statuses.slice(24, 26)])).toEqual([
			['読書', ['done', 'done']],
			['8,000歩', ['missed', 'done']],
		]);
	});

	it('moves by pages', async () => {
		const result = await showHeatmap(drivers({ '2026-12-26.md': {} }), {
			...request('view: month\nhabits: 読書'),
			offset: -2,
		});
		expect(result).toMatchObject({ heatmap: { period: { kind: 'month', label: '2026-10' } } });
	});

	it('starts weeks as the settings say, or as the language does', async () => {
		const firstWeekday = async (weekStart: 'auto' | 'sunday') => {
			const result = await showHeatmap(drivers({ '2026-12-26.md': {} }, 1), {
				...request('habits: 読書'),
				settings: { ...DEFAULT_SETTINGS, weekStart },
			});
			if (result.kind !== 'heatmap') throw new Error(result.kind);
			const { days, weeks } = result.heatmap;
			return days[weeks[1]?.days[0] ?? -1]?.weekday;
		};
		expect(await firstWeekday('auto')).toBe(1);
		expect(await firstWeekday('sunday')).toBe(0);
	});

	it('says where it looked when there are no daily notes', async () => {
		expect(await showHeatmap(drivers({ 'メモ.md': {} }), request('habits: 読書'))).toEqual({
			kind: 'no-daily-notes',
			location: { folder: '', format: 'YYYY-MM-DD' },
		});
	});

	it('reports mistakes in the block instead of failing', async () => {
		expect(await showHeatmap(drivers({}), request('habits: [読書'))).toMatchObject({
			kind: 'invalid',
			problem: { code: 'yaml' },
		});
		expect(await showHeatmap(drivers({}), request('habits: 読書\nview: week'))).toEqual({
			kind: 'invalid',
			problem: { code: 'view' },
		});
	});

	it('does not hide other failures', async () => {
		const broken = drivers({ '2026-12-26.md': {} });
		broken.vault.readTaskLines = () => Promise.reject(new Error('disk'));
		await expect(showHeatmap(broken, request('habits: 読書'))).rejects.toThrow('disk');
	});
});
