import { defineConfig } from "vite-plus";

export default defineConfig({
    test: {
        environment: "node",
    },
    staged: {
        "*": "vp check --fix",
    },
    lint: { options: { typeAware: true, typeCheck: true } },
    fmt: {
        indentStyle: "tab",
        tabWidth: 4,
        ignorePatterns: [],
    },
});
