import { Component, Editor, TUI } from "@mariozechner/pi-tui";
import { styledText } from "./theme";

const MAX_PREVIEW_LINES = 10;

function truncateCode(code: string): string {
    const lines = code.split("\n");
    if (lines.length <= MAX_PREVIEW_LINES) return code;
    return (
        lines.slice(0, MAX_PREVIEW_LINES).join("\n") +
        `\n… (${lines.length - MAX_PREVIEW_LINES} more lines)`
    );
}

function runExecuteCodeConfirmation(
    tui: TUI,
    editor: Editor,
    addComponent: (c: Component) => void,
    removeComponent: (c: Component) => void,
    language: string,
    code: string,
) {
    return new Promise<boolean>((resolve) => {
        const preview = truncateCode(code);
        const previewLabel = styledText(preview, "dim");
        const promptLabel = styledText(`Run with ${language}?`, "bold");
        const hintLabel = styledText("(y/n)", "dim");

        const previousOnSubmit = editor.onSubmit;

        const cleanup = () => {
            editor.onSubmit = previousOnSubmit;
            removeComponent(previewLabel);
            removeComponent(promptLabel);
            removeComponent(hintLabel);
        };

        editor.onSubmit = (value) => {
            cleanup();
            resolve(value.trim().toLowerCase() === "y");
        };

        addComponent(previewLabel);
        addComponent(promptLabel);
        addComponent(hintLabel);
        tui.setFocus(editor);
    });
}

export { runExecuteCodeConfirmation, truncateCode };
