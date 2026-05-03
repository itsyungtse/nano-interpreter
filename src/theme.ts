import { Text } from "@mariozechner/pi-tui";
import type { Component, MarkdownTheme } from "@mariozechner/pi-tui";

// ── Shared color function type (aligns with MarkdownTheme field signature) ────
export type ColorFn = (text: string) => string;

// ── ANSI primitives ───────────────────────────────────────────────────────────
const ansi =
    (code: string): ColorFn =>
    (t) =>
        `\x1b[${code}m${t}\x1b[0m`;

// ── Semantic color tokens ─────────────────────────────────────────────────────
// No explicit Record type — let TypeScript infer the exact keys so styledText
// can accept keyof typeof colors as a strongly-typed style name.
export const colors = {
    accent: ansi("38;5;208"), // orange — primary brand color
    accentBold: ansi("1;38;5;208"),
    dim: ansi("2"),
    bold: ansi("1"),
    italic: ansi("3"),
    strikethrough: ansi("9"),
    underline: ansi("4"),
    cyan: ansi("36"),
    cyanDim: ansi("2;36"),
    white: ansi("37"),
    whiteDim: ansi("2;37"),
    whiteBold: ansi("1;37"),
    yellow: ansi("1;33"),
    muted: ansi("90"),
    red: ansi("31"),
    redBold: ansi("1;31"),
    green: ansi("1;32"),
    bgError: ansi("48;5;52"), // dark red background
    bgUser: ansi("48;5;236"), // dark gray background
};

export type ColorName = keyof typeof colors;

// ── Markdown theme ────────────────────────────────────────────────────────────
export const markdownTheme: MarkdownTheme = {
    heading: colors.yellow,
    link: colors.cyan,
    linkUrl: colors.cyanDim,
    code: colors.accent,
    codeBlock: colors.white,
    codeBlockBorder: colors.cyanDim,
    quote: colors.whiteDim,
    quoteBorder: colors.cyan,
    hr: colors.dim,
    listBullet: colors.cyan,
    bold: colors.bold,
    italic: colors.italic,
    strikethrough: colors.strikethrough,
    underline: colors.underline,
};

// ── Text factory ──────────────────────────────────────────────────────────────
export function styledText(content: string, style?: ColorName, padX = 0, padY = 0): Component {
    const text = style ? colors[style](content) : content;
    return new Text(text, padX, padY);
}

// ── Editor theme ──────────────────────────────────────────────────────────────
export const editorTheme = {
    borderColor: colors.dim,
    selectList: {
        selectedPrefix: colors.accent,
        selectedText: colors.whiteBold,
        description: colors.muted,
        scrollInfo: colors.muted,
        noMatch: colors.red,
    },
};
