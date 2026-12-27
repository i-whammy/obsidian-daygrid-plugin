export const BLOCK_LANGUAGE = 'habit-heatmap';

/** A block that works as it is, for people to edit. */
export function starterBlock(habits: string[]): string {
	return ['```' + BLOCK_LANGUAGE, 'habits:', ...habits.map((name) => `  - ${name}`), '```', ''].join('\n');
}
