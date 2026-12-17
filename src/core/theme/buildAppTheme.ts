import type {ThemePresetId} from "@/core/theme/themeStore.ts";

export type ResolvedThemeMode = "light" | "dark";
export type StatusToneKey = "positive" | "info" | "warning" | "danger" | "neutral";

export interface StatusTone {
    dot: string; // 圆点核心 / 图标主色
    bg: string; // 外环微光 / 轻胶囊底色
    fg: string; // 落在 bg 上的文字色
    border: string; // 细描边
}

export interface BuildThemeInput {
    mode: ResolvedThemeMode;
    preset: ThemePresetId;
    primaryColor: string;
    bgOpacity: number; // 0 ~ 100
}

const PRESETS = {
    default: {
        light: {
            page: "#F5F7FA",
            cardRgb: [255, 255, 255] as const,
            pillRgb: [255, 255, 255] as const,
            borderSubtle: "rgba(15, 23, 42, 0.08)",
            textPrimary: "#111827",
            textSecondary: "#6B7280",
        },
        dark: {
            page: "#0F1115",
            cardRgb: [24, 27, 34] as const,
            pillRgb: [32, 36, 45] as const,
            borderSubtle: "rgba(255, 255, 255, 0.10)",
            textPrimary: "#F3F4F6",
            textSecondary: "#9CA3AF",
        },
    },
    paper: {
        light: {
            page: "#F7F3EB",
            cardRgb: [255, 252, 245] as const,
            pillRgb: [252, 248, 238] as const,
            borderSubtle: "rgba(120, 96, 64, 0.14)",
            textPrimary: "#2B2620",
            textSecondary: "#7A7063",
        },
        dark: {
            page: "#1A1815",
            cardRgb: [38, 34, 29] as const,
            pillRgb: [48, 43, 36] as const,
            borderSubtle: "rgba(245, 230, 200, 0.12)",
            textPrimary: "#F2ECE1",
            textSecondary: "#A89F91",
        },
    },
} as const;

const rgba = ([r, g, b]: readonly [number, number, number], a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;

function buildStatusTokens(isDark: boolean): Record<StatusToneKey, StatusTone> {
    if (isDark) {
        return {
            positive: {
                dot: "#34D399",
                bg: "rgba(52, 211, 153, 0.20)",
                fg: "#6EE7B7",
                border: "rgba(52, 211, 153, 0.35)",
            },
            info: {dot: "#60A5FA", bg: "rgba(96, 165, 250, 0.20)", fg: "#93C5FD", border: "rgba(96, 165, 250, 0.35)"},
            warning: {
                dot: "#FBBF24",
                bg: "rgba(251, 191, 36, 0.20)",
                fg: "#FDE68A",
                border: "rgba(251, 191, 36, 0.35)",
            },
            danger: {
                dot: "#F87171",
                bg: "rgba(248, 113, 113, 0.20)",
                fg: "#FCA5A5",
                border: "rgba(248, 113, 113, 0.35)",
            },
            neutral: {
                dot: "#6B7280",
                bg: "rgba(156, 163, 175, 0.16)",
                fg: "#9CA3AF",
                border: "rgba(156, 163, 175, 0.24)",
            },
        };
    }
    return {
        positive: {dot: "#10B981", bg: "rgba(16, 185, 129, 0.16)", fg: "#047857", border: "rgba(16, 185, 129, 0.32)"},
        info: {dot: "#3B82F6", bg: "rgba(59, 130, 246, 0.16)", fg: "#1D4ED8", border: "rgba(59, 130, 246, 0.32)"},
        warning: {dot: "#F59E0B", bg: "rgba(245, 158, 11, 0.18)", fg: "#B45309", border: "rgba(245, 158, 11, 0.34)"},
        danger: {dot: "#EF4444", bg: "rgba(239, 68, 68, 0.16)", fg: "#B91C1C", border: "rgba(239, 68, 68, 0.32)"},
        neutral: {dot: "#CBD5E1", bg: "rgba(148, 163, 184, 0.16)", fg: "#64748B", border: "rgba(148, 163, 184, 0.26)"},
    };
}

export function buildAppTheme(input: BuildThemeInput) {
    const {mode, preset, primaryColor, bgOpacity} = input;
    const isDark = mode === "dark";
    const base = PRESETS[preset][mode];
    const alpha = Math.max(0, Math.min(1, bgOpacity / 100));

    return {
        mode,
        isDark,
        preset,
        tokens: {
            brand: {
                primary: primaryColor,
                onPrimary: "#FFFFFF",
            },
            surface: {
                page: base.page,
                card: rgba(base.cardRgb, alpha),
                pill: rgba(base.pillRgb, Math.min(1, alpha + 0.08)),
            },
            text: {
                primary: base.textPrimary,
                secondary: base.textSecondary,
            },
            border: {
                subtle: base.borderSubtle,
            },
            status: buildStatusTokens(isDark),
            radius: {
                sm: 8,
                md: 12,
                lg: 16,
                pill: 999,
            },
        },
    };
}

export type AppTheme = ReturnType<typeof buildAppTheme>;
