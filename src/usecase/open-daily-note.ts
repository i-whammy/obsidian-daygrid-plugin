import type { VaultDriver } from '../driver/vault-driver';

/** Opens the note behind a day; days without a note do nothing. */
export async function openDailyNote(vault: VaultDriver, path: string | null, inNewTab: boolean): Promise<void> {
	if (path !== null) await vault.openNote(path, inNewTab);
}
