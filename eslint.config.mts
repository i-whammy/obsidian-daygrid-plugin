import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

/**
 * Lets a layer import its own files (./) and what is listed, and nothing else.
 * '../domain/' is a folder in src, however deep the importing file is; other names are packages.
 */
function layer(name: string, allowed: string[]) {
	const sources = allowed.map((source) => {
		const path = source.replace(/^\.\.\//, '');
		return path === source ? `${source}$` : `(?:\\.\\./)+${path}${path.endsWith('/') ? '' : '$'}`;
	});
	// The last part stops a path that goes back out of an allowed folder, such as ../domain/../driver/.
	const regex = `^(?!(?:${['\\./', ...sources].join('|')})(?!.*\\.\\./))`;
	return {
		files: [`src/${name}/**/*.ts`],
		rules: {
			'no-restricted-imports': [
				'error',
				{ patterns: [{ regex, message: `${name}/ may import only: ${['./', ...allowed].join(', ')}. See docs/design.md.` }] },
			],
		},
	} as const;
}

export default defineConfig(
	globalIgnores([
		'node_modules',
		'test/output',
		'test/make-demo-vault.mjs',
		'.obsidian-cache',
		'dist',
		'esbuild.config.mjs',
		'version-bump.mjs',
		'versions.json',
		'main.js',
		'package.json',
		'tsconfig.json',
	]),
	{
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mts', 'manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	// The layers: handler -> usecase -> domain, and driver -> usecase/port. Only handler and driver know Obsidian.
	layer('domain', []),
	layer('usecase', ['../domain/']),
	layer('driver', ['../domain/', '../usecase/port/', 'obsidian']),
	layer('handler', ['../domain/', '../usecase/', '../main', 'obsidian']),
);
