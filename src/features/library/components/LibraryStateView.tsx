import React from "react";
import {ActivityIndicator, StyleSheet, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {Icon} from "@/components/un-ui/Icon.tsx";
import type {MaterialDesignIconsIconName} from "@react-native-vector-icons/material-design-icons";

interface LibraryStateViewProps {
    mode: "loading" | "error" | "empty";
    title: string;
    subtitle?: string;
    icon?: MaterialDesignIconsIconName;
    onRetry?: () => void;
}

export function LibraryStateView({mode, title, subtitle, icon, onRetry}: LibraryStateViewProps) {
    const {theme} = useTheme();

    return (
        <View style={styles.container}>
            {mode === "loading" ? (
                <ActivityIndicator size="large" color={theme.colors.primary} />
            ) : (
                <Icon
                    name={icon ?? (mode === "error" ? "alert-circle-outline" : "book-open-variant-outline")}
                    size={40}
                    color={mode === "error" ? theme.colors.error : theme.colors.grey3}
                />
            )}
            <Text style={[styles.title, {color: theme.colors.black}]}>{title}</Text>
            {subtitle ? (
                <Text style={[styles.subtitle, {color: theme.colors.grey2}]}>{subtitle}</Text>
            ) : null}
            {mode === "error" && onRetry ? (
                <Button title="重试" type="outline" size="sm" radius="lg" onPress={onRetry} containerStyle={styles.btn} />
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 48,
        paddingHorizontal: 24,
        gap: 10,
    },
    title: {
        fontSize: 15,
        fontWeight: "600",
        textAlign: "center",
    },
    subtitle: {
        fontSize: 13,
        textAlign: "center",
        lineHeight: 18,
    },
    btn: {
        marginTop: 4,
        minWidth: 96,
    },
});
