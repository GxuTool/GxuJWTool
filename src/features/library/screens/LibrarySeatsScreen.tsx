import React, {useCallback, useEffect, useMemo, useState} from "react";
import {RefreshControl, ScrollView, StyleSheet, View} from "react-native";
import {Button, LinearProgress, Text, useTheme} from "@rneui/themed";
import axios from "axios";
import {UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import type {SeatAreasResponse} from "../api/types.ts";
import {formatClockTime, seatOccupancySummary} from "../utils/libraryHelpers.ts";
import {LibraryStateView} from "../components/LibraryStateView.tsx";

type FloorFilter = number | "all" | "other";

export function LibrarySeatsScreen() {
    const {theme} = useTheme();

    const [data, setData] = useState<SeatAreasResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [floor, setFloor] = useState<FloorFilter>("all");
    const [onlyAvailable, setOnlyAvailable] = useState(false);

    const loadAreas = useCallback(async (signal?: AbortSignal) => {
        setError("");
        try {
            const res = await libraryCatalogApi.getSeatAreas(signal);
            setData(res);
        } catch (err) {
            if (axios.isCancel(err)) return;
            setError(err instanceof Error ? err.message : "读取各分区座位失败");
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        loadAreas(controller.signal).finally(() => setLoading(false));
        return () => controller.abort();
    }, [loadAreas]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadAreas();
        setRefreshing(false);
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

    if (loading && !data) {
        return <LibraryStateView mode="loading" title="正在读取各分区座位…" />;
    }

    if (error && !data) {
        return (
            <LibraryStateView
                mode="error"
                title={error}
                onRetry={() => {
                    setLoading(true);
                    loadAreas().finally(() => setLoading(false));
                }}
            />
        );
    }

    if (!data) {
        return <LibraryStateView mode="empty" title="馆方暂未公布分区余位" />;
    }

    const overall = seatOccupancySummary(data.available, data.inUse);
    const updatedAt = formatClockTime(data.checkedAt);
    const toneColor = (tone: "good" | "tight" | "full" | "unknown") =>
        tone === "full"
            ? theme.colors.error
            : tone === "tight"
              ? theme.colors.warning
              : theme.colors.primary;

    return (
        <ScrollView
            contentContainerStyle={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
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
                </View>

                <View style={styles.metricGrid}>
                    <View
                        style={[
                            styles.metricTile,
                            {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                        ]}>
                        <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>分区数</Text>
                        <Text style={[styles.metricValue, {color: theme.colors.black}]}>
                            {data.roomCount}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.metricTile,
                            {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                        ]}>
                        <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>可预约</Text>
                        <Text style={[styles.metricValue, {color: theme.colors.primary}]}>
                            {data.available ?? "—"}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.metricTile,
                            {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                        ]}>
                        <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>已使用</Text>
                        <Text style={[styles.metricValue, {color: theme.colors.black}]}>
                            {data.inUse ?? "—"}
                        </Text>
                    </View>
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
                    <UnPressable
                        style={[
                            styles.chip,
                            {
                                backgroundColor: onlyAvailable
                                    ? theme.colors.primary
                                    : Color(theme.colors.grey4).setAlpha(0.5).rgbaString,
                            },
                        ]}
                        onPress={() => setOnlyAvailable(v => !v)}>
                        <Text
                            style={{
                                fontSize: 12,
                                fontWeight: "600",
                                color: onlyAvailable ? "#fff" : theme.colors.black,
                            }}>
                            仅看有余位
                        </Text>
                    </UnPressable>
                </View>

                {floors.length > 1 ? (
                    <View style={styles.floorChips}>
                        <UnPressable
                            style={[
                                styles.chip,
                                {
                                    backgroundColor:
                                        floor === "all"
                                            ? theme.colors.primary
                                            : Color(theme.colors.grey4).setAlpha(0.5).rgbaString,
                                },
                            ]}
                            onPress={() => setFloor("all")}>
                            <Text
                                style={{
                                    fontSize: 12,
                                    fontWeight: "600",
                                    color: floor === "all" ? "#fff" : theme.colors.black,
                                }}>
                                全部楼层
                            </Text>
                        </UnPressable>
                        {floors.map(item => {
                            const key: FloorFilter = item ?? "other";
                            const active = floor === key;
                            return (
                                <UnPressable
                                    key={String(key)}
                                    style={[
                                        styles.chip,
                                        {
                                            backgroundColor: active
                                                ? theme.colors.primary
                                                : Color(theme.colors.grey4).setAlpha(0.5).rgbaString,
                                        },
                                    ]}
                                    onPress={() => setFloor(key)}>
                                    <Text
                                        style={{
                                            fontSize: 12,
                                            fontWeight: "600",
                                            color: active ? "#fff" : theme.colors.black,
                                        }}>
                                        {item === null ? "未标注" : `${item} 楼`}
                                    </Text>
                                </UnPressable>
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
                                            {room.available === null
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
        padding: 14,
        gap: 12,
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
    chip: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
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
