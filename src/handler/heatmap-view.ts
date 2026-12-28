import { moment, setIcon } from 'obsidian';
import type { Day, Heatmap, HabitRow, Period } from '../domain/heatmap';
import type { Messages } from './messages';

/** Draws a heatmap into `container`. All decisions are already made in the domain layer. */
export function drawHeatmap(
	container: HTMLElement,
	heatmap: Heatmap,
	messages: Messages,
	movePage: (pages: number) => void,
): void {
	if (heatmap.color) setColor(container, heatmap.color);
	drawNavigation(container, heatmap.period, messages, movePage);
	if (heatmap.view === 'month') drawMonth(container, heatmap, messages);
	else for (const row of heatmap.rows) drawYear(container, heatmap, row, messages);
}

function drawNavigation(
	container: HTMLElement,
	period: Period,
	messages: Messages,
	movePage: (pages: number) => void,
): void {
	const nav = container.createDiv({ cls: 'daygrid-nav' });
	const button = (icon: string, label: string, pages: number) => {
		const el = nav.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': label } });
		setIcon(el, icon);
		el.addEventListener('click', () => movePage(pages));
	};
	button('chevron-left', messages.previous, -1);
	nav.createSpan({ cls: 'daygrid-period', text: periodLabel(period, messages) });
	button('chevron-right', messages.next, 1);
}

function periodLabel(period: Period, messages: Messages): string {
	if (period.kind === 'last-12-months') return messages.last12Months;
	return period.kind === 'range' ? `${period.from} – ${period.to}` : period.label;
}

/** One GitHub-style grid for one habit: a column per week, a row per weekday. */
function drawYear(container: HTMLElement, { days, weeks }: Heatmap, row: HabitRow, messages: Messages): void {
	const section = container.createDiv({ cls: 'daygrid-habit' });
	if (row.color) setColor(section, row.color);
	const header = section.createDiv({ cls: 'daygrid-header' });
	header.createSpan({ cls: 'daygrid-name', text: row.name });
	header.createSpan({ cls: 'daygrid-stats', text: messages.streak(row.streak) });

	const grid = section.createDiv({ cls: 'daygrid-scroll' }).createDiv({ cls: 'daygrid-year' });
	const weekdays = moment.weekdaysMin();
	const months = moment.monthsShort();

	// The second week is always whole, so it tells which weekday each row is.
	const labels = grid.createDiv({ cls: 'daygrid-week daygrid-weekdays' });
	labels.createDiv({ cls: 'daygrid-month-label' });
	weeks[1]?.days.forEach((index, position) => {
		const day = index === null ? undefined : days[index];
		labels.createDiv({ text: day && position % 2 === 1 ? weekdays[day.weekday] : '' });
	});

	for (const week of weeks) {
		const column = grid.createDiv({ cls: 'daygrid-week' });
		column.createDiv({
			cls: 'daygrid-month-label',
			text: week.monthLabel === null ? '' : months[week.monthLabel],
		});
		for (const index of week.days) drawCell(column, days, row, index, messages);
	}
}

/** One table for all habits: a row per habit, a column per day. */
function drawMonth(container: HTMLElement, { days, rows }: Heatmap, messages: Messages): void {
	const weekdays = moment.weekdaysMin();
	const table = container
		.createDiv({ cls: 'daygrid-scroll' })
		.createEl('table', { cls: 'daygrid-month' });
	const head = table.createTHead().insertRow();
	head.createEl('th');
	for (const day of days) {
		const th = head.createEl('th', { cls: day.when === 'today' ? 'is-today' : '' });
		th.createDiv({ text: weekdays[day.weekday] });
		th.createDiv({ text: String(Number(day.date.slice(8))) });
	}

	const body = table.createTBody();
	for (const row of rows) {
		const tr = body.insertRow();
		if (row.color) setColor(tr, row.color);
		tr.createEl('th', { cls: 'daygrid-name', text: row.name });
		days.forEach((_, index) => drawCell(tr.insertCell(), days, row, index, messages));
	}
}

function drawCell(parent: HTMLElement, days: Day[], row: HabitRow, index: number | null, messages: Messages): void {
	const cell = parent.createDiv({ cls: 'daygrid-cell' });
	const day = index === null ? undefined : days[index];
	if (index === null || !day) return;
	const status = row.statuses[index] ?? 'none';
	cell.dataset.date = day.date;
	cell.dataset.status = status;
	cell.addClass(`is-${day.when}`);
	if (day.notePath !== null) {
		cell.addClass('has-note');
		cell.dataset.note = day.notePath;
	}
	if (day.when !== 'future') {
		// Obsidian shows aria-label as the hover tooltip.
		const weekday = moment.weekdaysMin()[day.weekday];
		cell.setAttribute('aria-label', `${day.date} (${weekday}) ${row.name}: ${messages.status[status]}`);
	}
}

function setColor(el: HTMLElement, color: string): void {
	el.style.setProperty('--daygrid-done', color);
}

/** How far the reader scrolled; undefined until `restoreScroll` has placed the heatmap. */
export function scrollPosition(container: HTMLElement): number | undefined {
	return container.querySelector('.daygrid-scroll.is-placed')?.scrollLeft;
}

/** Keeps the reader's scroll position; on the first draw, brings today into view. */
export function restoreScroll(container: HTMLElement, scrolled: number | undefined): void {
	for (const el of Array.from(container.querySelectorAll('.daygrid-scroll'))) {
		// Obsidian may put the block on the page later, and until then nothing has a size to scroll by.
		const observer = new ResizeObserver(() => {
			if (el.clientWidth === 0) return;
			observer.disconnect();
			el.scrollLeft = scrolled ?? el.scrollLeft + distanceToToday(el);
			el.addClass('is-placed');
		});
		observer.observe(el);
	}
}

function distanceToToday(scroller: Element): number {
	const cell = scroller.querySelector('.daygrid-cell.is-today');
	return cell ? cell.getBoundingClientRect().right + 8 - scroller.getBoundingClientRect().right : 0;
}
