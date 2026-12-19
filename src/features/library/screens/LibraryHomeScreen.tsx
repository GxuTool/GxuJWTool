import React, {useCallback, useEffect, useState} from "react";
import {ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View} from "react-native";
import {Button, LinearProgress, Text, useTheme} from "@rneui/themed";
import {useNavigation} from "@react-navigation/native";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import {libraryErrorMessage} from "../api/client.ts";
import type {SeatAreasResponse} from "../api/types.ts";
import {useSeatSessionStore} from "../store/useSeatSessionStore.ts";
import {formatClockTime, seatOccupancySummary} from "../utils/libraryHelpers.ts";

export function LibraryHomeScreen() {
    const navigation = useNavigation<any>();
    const {theme} = useTheme();
    const isLoggedIn = useSeatSessionStore(s => Boolean(s.session));

    const [seatStatus, setSeatStatus] = useState<SeatAreasResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadSeatStatus = useCallback(async (signal?: AbortSignal) => {
        setError("");
        try {
            const data = await libraryCatalogApi.getSeatAreas(signal);
            setSeatStatus(data);
        } catch (err) {
            if (axios.isCancel(err)) return;
            setError(libraryErrorMessage(err));
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        loadSeatStatus(controller.signal).finally(() => setLoading(false));
        return () => controller.abort();
    }, [loadSeatStatus]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadSeatStatus();
        setRefreshing(false);
    }, [loadSeatStatus]);

    const occupancy = seatOccupancySummary(
        seatStatus?.available ?? null,
        seatStatus?.inUse ?? null,
    );
    const updatedAt = formatClockTime(seatStatus?.checkedAt);
    const avatarColor = isLoggedIn ? theme.colors.primary : theme.colors.grey2;

    const progressColor =
        occupancy.tone === "full"
            ? theme.colors.error
            : occupancy.tone === "tight"
              ? theme.colors.warning
              : theme.colors.primary;

    const statusLabel =
        occupancy.tone === "full"
            ? "已满"
            : occupancy.tone === "tight"
              ? "余位紧张"
              : occupancy.tone === "good"
                ? "余位充足"
                : "";

    return (
        <ScrollView
            contentContainerStyle={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
            <UnCard style={styles.searchCard}>
                <View style={styles.searchRow}>
                    <UnPressable
                        style={styles.searchTrigger}
                        onPress={() => navigation.navigate("LibrarySearch", {autoFocus: true})}>
                        <View
                            style={[
                                styles.searchBar,
                                {
                                    borderColor: Color(theme.colors.grey3).setAlpha(0.45).rgbaString,
                                    backgroundColor: Color(theme.colors.background).setAlpha(0.75).rgbaString,
                                },
                            ]}>
                            <Icon name="magnify" size={18} color={theme.colors.grey2} />
                            <Text
                                style={[styles.searchPlaceholder, {color: theme.colors.grey2}]}
                                numberOfLines={1}>
                                搜索书名、作者或 ISBN
                            </Text>
                            <View
                                style={[
                                    styles.searchTag,
                                    {
                                        backgroundColor: Color(theme.colors.primary).setAlpha(0.12).rgbaString,
                                    },
                                ]}>
                                <Text style={[styles.searchTagText, {color: theme.colors.primary}]}>
                                    馆藏检索
                                </Text>
                            </View>
                        </View>
                    </UnPressable>
                    <UnPressable
                        accessibilityRole="button"
                        accessibilityLabel="登录图书馆"
                        style={[
                            styles.loginAvatar,
                            {
                                borderColor: Color(avatarColor).setAlpha(0.28).rgbaString,
                                backgroundColor: Color(avatarColor).setAlpha(0.12).rgbaString,
                            },
                        ]}
                        onPress={() =>
                            navigation.navigate("LibrarySeats", {tab: "booking", showLogin: true})
                        }>
                        <Icon name="account-outline" size={22} color={avatarColor} />
                    </UnPressable>
                </View>
            </UnCard>

            <UnCard style={styles.card}>
                <UnPressable
                    style={styles.overviewTouchArea}
                    onPress={() => navigation.navigate("LibrarySeats", {tab: "areas"})}>
                    <View style={styles.overviewHead}>
                        <View style={styles.titleRow}>
                            <Icon name="chart-donut" size={18} color={theme.colors.primary} />
                            <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>今日座位概览</Text>
                        </View>
                        {statusLabel ? (
                            <View
                                style={[
                                    styles.statusPill,
                                    {backgroundColor: Color(progressColor).setAlpha(0.14).rgbaString},
                                ]}>
                                <Text style={[styles.statusPillText, {color: progressColor}]}>{statusLabel}</Text>
                            </View>
                        ) : null}
                    </View>

                    {loading && !seatStatus ? (
                        <View style={styles.inlineState}>
                            <ActivityIndicator size="small" color={theme.colors.primary} />
                            <Text style={{color: theme.colors.grey2, fontSize: 13}}>正在读取座位状态…</Text>
                        </View>
                    ) : error && !seatStatus ? (
                        <View style={styles.inlineState}>
                            <Text style={{color: theme.colors.error, fontSize: 13, flex: 1}}>{error}</Text>
                            <Button
                                title="重试"
                                type="clear"
                                size="sm"
                                onPress={() => {
                                    setLoading(true);
                                    loadSeatStatus().finally(() => setLoading(false));
                                }}
                            />
                        </View>
                    ) : seatStatus ? (
                        <View style={styles.overviewBody}>
                            <View style={styles.heroRow}>
                                <View style={styles.heroLeft}>
                                    <Text style={[styles.heroLabel, {color: theme.colors.grey2}]}>当前可用</Text>
                                    <View style={styles.heroValueRow}>
                                        <Text style={[styles.heroValue, {color: theme.colors.primary}]}>
                                            {seatStatus.available ?? "—"}
                                        </Text>
                                        <Text style={[styles.heroUnit, {color: theme.colors.grey2}]}>座</Text>
                                    </View>
                                </View>
                                <View style={styles.heroRight}>
                                    <Text style={[styles.heroMeta, {color: theme.colors.black}]}>
                                        {occupancy.ratePercent !== null
                                            ? `已占 ${occupancy.ratePercent}%`
                                            : "暂无占用数据"}
                                    </Text>
                                    {updatedAt ? (
                                        <Text style={[styles.heroMetaSub, {color: theme.colors.grey2}]}>
                                            {updatedAt} 更新
                                        </Text>
                                    ) : null}
                                </View>
                            </View>

                            {occupancy.ratePercent !== null ? (
                                <LinearProgress
                                    variant="determinate"
                                    value={occupancy.ratePercent / 100}
                                    color={progressColor}
                                    trackColor={Color(progressColor).setAlpha(0.18).rgbaString}
                                    style={styles.progressBar}
                                />
                            ) : null}

                            <Text style={[styles.subStatsText, {color: theme.colors.grey2}]}>
                                已使用 {seatStatus.inUse ?? "—"} · 分区 {seatStatus.roomCount}
                            </Text>
                        </View>
                    ) : null}
                </UnPressable>

                <View
                    style={[
                        styles.actionDivider,
                        {backgroundColor: Color(theme.colors.grey3).setAlpha(0.28).rgbaString},
                    ]}
                />

                <View style={styles.actionRow}>
                    <UnPressable
                        style={[
                            styles.actionBtn,
                            {
                                backgroundColor: Color(theme.colors.primary).setAlpha(0.12).rgbaString,
                            },
                        ]}
                        onPress={() => navigation.navigate("LibrarySeats", {tab: "areas"})}>
                        <Icon name="floor-plan" size={17} color={theme.colors.primary} />
                        <Text style={[styles.actionBtnText, {color: theme.colors.primary}]}>分区余位</Text>
                    </UnPressable>

                    <UnPressable
                        style={[
                            styles.actionBtn,
                            {
                                backgroundColor: theme.colors.primary,
                            },
                        ]}
                        onPress={() => navigation.navigate("LibrarySeats", {tab: "booking"})}>
                        <Icon name="calendar-check-outline" size={17} color="#fff" />
                        <Text style={[styles.actionBtnText, {color: "#fff"}]}>立即预约</Text>
                    </UnPressable>
                </View>
            </UnCard>

            <View style={styles.footer}>
                <Text style={[styles.footerNote, {color: theme.colors.grey2}]}>
                    {"馆藏书目来自广西大学图书馆 OPAC\n座位余位实时对接馆方系统"}
                </Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 14,
        gap: 12,
    },
    searchCard: {
        borderRadius: 14,
        padding: 12,
    },
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    searchTrigger: {
        flex: 1,
    },
    searchBar: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 8,
        height: 42,
        gap: 6,
    },
    searchPlaceholder: {
        flex: 1,
        fontSize: 14,
    },
    searchTag: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
    },
    searchTagText: {
        fontSize: 12,
        fontWeight: "600",
    },
    loginAvatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        borderWidth: StyleSheet.hairlineWidth,
        alignItems: "center",
        justifyContent: "center",
    },
    card: {
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    overviewTouchArea: {
        gap: 12,
    },
    overviewHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    statusPill: {
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: 999,
    },
    statusPillText: {
        fontSize: 12,
        fontWeight: "600",
    },
    inlineState: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingVertical: 8,
    },
    overviewBody: {
        gap: 10,
    },
    heroRow: {
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
    },
    heroLeft: {
        gap: 2,
    },
    heroLabel: {
        fontSize: 12,
    },
    heroValueRow: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 4,
    },
    heroValue: {
        fontSize: 30,
        fontWeight: "700",
        lineHeight: 34,
    },
    heroUnit: {
        fontSize: 13,
        fontWeight: "500",
    },
    heroRight: {
        alignItems: "flex-end",
        gap: 2,
    },
    heroMeta: {
        fontSize: 13,
        fontWeight: "600",
    },
    heroMetaSub: {
        fontSize: 12,
    },
    progressBar: {
        height: 6,
        borderRadius: 3,
    },
    subStatsText: {
        fontSize: 12,
    },
    actionDivider: {
        height: StyleSheet.hairlineWidth,
    },
    actionRow: {
        flexDirection: "row",
        gap: 10,
    },
    actionBtn: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        height: 40,
        borderRadius: 10,
    },
    actionBtnText: {
        fontSize: 14,
        fontWeight: "600",
    },
    footer: {
        alignItems: "flex-start",
        paddingHorizontal: 6,
        paddingTop: 4,
    },
    footerNote: {
        fontSize: 12,
        lineHeight: 20,
    },
});
