import type { Editor } from 'obsidian';

export interface EditorDriver {
	insertAtCursor(text: string): void;
}

export function createEditorDriver(editor: Editor): EditorDriver {
	return { insertAtCursor: (text) => editor.replaceSelection(text) };
}
