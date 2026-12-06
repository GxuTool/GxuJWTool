import {todoColorContrast, todoDetailSurface, todoToneSwatches} from "../todoDetailPalette";

describe("待办详情配色", () => {
    it("保留主题色系并随档位切换加号配色", () => {
        const blue = todoToneSwatches("#48A6EF");
        const pink = todoToneSwatches("#E875A4");
        expect(blue.map(option => option.id)).toEqual(pink.map(option => option.id));
        expect(blue[0].color).not.toBe(pink[0].color);
        expect(blue[0].color).toBe("#0c5288");

        const deep = todoDetailSurface("#48A6EF", blue[0]);
        const pale = todoDetailSurface("#48A6EF", blue[4]);
        expect(deep.isLight).toBe(false);
        expect(pale.isLight).toBe(true);
        expect(deep.buttonInk).toBe("#000000");
        expect(pale.buttonInk).toBe("#FFFFFF");
    });

    it.each(["#48A6EF", "#FFDD00", "#071420", "#FAF8FF", "#000000", "#FFFFFF", "#CC226F", "#12C46E"])(
        "%s 每一档都保留文本与按钮对比度",
        primary => {
            const swatches = todoToneSwatches(primary);
            const brightness = swatches.map(swatch => todoColorContrast(swatch.color, "#000000"));
            expect(brightness).toEqual([...brightness].sort((a, b) => a - b));
            expect(new Set(brightness).size).toBe(swatches.length);

            for (const swatch of swatches) {
                const surface = todoDetailSurface(primary, swatch);
                const backgrounds = [
                    surface.pageBg,
                    surface.headerBg,
                    surface.cardBg,
                    surface.sheetBg,
                    surface.fieldBg,
                ];
                for (const background of backgrounds) {
                    expect(todoColorContrast(surface.textPrimary, background)).toBeGreaterThanOrEqual(4.5);
                    expect(todoColorContrast(surface.action, background)).toBeGreaterThanOrEqual(4.5);
                }
                expect(todoColorContrast(surface.buttonInk, surface.barBg)).toBeGreaterThanOrEqual(4.5);
                expect(todoColorContrast(surface.barBg, surface.pageBg)).toBeGreaterThanOrEqual(3);
                const {foreground, background} = surface.selectedAction;
                expect(todoColorContrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
            }
        },
    );
});
