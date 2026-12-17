import React, {useCallback, useEffect, useRef, useState} from "react";
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {useNavigation, useRoute} from "@react-navigation/native";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import {libraryErrorMessage} from "../api/client.ts";
import type {LibraryBookSummary, SearchField} from "../api/types.ts";
import {LibraryStateView} from "../components/LibraryStateView.tsx";

const SEARCH_FIELDS: {label: string; value: SearchField}[] = [
    {label: "任意词", value: "TEXTALL"},
    {label: "题名", value: "TITLE_ABS1"},
    {label: "作者", value: "AUTHOR"},
    {label: "ISBN", value: "ISN_SHOW"},
];

function SearchSeparator() {
    return <View style={styles.separator} />;
}

export function LibrarySearchScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const {theme} = useTheme();

    const initialKeyword: string = route.params?.keyword ?? "";
    const [input, setInput] = useState(initialKeyword);
    const [field, setField] = useState<SearchField>("TEXTALL");
    const [books, setBooks] = useState<LibraryBookSummary[]>([]);
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(0);
    const [page, setPage] = useState(1);
    const [queried, setQueried] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");

    const activeQueryRef = useRef<{keyword: string; field: SearchField}>({
        keyword: initialKeyword,
        field: "TEXTALL",
    });
    const abortRef = useRef<AbortController | null>(null);

    const runSearch = useCallback(async (q: string, f: SearchField, targetPage: number, append: boolean) => {
        const trimmed = q.trim();
        if (!trimmed) return;

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        activeQueryRef.current = {keyword: trimmed, field: f};
        setError("");
        if (append) setLoadingMore(true);
        else setLoading(true);

        try {
            const res = await libraryCatalogApi.searchBooks(trimmed, f, targetPage, controller.signal);
            if (controller.signal.aborted) return;
            setTotal(res.total);
            setPages(res.pages);
            setPage(targetPage);
            setQueried(true);
            setBooks(prev => (append ? [...prev, ...res.books] : res.books));
        } catch (err) {
            if (axios.isCancel(err) || controller.signal.aborted) return;
            setError(libraryErrorMessage(err));
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
                setLoadingMore(false);
            }
        }
    }, []);

    useEffect(() => {
        if (initialKeyword.trim()) {
            runSearch(initialKeyword, "TEXTALL", 1, false);
        }
        return () => abortRef.current?.abort();
    }, [initialKeyword, runSearch]);

    const handleSubmit = () => {
        runSearch(input, field, 1, false);
    };

    const handleLoadMore = () => {
        if (loading || loadingMore || page >= pages) return;
        const {keyword: q, field: f} = activeQueryRef.current;
        runSearch(q, f, page + 1, true);
    };

    const renderBook = ({item}: {item: LibraryBookSummary}) => {
        const meta = [item.author, item.publisher, item.year].filter(Boolean).join(" · ");
        const hasAvailable = item.available !== null && item.available > 0;
        return (
            <UnPressable
                onPress={() =>
                    navigation.navigate("LibraryBookDetail", {id: item.id, title: item.title})
                }>
                <UnCard style={styles.bookCard}>
                    <View style={styles.bookHeader}>
                        <Text style={[styles.bookTitle, {color: theme.colors.black}]} numberOfLines={2}>
                            {item.title}
                        </Text>
                        <Icon name="chevron-right" size={18} color={theme.colors.grey3} />
                    </View>
                    {meta ? (
                        <Text style={[styles.bookMeta, {color: theme.colors.grey2}]} numberOfLines={2}>
                            {meta}
                        </Text>
                    ) : null}
                    <View style={styles.tagRow}>
                        {item.callNumber ? (
                            <View
                                style={[
                                    styles.tag,
                                    {backgroundColor: Color(theme.colors.grey4).setAlpha(0.5).rgbaString},
                                ]}>
                                <Text style={[styles.tagText, {color: theme.colors.black}]}>
                                    索书号 {item.callNumber}
                                </Text>
                            </View>
                        ) : null}
                        {item.copies !== null ? (
                            <View
                                style={[
                                    styles.tag,
                                    {backgroundColor: Color(theme.colors.grey4).setAlpha(0.5).rgbaString},
                                ]}>
                                <Text style={[styles.tagText, {color: theme.colors.grey1}]}>
                                    馆藏 {item.copies}
                                </Text>
                            </View>
                        ) : null}
                        {item.available !== null ? (
                            <View
                                style={[
                                    styles.tag,
                                    {
                                        backgroundColor: Color(
                                            hasAvailable ? theme.colors.primary : theme.colors.grey3,
                                        ).setAlpha(0.16).rgbaString,
                                    },
                                ]}>
                                <Text
                                    style={[
                                        styles.tagText,
                                        {color: hasAvailable ? theme.colors.primary : theme.colors.grey2},
                                    ]}>
                                    {hasAvailable ? `可借 ${item.available}` : "暂无可借"}
                                </Text>
                            </View>
                        ) : null}
                    </View>
                </UnCard>
            </UnPressable>
        );
    };

    return (
        <View style={styles.root}>
            <View style={styles.headerBox}>
                <UnCard style={styles.searchCard}>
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
                                value={input}
                                onChangeText={setInput}
                                placeholder="输入检索关键词"
                                placeholderTextColor={theme.colors.grey3}
                                returnKeyType="search"
                                maxLength={120}
                                onSubmitEditing={handleSubmit}
                                style={[styles.input, {color: theme.colors.black}]}
                            />
                            {input ? (
                                <UnPressable onPress={() => setInput("")}>
                                    <Icon name="close-circle" size={16} color={theme.colors.grey3} />
                                </UnPressable>
                            ) : null}
                        </View>
                        <Button
                            title="检索"
                            size="sm"
                            radius="md"
                            loading={loading}
                            disabled={!input.trim()}
                            onPress={handleSubmit}
                        />
                    </View>

                    <View style={styles.chipRow}>
                        {SEARCH_FIELDS.map(item => {
                            const active = field === item.value;
                            return (
                                <UnPressable
                                    key={item.value}
                                    style={[
                                        styles.chip,
                                        {
                                            backgroundColor: active
                                                ? theme.colors.primary
                                                : Color(theme.colors.grey4).setAlpha(0.5).rgbaString,
                                        },
                                    ]}
                                    onPress={() => setField(item.value)}>
                                    <Text
                                        style={{
                                            fontSize: 12,
                                            fontWeight: "600",
                                            color: active ? "#fff" : theme.colors.black,
                                        }}>
                                        {item.label}
                                    </Text>
                                </UnPressable>
                            );
                        })}
                    </View>
                </UnCard>

                {queried && !loading ? (
                    <Text style={[styles.summaryText, {color: theme.colors.grey2}]}>
                        共找到 {total} 条书目 · 第 {page} / {Math.max(pages, 1)} 页
                    </Text>
                ) : null}
            </View>

            {loading ? (
                <LibraryStateView mode="loading" title="正在检索馆藏书目…" />
            ) : error && books.length === 0 ? (
                <LibraryStateView mode="error" title={error} onRetry={handleSubmit} />
            ) : !queried ? (
                <LibraryStateView
                    mode="empty"
                    icon="book-search-outline"
                    title="输入书名、作者或 ISBN 开始检索"
                />
            ) : books.length === 0 ? (
                <LibraryStateView
                    mode="empty"
                    title="未找到匹配的馆藏书目"
                    subtitle="可以尝试更换关键词或切换为「任意词」检索"
                />
            ) : (
                <FlatList
                    data={books}
                    keyExtractor={item => item.id}
                    renderItem={renderBook}
                    contentContainerStyle={styles.listContent}
                    ItemSeparatorComponent={SearchSeparator}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.3}
                    ListFooterComponent={
                        loadingMore ? (
                            <View style={styles.footerLoading}>
                                <ActivityIndicator size="small" color={theme.colors.primary} />
                                <Text style={{color: theme.colors.grey2, fontSize: 12}}>加载更多…</Text>
                            </View>
                        ) : page >= pages ? (
                            <Text style={[styles.footerEnd, {color: theme.colors.grey3}]}>
                                已显示全部结果
                            </Text>
                        ) : null
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    headerBox: {
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 6,
        gap: 8,
    },
    searchCard: {
        borderRadius: 14,
        padding: 12,
        gap: 10,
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
    chipRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 999,
    },
    summaryText: {
        fontSize: 12,
        paddingHorizontal: 4,
    },
    listContent: {
        paddingHorizontal: 14,
        paddingTop: 6,
        paddingBottom: 20,
    },
    separator: {
        height: 10,
    },
    bookCard: {
        borderRadius: 12,
        padding: 12,
        gap: 6,
    },
    bookHeader: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 8,
    },
    bookTitle: {
        flex: 1,
        fontSize: 15,
        fontWeight: "600",
        lineHeight: 21,
    },
    bookMeta: {
        fontSize: 12,
        lineHeight: 17,
    },
    tagRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
        marginTop: 2,
    },
    tag: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    tagText: {
        fontSize: 11,
        fontWeight: "500",
    },
    footerLoading: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 14,
        gap: 6,
    },
    footerEnd: {
        textAlign: "center",
        fontSize: 12,
        paddingVertical: 14,
    },
});
