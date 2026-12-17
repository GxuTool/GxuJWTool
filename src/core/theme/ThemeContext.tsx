import React, {createContext, useContext, useMemo} from "react";
import {useColorScheme} from "react-native";
import {useThemeStore} from "@/core/theme/themeStore.ts";
import {AppTheme, buildAppTheme, ResolvedThemeMode} from "@/core/theme/buildAppTheme.ts";

const defaultTheme = buildAppTheme({
    mode: "light",
    preset: "default",
    primaryColor: "#48A6EF",
    bgOpacity: 100,
});

const AppThemeContext = createContext<AppTheme>(defaultTheme);

export function AppThemeProvider({children}: {children: React.ReactNode}) {
    const systemScheme = useColorScheme();
    const modePref = useThemeStore(s => s.mode);
    const preset = useThemeStore(s => s.preset);
    const primaryColor = useThemeStore(s => s.primaryColor);
    const bgOpacity = useThemeStore(s => s.bgOpacity);

    const resolvedMode: ResolvedThemeMode =
        modePref === "system" ? (systemScheme === "dark" ? "dark" : "light") : modePref;

    const value = useMemo(
        () => buildAppTheme({mode: resolvedMode, preset, primaryColor, bgOpacity}),
        [resolvedMode, preset, primaryColor, bgOpacity],
    );

    return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
    return useContext(AppThemeContext);
}
