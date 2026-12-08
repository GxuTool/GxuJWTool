import React, {useCallback, useEffect, useState} from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import {Button, LinearProgress, Text, useTheme} from "@rneui/themed";
import {useNavigation} from "@react-navigation/native";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {useWebView} from "@/hooks/app.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import type {LiveSeatStatus} from "../api/types.ts";
import {formatClockTime, seatOccupancySummary} from "../utils/libraryHelpers.ts";

export function LibraryHomeScreen() {
    const navigation = useNavigation<any>();
    const {theme} = useTheme();
    const {openInWeb} = useWebView();

    const [keyword, setKeyword] = useState("");
    const [seatStatus, setSeatStatus] = useState<LiveSeatStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadSeatStatus = useCallback(async (signal?: AbortSignal) => {
        setError("");
        try {
            const data = await libraryCatalogApi.getSeats(signal);
            setSeatStatus(data);
        } catch (err) {
            if (axios.isCancel(err)) return;
            setError(err instanceof Error ? err.message : "暂时无法获取座位状态");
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

    const submitQuickSearch = () => {
        const q = keyword.trim();
        if (!q) return;
        navigation.navigate("LibrarySearch", {keyword: q});
    };

    const occupancy = seatStatus
        ? seatOccupancySummary(seatStatus.available, seatStatus.inUse)
        : seatOccupancySummary(null, null);
    const updatedAt = formatClockTime(seatStatus?.checkedAt);

    const progressColor =
        occupancy.tone === "full"
            ? theme.colors.error
            : occupancy.tone === "tight"
              ? theme.colors.warning
              : theme.colors.primary;

    const menuItems = [
        {
            route: "LibrarySearch",
            title: "高级检索",
            subtitle: "支持单字段筛选查询",
            icon: "book-search-outline" as const,
            color: theme.colors.primary,
        },
        {
            route: "LibraryRanking",
            title: "借阅排行榜",
            subtitle: "查看图书馆首页公布的热门借阅书目",
            icon: "trophy-outline" as const,
            color: theme.colors.warning,
        },
    ];

    return (
        <ScrollView
            contentContainerStyle={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
            <UnCard style={styles.card}>
                <View style={styles.searchRow}>
                    <View
                        style={[
                            styles.inputWrap,
                            {
                                borderColor: Color(theme.colors.grey3).setAlpha(0.5).rgbaString,
                                backgroundColor: Color(theme.colors.background).setAlpha(0.7).rgbaString,
                            },
                        ]}>
                        <Icon name="magnify" size={18} color={theme.colors.grey2} />
                        <TextInput
                            value={keyword}
                            onChangeText={setKeyword}
                            placeholder="输入书名、作者或 ISBN"
                            placeholderTextColor={theme.colors.grey3}
                            returnKeyType="search"
                            maxLength={120}
                            onSubmitEditing={submitQuickSearch}
                            style={[styles.input, {color: theme.colors.black}]}
                        />
                    </View>
                    <Button
                        title="检索"
                        radius="md"
                        size="sm"
                        disabled={!keyword.trim()}
                        onPress={submitQuickSearch}
                    />
                </View>
            </UnCard>

            <UnPressable onPress={() => navigation.navigate("LibrarySeats")}>
                <UnCard style={styles.card}>
                    <View style={styles.overviewHead}>
                        <View style={styles.titleRow}>
                            <Icon name="chart-donut" size={18} color={theme.colors.primary} />
                            <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>今日座位概览</Text>
                        </View>
                        <View style={styles.linkRow}>
                            <Text style={{color: theme.colors.primary, fontSize: 13, fontWeight: "500"}}>
                                按楼层查看
                            </Text>
                            <Icon name="chevron-right" size={16} color={theme.colors.primary} />
                        </View>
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
                        <View style={styles.metricGrid}>
                            <View
                                style={[
                                    styles.metricTile,
                                    {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                                ]}>
                                <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>当前可用</Text>
                                <Text style={[styles.metricValue, {color: theme.colors.primary}]}>
                                    {seatStatus.available}
                                </Text>
                            </View>
                            <View
                                style={[
                                    styles.metricTile,
                                    {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                                ]}>
                                <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>已使用</Text>
                                <Text style={[styles.metricValue, {color: theme.colors.black}]}>
                                    {seatStatus.inUse}
                                </Text>
                            </View>
                            <View
                                style={[
                                    styles.metricTile,
                                    {backgroundColor: Color(theme.colors.background).setAlpha(0.6).rgbaString},
                                ]}>
                                <Text style={[styles.metricLabel, {color: theme.colors.grey2}]}>未签到</Text>
                                <Text
                                    style={[
                                        styles.metricValue,
                                        {
                                            color:
                                                seatStatus.awaitingCheckIn > 0
                                                    ? Color.mix(theme.colors.grey1, theme.colors.primary, 0.25).rgbaString
                                                    : theme.colors.grey2,
                                        },
                                    ]}>
                                    {seatStatus.awaitingCheckIn}
                                </Text>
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

                        <View style={styles.overviewFoot}>
                            <Text style={{color: theme.colors.grey2, fontSize: 12}}>
                                已占 {occupancy.ratePercent ?? "—"}%（含在座）
                            </Text>
                            {updatedAt ? (
                                <Text style={{color: theme.colors.grey2, fontSize: 12}}>
                                    {updatedAt} 更新
                                </Text>
                            ) : null}
                        </View>
                    </View>
                ) : null}
                </UnCard>
            </UnPressable>

            <UnCard style={styles.menuCard}>
                {menuItems.map((item, idx) => (
                    <UnPressable
                        key={item.route}
                        style={[
                            styles.menuRow,
                            idx > 0 && {
                                borderTopWidth: StyleSheet.hairlineWidth,
                                borderTopColor: Color(theme.colors.grey3).setAlpha(0.35).rgbaString,
                            },
                        ]}
                        onPress={() => navigation.navigate(item.route)}>
                        <View
                            style={[
                                styles.menuBadge,
                                {backgroundColor: Color(item.color).setAlpha(0.14).rgbaString},
                            ]}>
                            <Icon name={item.icon} size={22} color={item.color} />
                        </View>
                        <View style={styles.menuText}>
                            <Text style={[styles.menuTitle, {color: theme.colors.black}]}>{item.title}</Text>
                            <Text style={[styles.menuSub, {color: theme.colors.grey2}]}>{item.subtitle}</Text>
                        </View>
                        <Icon name="chevron-right" size={20} color={theme.colors.grey3} />
                    </UnPressable>
                ))}
            </UnCard>

            <View style={styles.footer}>
                <Text style={[styles.footerNote, {color: theme.colors.grey2}]}>
                    {"馆藏书目来自广西大学图书馆 OPAC\n座位余位实时对接馆方系统"}
                </Text>
                <UnPressable
                    style={[
                        styles.opacButton,
                        {
                            backgroundColor: Color(theme.colors.primary).setAlpha(0.1).rgbaString,
                            borderColor: Color(theme.colors.primary).setAlpha(0.28).rgbaString,
                        },
                    ]}
                    onPress={() => openInWeb("广西大学图书馆 OPAC", {uri: "https://opac.gxu.edu.cn"})}>
                    <Icon name="open-in-new" size={14} color={theme.colors.primary} />
                    <Text style={[styles.opacButtonText, {color: theme.colors.primary}]}>
                        打开图书馆 OPAC 原站
                    </Text>
                </UnPressable>
            </View>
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
    },
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    inputWrap: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        height: 40,
        gap: 6,
    },
    input: {
        flex: 1,
        fontSize: 14,
        paddingVertical: 0,
    },
    overviewHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10,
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
    linkRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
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
    overviewFoot: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    menuCard: {
        borderRadius: 14,
        padding: 4,
    },
    menuRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 10,
    },
    menuBadge: {
        width: 40,
        height: 40,
        borderRadius: 11,
        alignItems: "center",
        justifyContent: "center",
    },
    menuText: {
        flex: 1,
        gap: 2,
    },
    menuTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    menuSub: {
        fontSize: 12,
        lineHeight: 17,
    },
    footer: {
        alignItems: "flex-start",
        paddingHorizontal: 6,
        paddingTop: 4,
        gap: 10,
    },
    footerNote: {
        fontSize: 12,
        lineHeight: 20,
    },
    opacButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        borderWidth: StyleSheet.hairlineWidth,
    },
    opacButtonText: {
        fontSize: 13,
        fontWeight: "600",
    },
});
