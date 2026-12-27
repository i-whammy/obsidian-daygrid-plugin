import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, firstWeekday, toSettings, withSetting } from '../../../src/domain/settings';

describe('settings', () => {
	it('fills in what saved data lacks', () => {
		expect(toSettings(null)).toEqual(DEFAULT_SETTINGS);
		expect(toSettings({ folder: '日記' })).toEqual({ ...DEFAULT_SETTINGS, folder: '日記' });
	});
	it('changes one setting without touching the original', () => {
		expect(withSetting(DEFAULT_SETTINGS, 'folder', ' 日記 ')).toEqual({ ...DEFAULT_SETTINGS, folder: '日記' });
		expect(DEFAULT_SETTINGS.folder).toBe('');
	});
	it('picks the first day of the week', () => {
		expect(firstWeekday(DEFAULT_SETTINGS, 1)).toBe(1);
		expect(firstWeekday({ ...DEFAULT_SETTINGS, weekStart: 'sunday' }, 1)).toBe(0);
		expect(firstWeekday({ ...DEFAULT_SETTINGS, weekStart: 'monday' }, 0)).toBe(1);
	});
});
