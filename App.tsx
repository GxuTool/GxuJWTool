import React, {useEffect, useMemo} from "react";
import {ThemeProvider} from "@rneui/themed";
import {theme} from "@/shared/theme.ts";
import {Root} from "./src/screens/Root.tsx";
import {useColorScheme} from "react-native";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {bootstrapApp} from "@/core/bootstrap";
import {AppThemeProvider} from "@/core/theme/ThemeContext.tsx";

function App(): React.JSX.Element {
    const colorScheme = useColorScheme();
    const currentTheme = useMemo(
        () => ({
            ...theme,
            mode: colorScheme ?? "light",
        }),
        [colorScheme],
    );

    // 应用初始化
    useEffect(() => {
        bootstrapApp();
    }, []);

    return (
        <ThemeProvider theme={currentTheme}>
            <AppThemeProvider>
                <SafeAreaProvider>
                    <Root />
                </SafeAreaProvider>
            </AppThemeProvider>
        </ThemeProvider>
    );
}

export default App;
