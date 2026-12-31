import { moment } from 'obsidian';
import type { CalendarDriver } from '../usecase/port/calendar-driver';

export function createCalendarDriver(): CalendarDriver {
	return {
		// Not moment(): the community review type-checks it as something that can't be called.
		today: () => moment.utc().local().format('YYYY-MM-DD'),
		localeWeekStart: () => moment.localeData().firstDayOfWeek(),
	};
}
