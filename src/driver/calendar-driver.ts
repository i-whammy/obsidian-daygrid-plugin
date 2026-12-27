import { moment } from 'obsidian';
import type { IsoDate } from '../domain/date';

export interface CalendarDriver {
	today(): IsoDate;
	/** The first day of the week in the app's language; 0 = Sunday. */
	localeWeekStart(): number;
}

export function createCalendarDriver(): CalendarDriver {
	return {
		// Not moment(): the community review type-checks it as something that can't be called.
		today: () => moment.utc().local().format('YYYY-MM-DD'),
		localeWeekStart: () => moment.localeData().firstDayOfWeek(),
	};
}
