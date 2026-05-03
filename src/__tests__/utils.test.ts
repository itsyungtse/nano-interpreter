import { describe, it, expect } from "vitest";
import { truncateCode } from "../utils";

describe("truncateCode", () => {
    it("returns code unchanged when 10 lines or fewer", () => {
        const code = "line1\nline2\nline3";
        expect(truncateCode(code)).toBe(code);
    });

    it("returns single-line code unchanged", () => {
        const code = "console.log('hello')";
        expect(truncateCode(code)).toBe(code);
    });

    it("returns exactly 10 lines unchanged", () => {
        const code = Array.from({ length: 10 }, (_, i) => `line${i + 1}`).join("\n");
        expect(truncateCode(code)).toBe(code);
    });

    it("truncates code with more than 10 lines", () => {
        const lines = Array.from({ length: 15 }, (_, i) => `line${i + 1}`);
        const code = lines.join("\n");
        const result = truncateCode(code);
        expect(result).toContain("line1");
        expect(result).toContain("line10");
        expect(result).not.toContain("line11");
        expect(result).toContain("… (5 more lines)");
    });

    it("shows correct remaining line count", () => {
        const lines = Array.from({ length: 13 }, (_, i) => `x${i}`).join("\n");
        const result = truncateCode(lines);
        expect(result).toContain("… (3 more lines)");
    });
});
