import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '../../../src/domain/settings';
import { insertStarterBlock } from '../../../src/usecase/insert-starter-block';
import { openDailyNote } from '../../../src/usecase/open-daily-note';
import { changeSetting, loadSettings } from '../../../src/usecase/settings';
import { fakeVault } from './fake-drivers';

describe('openDailyNote', () => {
	it('opens the note of a day', async () => {
		const vault = fakeVault({});
		await openDailyNote(vault, '日記/2026-12-27.md', true);
		expect(vault.openNote).toHaveBeenCalledWith('日記/2026-12-27.md', true);
	});
	it('does nothing for a day without a note', async () => {
		const vault = fakeVault({});
		await openDailyNote(vault, null, false);
		expect(vault.openNote).not.toHaveBeenCalled();
	});
});

describe('settings', () => {
	const driverWith = (saved: unknown) => ({
		load: () => Promise.resolve(saved),
		save: vi.fn((_: Settings) => Promise.resolve()),
	});

	it('loads defaults on the first run', async () => {
		expect(await loadSettings(driverWith(null))).toEqual(DEFAULT_SETTINGS);
	});
	it('saves a change and returns it', async () => {
		const driver = driverWith(null);
		const { settings, saved } = changeSetting(driver, DEFAULT_SETTINGS, 'folder', '日記 ');
		await saved;
		expect(settings).toEqual({ ...DEFAULT_SETTINGS, folder: '日記' });
		expect(driver.save).toHaveBeenCalledWith(settings);
	});
});

describe('insertStarterBlock', () => {
	it('inserts a block that lists the sample habits', () => {
		const insertAtCursor = vi.fn();
		insertStarterBlock({ insertAtCursor }, ['読書', '運動']);
		expect(insertAtCursor).toHaveBeenCalledWith('```habit-heatmap\nhabits:\n  - 読書\n  - 運動\n```\n');
	});
});
