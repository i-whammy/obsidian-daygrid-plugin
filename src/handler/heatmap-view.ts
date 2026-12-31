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
		el.addEventListener('click', () => {
			movePage(pages);
		});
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
	section.createDiv({ cls: 'daygrid-name', text: row.name });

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
		days.forEach((_, index) => {
			drawCell(tr.insertCell(), days, row, index, messages);
		});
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
		const weekday = moment.weekdaysMin(day.weekday);
		cell.setAttribute('aria-label', `${day.date} (${weekday}) ${row.name}: ${messages.status[status]}`);
	}
}

function setColor(el: HTMLElement, color: string): void {
	el.style.setProperty('--daygrid-done', color);
}

/**
 * Brings today into view until the reader scrolls, and then keeps to where they scrolled.
 * `positions` holds one place per grid, and outlives the redraws.
 */
export function keepScroll(container: HTMLElement, positions: number[]): void {
	Array.from(container.querySelectorAll<HTMLElement>('.daygrid-scroll')).forEach((el, index) => {
		const place = () => {
			if (el.clientWidth > 0) el.scrollLeft = positions[index] ?? el.scrollLeft + distanceToToday(el);
		};
		// Obsidian draws a block before it puts it on the page, and takes it off while it is far out of view.
		// Off the page nothing has a size to scroll by, and the browser forgets how far it was scrolled.
		let onPage = false;
		new ResizeObserver(() => {
			const wasOnPage = onPage;
			onPage = el.clientWidth > 0;
			if (onPage && !wasOnPage) place();
		}).observe(el);
		// The size looks unchanged when the block leaves and comes back before the screen is drawn again.
		el.onNodeInserted(place);
		el.addEventListener('scroll', () => {
			// The grid of a block that has just come back stands at its start until `place` is called, and that is
			// not where the reader scrolled. onNodeInserted calls it through an animation: before this frame is
			// drawn, or while the animation still runs, in a later one.
			el.win.requestAnimationFrame(() => {
				if (onPage && el.clientWidth > 0 && el.getAnimations().length === 0) positions[index] = el.scrollLeft;
			});
		});
	});
}

function distanceToToday(scroller: Element): number {
	const cell = scroller.querySelector('.daygrid-cell.is-today');
	return cell ? cell.getBoundingClientRect().right + 8 - scroller.getBoundingClientRect().right : 0;
}
