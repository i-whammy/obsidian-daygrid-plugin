import type { Editor } from 'obsidian';
import type { EditorDriver } from '../usecase/port/editor-driver';

export function createEditorDriver(editor: Editor): EditorDriver {
	return {
		insertAtCursor: (text) => {
			editor.replaceSelection(text);
		},
	};
}
