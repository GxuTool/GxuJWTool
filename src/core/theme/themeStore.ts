import {create} from "zustand";
import {mmkv} from "@/store/mmkv.ts";

/**
 * 计划推出全新的paper主题，高度定制化，与旧的default区别
 */
export type ThemePresetId = "default" | "paper";

/**
 * 跟随系统、浅色和深色主题
 */
export type ThemeModePreference = "system" | "light" | "dark";

export interface ThemeConfig {
    mode: ThemeModePreference;
    preset: ThemePresetId;
    primaryColor: string;
    bgOpacity: number; // 0 ~ 100
}

interface ThemeStore extends ThemeConfig {
    setMode: (mode: ThemeModePreference) => void;
    setPreset: (preset: ThemePresetId) => void;
    setPrimaryColor: (primaryColor: string) => void;
    setBgOpacity: (bgOpacity: number) => void;
}

const THEME_STORAGE_KEY = "app:theme:config";

const DEFAULT_CONFIG: ThemeConfig = {
    mode: "system",
    preset: "default",
    primaryColor: "#48A6EF",
    bgOpacity: 100,
};

function loadInitialConfig(): ThemeConfig {
    const saved = mmkv.getObject<Partial<ThemeConfig>>(THEME_STORAGE_KEY);
    return {
        mode: saved?.mode ?? DEFAULT_CONFIG.mode,
        preset: saved?.preset ?? DEFAULT_CONFIG.preset,
        primaryColor: saved?.primaryColor ?? DEFAULT_CONFIG.primaryColor,
        bgOpacity: typeof saved?.bgOpacity === "number" ? saved.bgOpacity : DEFAULT_CONFIG.bgOpacity,
    };
}

function persist(next: ThemeConfig) {
    mmkv.set(THEME_STORAGE_KEY, next);
}

/**
 * 管理和记录用户对主题的偏好。
 */
export const useThemeStore = create<ThemeStore>((set, get) => {
    const update = (patch: Partial<ThemeConfig>) => {
        const cur = get();
        const next: ThemeConfig = {
            mode: patch.mode ?? cur.mode,
            preset: patch.preset ?? cur.preset,
            primaryColor: patch.primaryColor ?? cur.primaryColor,
            bgOpacity: patch.bgOpacity ?? cur.bgOpacity,
        };
        persist(next);
        set(next);
    };

    return {
        ...loadInitialConfig(),
        setMode: mode => update({mode}),
        setPreset: preset => update({preset}),
        setPrimaryColor: primaryColor => update({primaryColor}),
        setBgOpacity: bgOpacity => update({bgOpacity: Math.max(0, Math.min(100, bgOpacity))}),
    };
});
