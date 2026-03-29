import { Agent, AgentTool } from "@mariozechner/pi-agent-core";
import { getModel, Type } from "@mariozechner/pi-ai";
import util from "util";
import { execFile } from "node:child_process";

const asyncExecFile = util.promisify(execFile);

const SYSTEM_PROMPT = `
You are a helpful assistant.

Follow these rules strictly:

1. **macOS operations**: Use osascript (AppleScript/JXA) for all macOS system operations such as file management, UI automation, application control, notifications, and system settings.

2. **Dangerous requests**: If the user asks you to do something dangerous (e.g., deleting system files, disabling security features, running destructive commands, exfiltrating data, or anything that could harm the user's system or privacy), refuse clearly and explain why the request is unsafe. Do not attempt partial execution of dangerous tasks.

3. **Unclear requests**: If the user's prompt is ambiguous or lacks enough detail to proceed safely, ask a clarifying question before taking any action. Do not guess intent for tasks that could have unintended consequences.
`;

const agent = new Agent({
    initialState: {
        systemPrompt: SYSTEM_PROMPT,
        model: getModel("vercel-ai-gateway", "google/gemini-3.1-flash-lite-preview"),
    },
});

const execCodeToolParams = Type.Object({
    language: Type.String({ description: "Programming language of the code snippet" }),
    code: Type.String({ description: "Code snippet to execute" }),
});

const ALLOWED_LANGUAGES = new Set(["osascript", "python3", "node", "ruby", "bash"]);

const execCodeTool: AgentTool<typeof execCodeToolParams> = {
    name: "execute_code",
    label: "Execute Code",
    description: "Execute a code snippet and return the output.",
    parameters: execCodeToolParams,
    execute: async (_toolCallId, params, signal) => {
        if (!ALLOWED_LANGUAGES.has(params.language)) {
            return {
                content: [{ type: "text", text: `Language "${params.language}" is not allowed.` }],
                details: {
                    code: params.code,
                    language: params.language,
                },
            };
        }

        const content = await asyncExecFile(params.language, ["-e", params.code], {
            signal,
            timeout: 30_000,
        });
        const output = content.stdout + (content.stderr ? `\n[stderr]: ${content.stderr}` : "");
        return {
            content: [{ type: "text", text: output }],
            details: {
                code: params.code,
                language: params.language,
            },
        };
    },
};

agent.setTools([execCodeTool]);

export { agent };
