import path from 'node:path';
import { env } from 'node:process';
import { parseObsidianVersions } from 'wdio-obsidian-service';
import { makeDemoVault } from './test/make-demo-vault.mjs';

const cacheDir = path.resolve('.obsidian-cache');
const vault = path.resolve('test/output/vault');
// Workers load this file again; only the launcher may rewrite the vault.
if (!env.WDIO_WORKER_ID) makeDemoVault(vault);

// earliest = minAppVersion in manifest.json
const versions = await parseObsidianVersions(env.OBSIDIAN_VERSIONS ?? 'earliest/earliest latest/latest', { cacheDir });

export const config: WebdriverIO.Config = {
	runner: 'local',
	framework: 'mocha',
	specs: ['./test/e2e/**/*.e2e.ts'],
	maxInstances: Number(env.WDIO_MAX_INSTANCES ?? 3),
	capabilities: [
		...versions.map<WebdriverIO.Capabilities>(([appVersion, installerVersion]) => ({
			browserName: 'obsidian',
			'wdio:obsidianOptions': { appVersion, installerVersion, plugins: ['.'], vault },
		})),
		// The mobile layout, emulated on desktop. Not the same as a real phone.
		...versions.slice(-1).map<WebdriverIO.Capabilities>(([appVersion, installerVersion]) => ({
			browserName: 'obsidian',
			'wdio:obsidianOptions': { appVersion, installerVersion, plugins: ['.'], vault, emulateMobile: true },
			'goog:chromeOptions': { mobileEmulation: { deviceMetrics: { width: 390, height: 844 } } },
		})),
	],
	services: ['obsidian'],
	reporters: ['obsidian'],
	mochaOpts: { ui: 'bdd', timeout: 60_000 },
	strictSelectors: false,
	waitforInterval: 100,
	waitforTimeout: 8_000,
	logLevel: 'warn',
	cacheDir,
};
