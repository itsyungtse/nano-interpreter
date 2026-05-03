import { describe, it, expect } from "vitest";
import { colors, styledText, markdownTheme } from "../theme";

describe("colors", () => {
    it("wraps text in ANSI escape codes", () => {
        const result = colors.bold("hello");
        expect(result).toContain("hello");
        expect(result).toContain("\x1b[");
        expect(result).toContain("\x1b[0m");
    });

    it("each color key produces a unique escape code prefix", () => {
        const dimResult = colors.dim("x");
        const boldResult = colors.bold("x");
        expect(dimResult).not.toBe(boldResult);
    });

    it("accent color uses orange ANSI code 38;5;208", () => {
        const result = colors.accent("text");
        expect(result).toContain("38;5;208");
    });

    it("red color uses ANSI code 31", () => {
        const result = colors.red("error");
        expect(result).toContain("31m");
    });
});

describe("styledText", () => {
    it("returns an object (Component)", () => {
        const component = styledText("hello", "bold");
        expect(component).toBeDefined();
        expect(typeof component).toBe("object");
    });

    it("works without a style argument", () => {
        const component = styledText("plain text");
        expect(component).toBeDefined();
    });
});

describe("markdownTheme", () => {
    it("has all required fields", () => {
        expect(markdownTheme.heading).toBeDefined();
        expect(markdownTheme.code).toBeDefined();
        expect(markdownTheme.bold).toBeDefined();
    });

    it("heading function wraps text in ANSI codes", () => {
        const result = markdownTheme.heading("# Title");
        expect(result).toContain("# Title");
        expect(result).toContain("\x1b[");
    });
});
