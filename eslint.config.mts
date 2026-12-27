import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

function layer(name: string, forbidden: string[]) {
	return {
		files: [`src/${name}/**/*.ts`],
		rules: {
			'no-restricted-imports': ['error', { patterns: [{ group: forbidden, message: `Not allowed in ${name}/. See docs/HANDOFF.md.` }] }],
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
		'package-lock.json',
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
	// The layers: handler -> usecase -> domain, and usecase -> driver. Only handler and driver know Obsidian.
	layer('domain', ['obsidian', '**/usecase/*', '**/handler/*', '**/driver/*', '**/main']),
	layer('usecase', ['obsidian', '**/handler/*', '**/main']),
	layer('driver', ['**/usecase/*', '**/handler/*', '**/main']),
	layer('handler', ['**/driver/*']),
);
