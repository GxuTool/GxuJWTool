import React, {useCallback, useEffect, useState} from "react";
import {FlatList, RefreshControl, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {useNavigation} from "@react-navigation/native";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import {libraryErrorMessage} from "../api/client.ts";
import type {RankedBook} from "../api/types.ts";
import {LibraryStateView} from "../components/LibraryStateView.tsx";

const TOP_RANK_COLORS = ["#f59e0b", "#94a3b8", "#b45309"];

function RankingSeparator() {
    return <View style={styles.separator} />;
}

export function LibraryRankingScreen() {
    const navigation = useNavigation<any>();
    const {theme} = useTheme();

    const [books, setBooks] = useState<RankedBook[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadRanking = useCallback(async (signal?: AbortSignal) => {
        setError("");
        try {
            const data = await libraryCatalogApi.getRanking(signal);
            setBooks(data);
        } catch (err) {
            if (axios.isCancel(err)) return;
            setError(libraryErrorMessage(err));
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        loadRanking(controller.signal).finally(() => setLoading(false));
        return () => controller.abort();
    }, [loadRanking]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadRanking();
        setRefreshing(false);
    }, [loadRanking]);

    if (loading && books.length === 0) {
        return <LibraryStateView mode="loading" title="正在读取借阅排行榜…" />;
    }

    if (error && books.length === 0) {
        return (
            <LibraryStateView
                mode="error"
                title={error}
                onRetry={() => {
                    setLoading(true);
                    loadRanking().finally(() => setLoading(false));
                }}
            />
        );
    }

    if (books.length === 0) {
        return <LibraryStateView mode="empty" title="暂无借阅排行榜数据" />;
    }

    return (
        <FlatList
            data={books}
            keyExtractor={item => `${item.rank}-${item.id}`}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListHeaderComponent={
                <Text style={[styles.headerHint, {color: theme.colors.grey2}]}>
                    共 {books.length} 本热门书目 · 点击查看馆藏详情
                </Text>
            }
            ItemSeparatorComponent={RankingSeparator}
            renderItem={({item}) => {
                const topColor = item.rank >= 1 && item.rank <= 3 ? TOP_RANK_COLORS[item.rank - 1] : null;
                return (
                    <UnPressable
                        onPress={() =>
                            navigation.navigate("LibraryBookDetail", {id: item.id, title: item.title})
                        }>
                        <UnCard style={styles.rowCard}>
                            <View
                                style={[
                                    styles.rankBadge,
                                    {
                                        backgroundColor: topColor
                                            ? Color(topColor).setAlpha(0.18).rgbaString
                                            : Color(theme.colors.grey4).setAlpha(0.55).rgbaString,
                                    },
                                ]}>
                                <Text
                                    style={[
                                        styles.rankText,
                                        {color: topColor ?? theme.colors.grey1},
                                    ]}>
                                    {item.rank}
                                </Text>
                            </View>
                            <Text style={[styles.bookTitle, {color: theme.colors.black}]} numberOfLines={2}>
                                {item.title}
                            </Text>
                            <Icon name="chevron-right" size={18} color={theme.colors.grey3} />
                        </UnCard>
                    </UnPressable>
                );
            }}
        />
    );
}

const styles = StyleSheet.create({
    listContent: {
        padding: 14,
        paddingBottom: 24,
    },
    headerHint: {
        fontSize: 12,
        marginBottom: 10,
        paddingHorizontal: 4,
    },
    separator: {
        height: 8,
    },
    rowCard: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 12,
        gap: 12,
    },
    rankBadge: {
        width: 28,
        height: 28,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
    },
    rankText: {
        fontSize: 13,
        fontWeight: "700",
    },
    bookTitle: {
        flex: 1,
        fontSize: 14,
        fontWeight: "500",
        lineHeight: 20,
    },
});
