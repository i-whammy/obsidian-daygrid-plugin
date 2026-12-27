import { starterBlock } from '../domain/starter-block';
import type { EditorDriver } from '../driver/editor-driver';

/** `habits` are sample names in the reader's language. */
export function insertStarterBlock(editor: EditorDriver, habits: string[]): void {
	editor.insertAtCursor(starterBlock(habits));
}
