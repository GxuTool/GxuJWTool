import {useTheme} from "@rneui/themed";
import {useMemo} from "react";
import {useUserConfig} from "@/hooks/useUserConfig";
import {Color} from "@/shared/color";

export const TODO_SPACE = {xs: 4, sm: 8, md: 12, lg: 16, xl: 20} as const;
export const TODO_RADIUS = {sm: 8, md: 12, lg: 16, pill: 999} as const;
export const TODO_TEXT = {title: 16, body: 15, meta: 13, caption: 12} as const;
export const TODO_SIZE = {
    row: 52,
    badge: 32,
    choice: 48,
    swatch: 24,
    icon: 20,
    smallIcon: 16,
} as const;
export const TODO_SHEET = {
    padding: TODO_SPACE.lg,
    borderTopLeftRadius: TODO_RADIUS.lg,
    borderTopRightRadius: TODO_RADIUS.lg,
} as const;

/** 统一计算卡片、底栏与表单的表面及文字色，兼顾壁纸、自定义主题色和深浅模式。 */
export function useTodoSurface() {
    const {theme} = useTheme();
    const {store} = useUserConfig();
    const bgOpacity = store(state => state.theme.bgOpacity);

    return useMemo(() => {
        const {colors, mode} = theme;
        const isLight = mode === "light";
        const opacity = Math.min(130, Math.max(0, bgOpacity)) / 130;
        const base = isLight ? colors.background : Color.mix(colors.background, colors.grey5, 0.38);
        const card = Color.mix(base, colors.primary, 0.06);
        const bar = Color.mix(base, colors.primary, 0.1);
        // Color.mix 的比例属于第二个参数。以正文色为底，按比例混入主题色。
        const action = Color.mix(colors.black, colors.primary, 0.2).rgbaString;
        const divider = Color(colors.black).setAlpha(isLight ? 0.18 : 0.28).rgbaString;

        const textSecondary = isLight ? colors.grey1 : colors.grey0;
        return {
            isLight,
            primary: colors.primary,
            action,
            cardBg: card.setAlpha(0.8 + 0.16 * opacity).rgbaString,
            barBg: bar.setAlpha(0.88 + 0.1 * opacity).rgbaString,
            sheetBg: bar.setAlpha(1).rgbaString,
            fieldBg: Color.mix(base, colors.black, 0.05).rgbaString,
            divider,
            textPrimary: colors.black,
            textSecondary,
            completed: textSecondary,
            overdue: isLight ? "#861F2A" : "#FFC4C8",
            danger: isLight ? "#861F2A" : "#FFC4C8",
            accents: {
                my_day: isLight ? "#A65D11" : "#FBBF24",
                important: isLight ? "#B93860" : "#FB7185",
                tasks: colors.primary,
            },
            badge(accent: string) {
                return {
                    foreground: Color.mix(colors.black, accent, 0.32).rgbaString,
                    background: Color(accent).setAlpha(isLight ? 0.14 : 0.22).rgbaString,
                };
            },
        };
    }, [theme, bgOpacity]);
}

export type TodoSurface = ReturnType<typeof useTodoSurface> & {
    selectedAction?: {background: string; foreground: string};
};
