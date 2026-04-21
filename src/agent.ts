import { Agent, AgentTool } from "@mariozechner/pi-agent-core";
import { Type } from "@mariozechner/pi-ai";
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

const ollamaModel = {
    id: "qwen2.5:7b",
    name: "Qwen 2.5 7B (Ollama)",
    api: "openai-completions" as const,
    provider: "ollama",
    baseUrl: "http://localhost:11434/v1",
    reasoning: false,
    input: ["text"] as ["text"],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 128000,
    maxTokens: 32000,
    apiKey: "dummy",
    compat: { supportsDeveloperRole: false, supportsReasoningEffort: false },
};

const agent = new Agent({
    initialState: {
        systemPrompt: SYSTEM_PROMPT,
        model: ollamaModel,
        thinkingLevel: "low",
    },
    getApiKey: (provider) => (provider === "ollama" ? ollamaModel.apiKey : undefined),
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
