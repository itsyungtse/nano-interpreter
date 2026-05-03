import { agent } from "./agent";
import { createApp } from "./createApp";
import { appendFileSync } from "node:fs";
import { join } from "node:path";

const LOG_FILE = join(process.cwd(), "error.log");

function writeLog(label: string, err: unknown) {
    const msg = err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err);
    try {
        appendFileSync(LOG_FILE, `[${new Date().toISOString()}] [${label}] ${msg}\n`);
    } catch {}
}

process.on("uncaughtException", (err) => {
    writeLog("uncaughtException", err);
});

process.on("unhandledRejection", (reason) => {
    writeLog("unhandledRejection", reason);
});

const app = createApp({ agent });

app.start();
