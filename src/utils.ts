import { Container, SelectList, SelectListTheme, Text, TUI } from "@mariozechner/pi-tui";

const selectListTheme: SelectListTheme = {
    selectedPrefix: (text) => `\x1b[36m${text}\x1b[0m`, // cyan
    selectedText: (text) => `\x1b[1;37m${text}\x1b[0m`, // bold white
    description: (text) => `\x1b[2m${text}\x1b[0m`, // dim
    scrollInfo: (text) => `\x1b[2m${text}\x1b[0m`, // dim
    noMatch: (text) => `\x1b[31m${text}\x1b[0m`, // red
};

function runExecuteCodeConfirmation(tui: TUI, language: string, code: string) {
    return new Promise<boolean>((resolve) => {
        const title = new Text(`Make sure to run with ${language}:`);
        const codeContent = new Text(code);
        const selectList = new SelectList(
            [
                { label: "Yes", value: "yes" },
                { label: "No", value: "no" },
            ],
            5,
            selectListTheme,
        );

        const container = new Container();
        container.addChild(title);
        container.addChild(codeContent);
        container.addChild(selectList);

        const overlayHandle = tui.showOverlay(container, { anchor: "center" });

        selectList.onSelect = (item) => {
            overlayHandle.hide();
            resolve(item.value === "yes");
        };
    });
}

export { runExecuteCodeConfirmation };
