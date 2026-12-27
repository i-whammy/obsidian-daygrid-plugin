import { parseYaml } from 'obsidian';

export interface YamlDriver {
	/** Throws an Error that says what is wrong when the text is not YAML. */
	parse(source: string): unknown;
}

export function createYamlDriver(): YamlDriver {
	return { parse: (source) => parseYaml(source) as unknown };
}
