import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {RefreshControl, ScrollView, StyleSheet, View} from "react-native";
import {Button, LinearProgress, Text, useTheme} from "@rneui/themed";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import {libraryErrorMessage} from "../api/client.ts";
import type {SeatAreasResponse} from "../api/types.ts";
import {formatClockTime, seatOccupancySummary} from "../utils/libraryHelpers.ts";
import {LibraryStateView} from "./LibraryStateView.tsx";
import {SeatOptionChip} from "./workspace/SeatOptionChip.tsx";

type FloorFilter = number | "all" | "other";

interface SeatAreasPanelProps {
    onQuickBook: () => void;
}

export function SeatAreasPanel({onQuickBook}: SeatAreasPanelProps) {
    const {theme} = useTheme();
    const [data, setData] = useState<SeatAreasResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [floor, setFloor] = useState<FloorFilter>("all");
    const [onlyAvailable, setOnlyAvailable] = useState(false);

    const abortRef = useRef<AbortController | null>(null);

    const loadAreas = useCallback(async (isRefresh = false) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setError("");
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        try {
            const res = await libraryCatalogApi.getSeatAreas(controller.signal);
            if (!controller.signal.aborted) setData(res);
        } catch (err) {
            if (axios.isCancel(err)) return;
            if (!controller.signal.aborted) setError(libraryErrorMessage(err));
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        loadAreas();
        return () => abortRef.current?.abort();
    }, [loadAreas]);

    const floors = useMemo(() => {
        const set = new Set<number | null>();
        for (const room of data?.rooms ?? []) {
            set.add(room.floor);
        }
        return Array.from(set).sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
    }, [data]);

    const visibleRooms = useMemo(() => {
        return (data?.rooms ?? [])
            .filter(room => floor === "all" || (room.floor ?? "other") === floor)
            .filter(room => !onlyAvailable || (room.available !== null && room.available > 0))
            .map(room => ({
                ...room,
                summary: seatOccupancySummary(room.available, room.inUse),
            }));
    }, [data, floor, onlyAvailable]);

    const overall = seatOccupancySummary(data?.available ?? null, data?.inUse ?? null);
    const updatedAt = formatClockTime(data?.checkedAt);
    const toneColor = (tone: "good" | "tight" | "full" | "unknown") =>
        tone === "full"
            ? theme.colors.error
            : tone === "tight"
              ? theme.colors.warning
              : theme.colors.primary;

    if (loading && !data) {
        return <LibraryStateView mode="loading" title="正在读取各分区座位…" />;
    }
    if (error && !data) {
        return <LibraryStateView mode="error" title={error} onRetry={() => loadAreas()} />;
    }
    if (!data) {
        return <LibraryStateView mode="empty" title="馆方暂未公布分区余位" />;
    }

    const metrics = [
        {label: "分区数", value: data.roomCount, color: theme.colors.black},
        {label: "可预约", value: data.available ?? "—", color: theme.colors.primary},
        {label: "已使用", value: data.inUse ?? "—", color: theme.colors.black},
    ];

    return (
        <ScrollView
            contentContainerStyle={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={() => loadAreas(true)} />
            }>
            <UnCard style={styles.card}>
                <View style={styles.summaryHead}>
                    <View>
                        <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>全馆分区统计</Text>
                        {updatedAt ? (
                            <Text style={[styles.subText, {color: theme.colors.grey2}]}>
                                图书馆官网 · {updatedAt} 更新
                            </Text>
                        ) : null}
                    </View>
                    <UnPressable
                        style={[
                            styles.quickBookBtn,
                            {backgroundColor: Color(theme.colors.primary).setAlpha(0.14).rgbaString},
                        ]}
                        onPress={onQuickBook}>
                        <Icon name="calendar-check-outline" size={14} color={theme.colors.primary} />
                        <Text style={{fontSize: 12, fontWeight: "600", color: theme.colors.primary}}>
                            去预约
                        </Text>
                    </UnPressable>
                </View>

                <View style={styles.metricGrid}>
                    {metrics.map(item => (
                        <View
                            key={item.label}
                            style={[
                                styles.metricTile,
                                {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                            ]}>
                            <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>
                                {item.label}
                            </Text>
                            <Text style={[styles.metricValue, {color: item.color}]}>
                                {item.value}
                            </Text>
                        </View>
                    ))}
                </View>

                {overall.ratePercent !== null ? (
                    <LinearProgress
                        variant="determinate"
                        value={overall.ratePercent / 100}
                        color={toneColor(overall.tone)}
                        trackColor={Color(toneColor(overall.tone)).setAlpha(0.18).rgbaString}
                        style={styles.progressBar}
                    />
                ) : null}
            </UnCard>

            <UnCard style={styles.card}>
                <View style={styles.filterHead}>
                    <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>
                        各分区余位（{visibleRooms.length} / {data.rooms.length}）
                    </Text>
                    <SeatOptionChip
                        label="仅看有余位"
                        active={onlyAvailable}
                        onPress={() => setOnlyAvailable(v => !v)}
                    />
                </View>

                {floors.length > 1 ? (
                    <View style={styles.floorChips}>
                        <SeatOptionChip
                            label="全部楼层"
                            active={floor === "all"}
                            onPress={() => setFloor("all")}
                        />
                        {floors.map(item => {
                            const key: FloorFilter = item ?? "other";
                            return (
                                <SeatOptionChip
                                    key={String(key)}
                                    label={item === null ? "未标注" : `${item} 楼`}
                                    active={floor === key}
                                    onPress={() => setFloor(key)}
                                />
                            );
                        })}
                    </View>
                ) : null}

                {visibleRooms.length === 0 ? (
                    <View style={styles.emptyBox}>
                        <Text style={{color: theme.colors.grey2, fontSize: 13}}>
                            当前筛选条件下暂无符合的分区
                        </Text>
                        <Button
                            title="查看全部分区"
                            type="clear"
                            size="sm"
                            onPress={() => {
                                setFloor("all");
                                setOnlyAvailable(false);
                            }}
                        />
                    </View>
                ) : (
                    visibleRooms.map((room, idx) => {
                        const free = room.available !== null && room.available > 0;
                        const barColor = toneColor(room.summary.tone);
                        return (
                            <View
                                key={room.id}
                                style={[
                                    styles.roomRow,
                                    idx > 0 && {
                                        borderTopWidth: StyleSheet.hairlineWidth,
                                        borderTopColor: Color(theme.colors.grey3).setAlpha(0.3).rgbaString,
                                    },
                                ]}>
                                <View style={styles.roomMain}>
                                    <View style={styles.roomNameRow}>
                                        <Text style={[styles.roomName, {color: theme.colors.black}]}>
                                            {room.name}
                                        </Text>
                                        {room.floor !== null ? (
                                            <View
                                                style={[
                                                    styles.floorTag,
                                                    {
                                                        backgroundColor: Color(theme.colors.grey4)
                                                            .setAlpha(0.55)
                                                            .rgbaString,
                                                    },
                                                ]}>
                                                <Text style={{fontSize: 11, color: theme.colors.grey1}}>
                                                    {room.floor} 楼
                                                </Text>
                                            </View>
                                        ) : null}
                                    </View>
                                    {room.summary.ratePercent !== null ? (
                                        <LinearProgress
                                            variant="determinate"
                                            value={room.summary.ratePercent / 100}
                                            color={barColor}
                                            trackColor={Color(barColor).setAlpha(0.16).rgbaString}
                                            style={styles.roomBar}
                                        />
                                    ) : null}
                                </View>

                                <View style={styles.roomStats}>
                                    <View
                                        style={[
                                            styles.freePill,
                                            {
                                                backgroundColor: Color(
                                                    free ? theme.colors.primary : theme.colors.grey3,
                                                ).setAlpha(0.16).rgbaString,
                                            },
                                        ]}>
                                        <Text
                                            style={[
                                                styles.freeText,
                                                {color: free ? theme.colors.primary : theme.colors.grey2},
                                            ]}>
                                            {room.summary.total === null || room.summary.total === 0
                                                ? "—"
                                                : free
                                                  ? `余 ${room.available}`
                                                  : "已满"}
                                        </Text>
                                    </View>
                                    <Text style={[styles.usedText, {color: theme.colors.grey2}]}>
                                        已用 {room.inUse ?? "—"}
                                    </Text>
                                </View>
                            </View>
                        );
                    })
                )}
            </UnCard>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 14,
        paddingBottom: 20,
        gap: 12,
    },
    quickBookBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
    },
    card: {
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    summaryHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    subText: {
        fontSize: 12,
        marginTop: 2,
    },
    metricGrid: {
        flexDirection: "row",
        gap: 8,
    },
    metricTile: {
        flex: 1,
        borderRadius: 10,
        paddingVertical: 10,
        paddingHorizontal: 10,
        gap: 2,
    },
    metricLabel: {
        fontSize: 12,
    },
    metricValue: {
        fontSize: 20,
        fontWeight: "700",
    },
    progressBar: {
        height: 6,
        borderRadius: 3,
    },
    filterHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    floorChips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
    },
    emptyBox: {
        alignItems: "center",
        paddingVertical: 16,
        gap: 4,
    },
    roomRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 10,
        gap: 12,
    },
    roomMain: {
        flex: 1,
        gap: 6,
    },
    roomNameRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 6,
    },
    roomName: {
        fontSize: 14,
        fontWeight: "600",
    },
    floorTag: {
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 6,
    },
    roomBar: {
        height: 4,
        borderRadius: 2,
    },
    roomStats: {
        alignItems: "flex-end",
        gap: 3,
    },
    freePill: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
    },
    freeText: {
        fontSize: 12,
        fontWeight: "700",
    },
    usedText: {
        fontSize: 11,
    },
});
