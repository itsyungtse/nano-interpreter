import { Agent } from "@mariozechner/pi-agent-core";
import {
    TUI,
    TruncatedText,
    Editor,
    Markdown,
    Loader,
    Box,
    Spacer,
    ProcessTerminal,
} from "@mariozechner/pi-tui";
import { runExecuteCodeConfirmation } from "./utils";
import { colors, markdownTheme, editorTheme, styledText } from "./theme";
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

// ── Helpers ───────────────────────────────────────────────────────────────────
function errorBox(message: string): Box {
    const box = new Box(1, 0, colors.bgError);
    box.addChild(styledText(" Error", "redBold"));
    box.addChild(styledText(message, "red"));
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
            `${colors.accentBold("◆ nano-interpreter")}  ${colors.dim("v1.0  ·  /exit to quit")}`,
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
            const language = context.toolCall.arguments.language;

            if (!ALLOWED_LANGUAGES.has(language)) {
                return {
                    block: true,
                    reason: `Language "${language}" is not allowed.`,
                };
            }

            try {
                const ok = await runExecuteCodeConfirmation(
                    tui,
                    editor,
                    addChildAboveEditor,
                    (c) => tui.removeChild(c),
                    language,
                    context.toolCall.arguments.code,
                );
                return ok ? undefined : { block: ok, reason: "User denied" };
            } catch (err) {
                showError("beforeToolCall", err);
                return { block: false, reason: "Confirmation dialog failed" };
            }
        }
    });

    // ── Agent events ──────────────────────────────────────────────────────────
    agent.subscribe((event) => {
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

                    addChildAboveEditor(styledText(content, "green"));
                    addChildAboveEditor(new Spacer(1));

                    // Thinking spinner
                    loader = new Loader(tui, colors.accent, colors.dim, "Thinking…");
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
