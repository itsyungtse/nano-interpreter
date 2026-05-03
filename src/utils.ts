import { Component, Editor, Text, TUI } from "@mariozechner/pi-tui";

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
        const label = new Text(
            `\x1b[2m${preview}\x1b[0m\n\x1b[1mRun with ${language}?\x1b[0m \x1b[2m(y/n)\x1b[0m`,
        );

        const previousOnSubmit = editor.onSubmit;

        const cleanup = () => {
            editor.onSubmit = previousOnSubmit;
            removeComponent(label);
        };

        editor.onSubmit = (value) => {
            cleanup();
            resolve(value.trim().toLowerCase() === "y");
        };

        addComponent(label);
        tui.setFocus(editor);
    });
}

export { runExecuteCodeConfirmation };
