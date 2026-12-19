import React, {useMemo, useState} from "react";
import {StyleSheet, Switch, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import type {SeatItem} from "../../api/types.ts";
import {LIBRARY_COLORS, countSeatsSummary} from "../../utils/libraryHelpers.ts";

interface SeatListCardProps {
    title: string;
    emptyText: string;
    seats: SeatItem[];
    hasMore: boolean;
    working: boolean;
    onSelectSeat: (seat: SeatItem) => void;
    onLoadMore: () => void;
}

export function SeatListCard({
    title,
    emptyText,
    seats,
    hasMore,
    working,
    onSelectSeat,
    onLoadMore,
}: SeatListCardProps) {
    const {theme} = useTheme();
    const [onlyFree, setOnlyFree] = useState(false);

    const summary = useMemo(() => countSeatsSummary(seats), [seats]);
    const visibleSeats = useMemo(
        () => (onlyFree ? seats.filter(s => !s.disabled && s.state === "free") : seats),
        [seats, onlyFree],
    );

    return (
        <View style={styles.card}>
            <View style={styles.listHead}>
                <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>
                    {title}（空闲 {summary.free} / 共 {summary.total}）
                </Text>
                <View style={styles.freeToggle}>
                    <Text
                        style={[
                            styles.freeLabel,
                            {color: onlyFree ? LIBRARY_COLORS.accentText : theme.colors.grey2},
                        ]}>
                        仅看空闲
                    </Text>
                    <Switch
                        value={onlyFree}
                        onValueChange={setOnlyFree}
                        trackColor={{false: LIBRARY_COLORS.mutedTrack, true: "#B7D4F0"}}
                        thumbColor="#FFFFFF"
                        ios_backgroundColor={LIBRARY_COLORS.mutedTrack}
                        style={styles.freeSwitch}
                    />
                </View>
            </View>

            {visibleSeats.length === 0 ? (
                <Text style={[styles.emptyText, {color: theme.colors.grey2}]}>{emptyText}</Text>
            ) : (
                visibleSeats.map((seat, idx) => {
                    const free = !seat.disabled && seat.state === "free";
                    const badgeColor = seat.disabled
                        ? theme.colors.grey3
                        : free
                          ? LIBRARY_COLORS.accentText
                          : theme.colors.warning;

                    return (
                        <UnPressable
                            key={seat.id}
                            disabled={seat.disabled}
                            onPress={() => onSelectSeat(seat)}
                            style={[
                                styles.seatRow,
                                idx > 0 && {
                                    borderTopWidth: StyleSheet.hairlineWidth,
                                    borderTopColor: Color(theme.colors.grey3)
                                        .setAlpha(0.3)
                                        .rgbaString,
                                },
                            ]}>
                            <View style={styles.seatMain}>
                                <Text
                                    style={[
                                        styles.seatLabel,
                                        {
                                            color: seat.disabled
                                                ? theme.colors.grey3
                                                : theme.colors.black,
                                        },
                                    ]}>
                                    {seat.label}
                                </Text>
                                {seat.room ? (
                                    <Text style={[styles.seatRoom, {color: theme.colors.grey2}]}>
                                        {seat.room}
                                    </Text>
                                ) : null}
                            </View>
                            <View
                                style={[
                                    styles.statusPill,
                                    {
                                        backgroundColor: Color(badgeColor)
                                            .setAlpha(0.15)
                                            .rgbaString,
                                    },
                                ]}>
                                <Text
                                    style={{
                                        fontSize: 11.5,
                                        fontWeight: "600",
                                        color: badgeColor,
                                    }}>
                                    {seat.status || (free ? "空闲可约" : "查看时段")}
                                </Text>
                            </View>
                        </UnPressable>
                    );
                })
            )}

            {hasMore ? (
                <Button
                    title={working ? "加载中…" : "加载更多座位"}
                    type="outline"
                    size="sm"
                    radius="md"
                    loading={working}
                    onPress={onLoadMore}
                />
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 14,
        padding: 14,
        gap: 12,
        backgroundColor: LIBRARY_COLORS.cardBackground,
    },
    listHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    freeToggle: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
    },
    freeLabel: {
        fontSize: 12,
        fontWeight: "600",
    },
    freeSwitch: {
        marginVertical: -6,
        marginRight: -4,
        transform: [{scaleX: 0.78}, {scaleY: 0.78}],
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    emptyText: {
        fontSize: 13,
        paddingVertical: 8,
    },
    seatRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 10,
        gap: 10,
    },
    seatMain: {
        flex: 1,
        gap: 2,
    },
    seatLabel: {
        fontSize: 14.5,
        fontWeight: "600",
    },
    seatRoom: {
        fontSize: 12,
    },
    statusPill: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
});
