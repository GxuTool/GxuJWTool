import React from "react";
import {StyleSheet} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";

interface SeatOptionChipProps {
    label: string;
    active: boolean;
    size?: "sm" | "md";
    onPress: () => void;
}

export function SeatOptionChip({label, active, size = "sm", onPress}: SeatOptionChipProps) {
    const {theme} = useTheme();
    const isMd = size === "md";

    return (
        <UnPressable
            style={[
                isMd ? styles.chipMd : styles.chipSm,
                {
                    backgroundColor: active
                        ? theme.colors.primary
                        : Color(theme.colors.grey4).setAlpha(isMd ? 0.55 : 0.5).rgbaString,
                },
            ]}
            onPress={onPress}>
            <Text
                style={{
                    fontSize: isMd ? 13 : 12,
                    fontWeight: "600",
                    color: active ? "#fff" : theme.colors.black,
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
});
