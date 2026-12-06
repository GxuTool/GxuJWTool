import {Color} from "@/shared/color";
import type {TodoSurface} from "./useTodoSurface";

export const TODO_TONES = [
    {id: "deep", label: "幽", lightness: 0.29},
    {id: "rich", label: "醇", lightness: 0.42},
    {id: "soft", label: "润", lightness: 0.63},
    {id: "light", label: "素", lightness: 0.79},
    {id: "pale", label: "烟", lightness: 0.91},
] as const;

export type TodoTone = (typeof TODO_TONES)[number]["id"];
export const DEFAULT_TODO_TONE: TodoTone = "deep";
const WHITE = "#FFFFFF";
const BLACK = "#000000";

function relativeLuminance(color: string): number {
    const [red, green, blue] = Color(color).rgbaArray.map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function todoColorContrast(a: string, b: string): number {
    const first = relativeLuminance(a);
    const second = relativeLuminance(b);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function contrastingInk(background: string): string {
    return todoColorContrast(BLACK, background) >= todoColorContrast(WHITE, background) ? BLACK : WHITE;
}

function mix(a: string, b: string, amount: number): string {
    return Color.mix(a, b, amount).hexString();
}

/** 保留主题色的色相与饱和度，只移动 HSL 明度来生成各档背景。 */
export function todoToneSwatches(primary: string) {
    const [red, green, blue] = Color(primary).rgbaArray;
    // Color 的 HSL 计算使用 0–1 通道，但解析颜色后提供的是 0–255。
    const [hue, saturation] = Color(red / 255, green / 255, blue / 255).hslaArray;

    return TODO_TONES.map(({id, label, lightness}) => {
        const chroma = saturation * Math.min(lightness, 1 - lightness);
        function channel(offset: number) {
            const phase = (offset + hue * 12) % 12;
            const wave = Math.max(-1, Math.min(phase - 3, 9 - phase, 1));
            return 255 * (lightness - chroma * wave);
        }
        const color = Color(channel(0), channel(8), channel(4)).hexString();
        return {id, label, color, ink: contrastingInk(color)};
    });
}

export type TodoToneSwatch = ReturnType<typeof todoToneSwatches>[number];
export type TodoDetailSurface = TodoSurface & {
    pageBg: string;
    headerBg: string;
    buttonInk: string;
    selectedAction: NonNullable<TodoSurface["selectedAction"]>;
};

/** 以实际背景对比度决定正文、图标和按钮配色，美术色对比不足时采用可读前景色。 */
export function todoDetailSurface(primary: string, swatch: TodoToneSwatch): TodoDetailSurface {
    const {color: pageBg, ink: textPrimary} = swatch;
    const isLight = textPrimary === BLACK;
    const backdrop = isLight ? WHITE : BLACK;
    const headerBg = mix(pageBg, backdrop, 0.14);
    const cardBg = mix(pageBg, backdrop, 0.06);
    const sheetBg = mix(pageBg, backdrop, 0.2);
    const fieldBg = mix(pageBg, backdrop, 0.1);
    function readableTint(tint: string, amount: number) {
        const candidate = mix(textPrimary, tint, amount);
        return todoColorContrast(candidate, pageBg) >= 4.5 ? candidate : textPrimary;
    }

    const buttonTint = mix(primary, textPrimary, 0.7);
    const barBg = todoColorContrast(buttonTint, pageBg) >= 3 ? buttonTint : textPrimary;
    const selectedBg = mix(sheetBg, textPrimary, 0.16);
    const errorTint = readableTint(isLight ? "#A51336" : "#FF8EA2", 0.7);
    return {
        isLight,
        primary,
        pageBg,
        headerBg,
        cardBg,
        sheetBg,
        fieldBg,
        barBg,
        textPrimary,
        buttonInk: contrastingInk(barBg),
        action: readableTint(primary, 0.25),
        textSecondary: readableTint(pageBg, 0.22),
        completed: readableTint(pageBg, 0.25),
        divider: mix(cardBg, textPrimary, 0.19),
        overdue: errorTint,
        danger: errorTint,
        selectedAction: {background: selectedBg, foreground: contrastingInk(selectedBg)},
        accents: {my_day: "#E4A924", important: "#D73970", tasks: primary},
        badge(accent) {
            return {foreground: readableTint(accent, 0.56), background: Color(accent).setAlpha(0.16).rgbaString};
        },
    };
}
