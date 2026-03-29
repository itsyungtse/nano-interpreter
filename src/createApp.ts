import { Agent } from "@mariozechner/pi-agent-core";
import { TUI, Text, Editor, ProcessTerminal } from "@mariozechner/pi-tui";
import { runExecuteCodeConfirmation } from "./utils";

const editorTheme = {
    borderColor: (str: string) => `\x1b[36m${str}\x1b[0m`, // cyan
    selectList: {
        selectedPrefix: (text: string) => `\x1b[32m${text}\x1b[0m`, // green
        selectedText: (text: string) => `\x1b[1m${text}\x1b[0m`, // bold
        description: (text: string) => `\x1b[90m${text}\x1b[0m`, // grey
        scrollInfo: (text: string) => `\x1b[90m${text}\x1b[0m`, // grey
        noMatch: (text: string) => `\x1b[31m${text}\x1b[0m`, // red
    },
};

interface CreateAppParams {
    agent: Agent;
}

function createApp({ agent }: CreateAppParams) {
    const terminal = new ProcessTerminal();
    const tui = new TUI(terminal);

    // Add components
    tui.addChild(new Text("Welcome to nano-interpreter!"));

    const editor = new Editor(tui, editorTheme);
    editor.onSubmit = (text) => {
        if (text === "exit") {
            agent.abort();
            tui.stop();
            return;
        }
        agent.prompt(text);
    };

    agent.setBeforeToolCall(async (context) => {
        if (context.toolCall.name === "execute_code") {
            const ok = await runExecuteCodeConfirmation(
                tui,
                context.toolCall.arguments.language,
                context.toolCall.arguments.code,
            );
            return ok ? undefined : { block: ok, reason: "User denied" };
        }
    });

    let streamingText: Text | null = null;
    let streamingContent = "";

    agent.subscribe((event) => {
        if (event.type === "message_start") {
            if (event.message.role === "user") {
                const content =
                    typeof event.message.content === "string"
                        ? event.message.content
                        : event.message.content
                              .filter((b) => b.type === "text")
                              .map((b) => (b as { type: "text"; text: string }).text)
                              .join("");
                tui.addChild(new Text(`> ${content}`, 1, 1, (text) => `\x1b[32m${text}\x1b[0m`));
            } else if (event.message.role === "assistant") {
                streamingContent = "";
                streamingText = new Text("* ");
                tui.addChild(streamingText);
            }
        } else if (
            event.type === "message_update" &&
            event.assistantMessageEvent.type === "text_delta"
        ) {
            streamingContent += event.assistantMessageEvent.delta;
            streamingText?.setText(`Assistant: ${streamingContent}`);
        } else if (event.type === "message_end") {
            streamingText = null;
        }
    });

    tui.addChild(editor);
    tui.setFocus(editor);

    return tui;
}

export { createApp };
