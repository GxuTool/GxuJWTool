import React from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import type {SeatItem} from "../api/types.ts";
import {countLayoutSummary} from "../utils/libraryHelpers.ts";

interface SeatLayoutBoardProps {
    roomName: string;
    layout: (SeatItem | null)[][];
    onSelectSeat: (seat: SeatItem) => void;
}

export function SeatLayoutBoard({roomName, layout, onSelectSeat}: SeatLayoutBoardProps) {
    const {theme} = useTheme();
    const summary = countLayoutSummary(layout);

    return (
        <View style={styles.wrapper}>
            <View style={styles.header}>
                <Text style={[styles.roomTitle, {color: theme.colors.black}]}>{roomName}</Text>
                <Text style={[styles.summaryText, {color: theme.colors.grey2}]}>
                    空闲 {summary.free} / 可选 {summary.selectable} / 共 {summary.total}
                </Text>
            </View>

            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View
                        style={[
                            styles.dot,
                            {backgroundColor: Color(theme.colors.primary).setAlpha(0.2).rgbaString, borderColor: theme.colors.primary},
                        ]}
                    />
                    <Text style={[styles.legendLabel, {color: theme.colors.grey2}]}>空闲可选</Text>
                </View>
                <View style={styles.legendItem}>
                    <View
                        style={[
                            styles.dot,
                            {backgroundColor: Color(theme.colors.warning).setAlpha(0.18).rgbaString, borderColor: theme.colors.warning},
                        ]}
                    />
                    <Text style={[styles.legendLabel, {color: theme.colors.grey2}]}>已占/时段可选</Text>
                </View>
                <View style={styles.legendItem}>
                    <View
                        style={[
                            styles.dot,
                            {backgroundColor: Color(theme.colors.grey4).setAlpha(0.5).rgbaString, borderColor: theme.colors.grey3},
                        ]}
                    />
                    <Text style={[styles.legendLabel, {color: theme.colors.grey2}]}>不可选</Text>
                </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.boardScroll}>
                <View style={styles.board}>
                    {layout.map((row, rowIdx) => (
                        <View key={`row-${rowIdx}`} style={styles.row}>
                            {row.map((seat, colIdx) => {
                                if (!seat) {
                                    return <View key={`empty-${rowIdx}-${colIdx}`} style={styles.cellPlaceholder} />;
                                }
                                const isFree = !seat.disabled && seat.state === "free";
                                const isOther = !seat.disabled && seat.state !== "free";
                                const bg = isFree
                                    ? Color(theme.colors.primary).setAlpha(0.16).rgbaString
                                    : isOther
                                      ? Color(theme.colors.warning).setAlpha(0.14).rgbaString
                                      : Color(theme.colors.grey4).setAlpha(0.45).rgbaString;
                                const border = isFree
                                    ? theme.colors.primary
                                    : isOther
                                      ? theme.colors.warning
                                      : Color(theme.colors.grey3).setAlpha(0.5).rgbaString;
                                const fg = isFree
                                    ? theme.colors.primary
                                    : isOther
                                      ? theme.colors.warning
                                      : theme.colors.grey3;
                                return (
                                    <UnPressable
                                        key={seat.id}
                                        disabled={seat.disabled}
                                        onPress={() => onSelectSeat(seat)}
                                        style={[
                                            styles.cell,
                                            {backgroundColor: bg, borderColor: border},
                                        ]}>
                                        <Text
                                            numberOfLines={1}
                                            style={[styles.cellText, {color: fg}]}>
                                            {seat.label}
                                        </Text>
                                    </UnPressable>
                                );
                            })}
                        </View>
                    ))}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        gap: 10,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 6,
    },
    roomTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    summaryText: {
        fontSize: 12,
    },
    legend: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    legendItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 3,
        borderWidth: 1,
    },
    legendLabel: {
        fontSize: 11.5,
    },
    boardScroll: {
        paddingVertical: 4,
    },
    board: {
        gap: 6,
    },
    row: {
        flexDirection: "row",
        gap: 6,
    },
    cellPlaceholder: {
        width: 52,
        height: 34,
    },
    cell: {
        width: 52,
        height: 34,
        borderRadius: 7,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 3,
    },
    cellText: {
        fontSize: 11,
        fontWeight: "600",
    },
});
