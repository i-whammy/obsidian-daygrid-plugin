import { BLOCK_LANGUAGE } from '../domain/starter-block';
import type HabitHeatmapPlugin from '../main';
import { insertStarterBlock } from '../usecase/insert-starter-block';
import { loadSettings } from '../usecase/settings';
import { HeatmapBlock } from './heatmap-block';
import { HabitHeatmapSettingTab } from './settings-tab';

/** Runs when Obsidian loads the plugin: tells it which handler answers what. */
export async function startPlugin(plugin: HabitHeatmapPlugin): Promise<void> {
	plugin.settings = await loadSettings(plugin.drivers.settings);
	plugin.registerMarkdownCodeBlockProcessor(BLOCK_LANGUAGE, (source, el, ctx) => {
		ctx.addChild(new HeatmapBlock(el, source, plugin));
	});
	plugin.addCommand({
		id: 'insert-block',
		name: plugin.messages.insertCommand,
		editorCallback: (editor) => insertStarterBlock(plugin.drivers.editor(editor), plugin.messages.sampleHabits),
	});
	plugin.addSettingTab(new HabitHeatmapSettingTab(plugin.app, plugin));
}
