import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../src/domain/settings';
import { collectDailyNotes } from '../../../src/usecase/collect-daily-notes';
import { fakeVault } from './fake-drivers';

it('reads tasks and properties of the notes that are daily notes', async () => {
	const vault = fakeVault(
		{
			'日記/2026-12-26.md': { properties: { 歩数: 8200 }, taskLines: ['- [x] 読書 #habit', '- [ ] 運動'] },
			'日記/メモ.md': { taskLines: ['- [x] 読書'] },
			'2026-12-27.md': { taskLines: ['- [x] 読書'] },
		},
		{ folder: '日記' },
	);
	const { location, notes } = await collectDailyNotes(vault, DEFAULT_SETTINGS);
	expect(location).toEqual({ folder: '日記', format: 'YYYY-MM-DD' });
	expect([...notes]).toEqual([
		[
			'2026-12-26',
			{
				path: '日記/2026-12-26.md',
				properties: { 歩数: 8200 },
				tasks: [
					{ text: '読書', done: true },
					{ text: '運動', done: false },
				],
			},
		],
	]);
});

it('hands the chosen date format to the vault', async () => {
	const vault = fakeVault({ 'log/2026/12/27.md': {} });
	await collectDailyNotes(vault, { ...DEFAULT_SETTINGS, folder: 'log', format: 'YYYY/MM/DD' });
	expect(vault.parseDate).toHaveBeenCalledWith('2026/12/27', 'YYYY/MM/DD');
});
