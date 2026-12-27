import { describe, expect, it } from 'vitest';
import { datedName, resolveLocation } from '../../../src/domain/daily-note';
import { DEFAULT_SETTINGS } from '../../../src/domain/settings';

describe('resolveLocation', () => {
	it('uses the vault root and ISO dates when nothing is set', () => {
		expect(resolveLocation(DEFAULT_SETTINGS, {})).toEqual({ folder: '', format: 'YYYY-MM-DD' });
	});
	it('follows the core plugin', () => {
		expect(resolveLocation(DEFAULT_SETTINGS, { folder: '日記', format: 'YYYY/MM/DD' })).toEqual({
			folder: '日記',
			format: 'YYYY/MM/DD',
		});
	});
	it('prefers the plugin settings', () => {
		const settings = { ...DEFAULT_SETTINGS, folder: 'log' };
		expect(resolveLocation(settings, { folder: '日記', format: 'YYYY' })).toEqual({ folder: 'log', format: 'YYYY' });
	});
	it.each([
		['/', ''],
		['/日記/', '日記'],
		['a//b/', 'a/b'],
	])('cleans the folder %s', (folder, expected) => {
		expect(resolveLocation(DEFAULT_SETTINGS, { folder }).folder).toBe(expected);
	});
});

describe('datedName', () => {
	it.each([
		['日記/2026-12-27.md', '日記', '2026-12-27'],
		['日記/2026/12/27.md', '日記', '2026/12/27'],
		['2026-12-27.md', '', '2026-12-27'],
		['日記2/2026-12-27.md', '日記', null],
		['2026-12-27.md', '日記', null],
		['日記/2026-12-27.canvas', '日記', null],
	])('%s in "%s"', (path, folder, expected) => {
		expect(datedName(path, { folder, format: 'YYYY-MM-DD' })).toBe(expected);
	});
});
