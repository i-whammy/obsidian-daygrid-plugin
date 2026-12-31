import { parseYaml } from 'obsidian';
import type { YamlDriver } from '../usecase/port/yaml-driver';

export function createYamlDriver(): YamlDriver {
	return { parse: (source) => parseYaml(source) as unknown };
}
