import React from "react";
import {StyleSheet} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {UnPressable} from "@/components/un-ui";
import {LIBRARY_COLORS} from "../../utils/libraryHelpers.ts";

interface SeatOptionChipProps {
    label: string;
    active: boolean;
    size?: "sm" | "md";
    compact?: boolean;
    disabled?: boolean;
    onPress: () => void;
}

export function SeatOptionChip({
    label,
    active,
    size = "sm",
    compact = false,
    disabled = false,
    onPress,
}: SeatOptionChipProps) {
    const {theme} = useTheme();
    const isMd = size === "md";

    return (
        <UnPressable
            disabled={disabled}
            style={[
                isMd ? styles.chipMd : styles.chipSm,
                compact && styles.chipCompact,
                {
                    backgroundColor: active ? LIBRARY_COLORS.accentSoft : LIBRARY_COLORS.inputBackground,
                    opacity: disabled ? 0.45 : 1,
                },
            ]}
            onPress={onPress}>
            <Text
                style={{
                    fontSize: compact ? 12 : isMd ? 13 : 12,
                    fontWeight: "600",
                    color: active ? LIBRARY_COLORS.accentText : theme.colors.black,
                }}>
                {label}
            </Text>
        </UnPressable>
    );
}

const styles = StyleSheet.create({
    chipSm: {
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: 999,
    },
    chipMd: {
        paddingHorizontal: 13,
        paddingVertical: 7,
        borderRadius: 999,
    },
    chipCompact: {
        minHeight: 26,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
});
