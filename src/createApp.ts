import { Agent } from "@mariozechner/pi-agent-core";
import {
    TUI,
    Text,
    TruncatedText,
    Editor,
    Markdown,
    Loader,
    Box,
    Spacer,
    ProcessTerminal,
} from "@mariozechner/pi-tui";
import type { MarkdownTheme } from "@mariozechner/pi-tui";
import { runExecuteCodeConfirmation } from "./utils";
import { appendFileSync } from "node:fs";
import { join } from "node:path";

const LOG_FILE = join(process.cwd(), "error.log");

const ALLOWED_LANGUAGES = new Set(["osascript", "python3", "node", "ruby", "bash"]);

function logError(source: string, err: unknown) {
    const msg = err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err);
    const line = `[${new Date().toISOString()}] [${source}] ${msg}\n`;
    try {
        appendFileSync(LOG_FILE, line);
    } catch {
        // can't write log — silently ignore to avoid recursive errors
    }
}

// ── Markdown theme ────────────────────────────────────────────────────────────
const markdownTheme: MarkdownTheme = {
    heading: (t) => `\x1b[1;33m${t}\x1b[0m`,
    link: (t) => `\x1b[36m${t}\x1b[0m`,
    linkUrl: (t) => `\x1b[2;36m${t}\x1b[0m`,
    code: (t) => `\x1b[38;5;208m${t}\x1b[0m`,
    codeBlock: (t) => `\x1b[37m${t}\x1b[0m`,
    codeBlockBorder: (t) => `\x1b[2;36m${t}\x1b[0m`,
    quote: (t) => `\x1b[2;37m${t}\x1b[0m`,
    quoteBorder: (t) => `\x1b[36m${t}\x1b[0m`,
    hr: (t) => `\x1b[2m${t}\x1b[0m`,
    listBullet: (t) => `\x1b[36m${t}\x1b[0m`,
    bold: (t) => `\x1b[1m${t}\x1b[0m`,
    italic: (t) => `\x1b[3m${t}\x1b[0m`,
    strikethrough: (t) => `\x1b[9m${t}\x1b[0m`,
    underline: (t) => `\x1b[4m${t}\x1b[0m`,
};

// ── Editor theme ─────────────────────────────────────────────────────────────
const editorTheme = {
    borderColor: (s: string) => `\x1b[2m${s}\x1b[0m`,
    selectList: {
        selectedPrefix: (t: string) => `\x1b[38;5;208m${t}\x1b[0m`,
        selectedText: (t: string) => `\x1b[1;37m${t}\x1b[0m`,
        description: (t: string) => `\x1b[90m${t}\x1b[0m`,
        scrollInfo: (t: string) => `\x1b[90m${t}\x1b[0m`,
        noMatch: (t: string) => `\x1b[31m${t}\x1b[0m`,
    },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function errorBox(message: string): Box {
    const label = new Text(`\x1b[1;31m Error\x1b[0m\n\n\x1b[31m${message}\x1b[0m`, 1, 1);
    const box = new Box(1, 0, (t) => `\x1b[48;5;52m${t}\x1b[0m`);
    box.addChild(label);
    return box;
}

function userMessageBox(content: string): Box {
    const label = new Text(`\x1b[1;32m You\x1b[0m\n\n${content}`, 1, 1);
    const box = new Box(1, 0, (t) => `\x1b[48;5;236m${t}\x1b[0m`);
    box.addChild(label);
    return box;
}

function assistantMarkdown(content: string): Markdown {
    return new Markdown(content, 1, 1, markdownTheme);
}

interface CreateAppParams {
    agent: Agent;
}

function createApp({ agent }: CreateAppParams) {
    const terminal = new ProcessTerminal();
    const tui = new TUI(terminal);

    // ── Header ────────────────────────────────────────────────────────────────
    tui.addChild(
        new TruncatedText(
            `\x1b[1;38;5;208m◆ nano-interpreter\x1b[0m  \x1b[2mv1.0  ·  /exit to quit\x1b[0m`,
            1,
            0,
        ),
    );
    tui.addChild(new Spacer(1));

    // ── Editor ────────────────────────────────────────────────────────────────
    const editor = new Editor(tui, editorTheme);

    // ── State ─────────────────────────────────────────────────────────────────
    let loader: Loader | null = null;
    let streamingMarkdown: Markdown | null = null;
    let streamingContent = "";

    function setProcessing(on: boolean) {
        editor.disableSubmit = on;
    }

    // Keep editor pinned to the bottom by re-appending it after every addChild.
    function addChildAboveEditor(component: Parameters<typeof tui.addChild>[0]) {
        tui.removeChild(editor);
        tui.addChild(component);
        tui.addChild(editor);
        tui.setFocus(editor);
    }

    function showError(source: string, err: unknown) {
        logError(source, err);
        const msg = err instanceof Error ? err.message : String(err);
        addChildAboveEditor(errorBox(msg));
        addChildAboveEditor(new Spacer(1));
        setProcessing(false);
        if (loader) {
            loader.stop();
            tui.removeChild(loader);
            loader = null;
        }
    }

    // ── Input handler ─────────────────────────────────────────────────────────
    editor.onSubmit = (text) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        if (trimmed === "/exit" || trimmed === "exit") {
            agent.abort();
            tui.stop();
            process.exit(0);
        }

        setProcessing(true);
        agent.prompt(trimmed).catch((err: unknown) => showError("agent.prompt", err));
    };

    // ── Tool confirmation ─────────────────────────────────────────────────────
    agent.setBeforeToolCall(async (context) => {
        if (context.toolCall.name === "execute_code") {
            try {
                const ok = await runExecuteCodeConfirmation(
                    tui,
                    editor,
                    addChildAboveEditor,
                    (c) => tui.removeChild(c),
                    context.toolCall.arguments.language,
                    context.toolCall.arguments.code,
                );
                return ok ? undefined : { block: ok, reason: "User denied" };
            } catch (err) {
                showError("beforeToolCall", err);
                return { block: false, reason: "Confirmation dialog failed" };
            }
        }

        if (!ALLOWED_LANGUAGES.has(context.toolCall.arguments.language)) {
            return {
                block: true,
                reason: `Language "${context.toolCall.arguments.language}" is not allowed.`,
            };
        }
    });

    // ── Agent events ──────────────────────────────────────────────────────────
    agent.subscribe((event) => {
        logError("event", `type=${event.type}`);
        try {
            if (event.type === "message_start") {
                if (event.message.role === "user") {
                    const content =
                        typeof event.message.content === "string"
                            ? event.message.content
                            : event.message.content
                                  .filter((b: { type: string }) => b.type === "text")
                                  .map((b) => (b as { type: string; text: string }).text)
                                  .join("");

                    addChildAboveEditor(userMessageBox(content));
                    addChildAboveEditor(new Spacer(1));

                    // Thinking spinner
                    loader = new Loader(
                        tui,
                        (s) => `\x1b[38;5;208m${s}\x1b[0m`,
                        (s) => `\x1b[2m${s}\x1b[0m`,
                        "Thinking…",
                    );
                    addChildAboveEditor(loader);
                    loader.start();
                } else if (event.message.role === "assistant") {
                    if (loader) {
                        loader.stop();
                        tui.removeChild(loader);
                        loader = null;
                    }

                    streamingContent = "";
                    streamingMarkdown = assistantMarkdown("");
                    addChildAboveEditor(streamingMarkdown);
                }
            } else if (
                event.type === "message_update" &&
                event.assistantMessageEvent?.type === "text_delta"
            ) {
                streamingContent += event.assistantMessageEvent.delta;
                streamingMarkdown?.setText(streamingContent);
            } else if (event.type === "message_end") {
                if (streamingMarkdown) {
                    addChildAboveEditor(new Spacer(1));
                    streamingMarkdown = null;
                }
                streamingContent = "";
                setProcessing(false);
            } else if (event.type === "agent_end") {
                const errMsg = event.messages.find(
                    (m): m is Extract<typeof m, { errorMessage?: string }> =>
                        "errorMessage" in m && !!m.errorMessage,
                )?.errorMessage;
                if (errMsg) {
                    showError("agent_end", new Error(errMsg));
                }
            }
        } catch (err) {
            showError("agent.subscribe", err);
        }
    });

    tui.addChild(editor);
    tui.setFocus(editor);

    return tui;
}

export { createApp };
