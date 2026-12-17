import React from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {UnCard} from "@/components/un-ui";
import type {SeatChoice} from "../../api/types.ts";
import {WORKSPACE_FILTER_LABELS} from "../../utils/libraryHelpers.ts";
import {SeatOptionChip} from "./SeatOptionChip.tsx";

interface SeatFilterCardProps {
    filterKeys: string[];
    filtersConfig: Record<string, SeatChoice[]>;
    values: Record<string, string>;
    onSelectFilter: (key: string, value: string) => void;
    children?: React.ReactNode;
}

export function SeatFilterCard({
    filterKeys,
    filtersConfig,
    values,
    onSelectFilter,
    children,
}: SeatFilterCardProps) {
    const {theme} = useTheme();

    return (
        <UnCard style={styles.card}>
            {filterKeys.map(key => {
                const options = filtersConfig[key] ?? [];
                const current = values[key] ?? "";
                return (
                    <View key={key} style={styles.filterBlock}>
                        <Text style={[styles.filterLabel, {color: theme.colors.grey2}]}>
                            {WORKSPACE_FILTER_LABELS[key] ?? key}
                        </Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.optionRow}>
                            {options.map(opt => (
                                <SeatOptionChip
                                    key={`${key}-${opt.value}`}
                                    label={opt.label}
                                    active={current === opt.value}
                                    onPress={() => onSelectFilter(key, opt.value)}
                                />
                            ))}
                        </ScrollView>
                    </View>
                );
            })}
            {children}
        </UnCard>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    filterBlock: {
        gap: 6,
    },
    filterLabel: {
        fontSize: 12,
        fontWeight: "600",
    },
    optionRow: {
        gap: 6,
    },
});
