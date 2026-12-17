import React, {useCallback, useEffect, useState} from "react";
import {RefreshControl, ScrollView, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {useRoute} from "@react-navigation/native";
import Clipboard from "@react-native-clipboard/clipboard";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {useUnToast} from "@/components/un-ui/UnToast.tsx";
import {Color} from "@/shared/color.ts";
import {libraryCatalogApi} from "../api/catalogApi.ts";
import {libraryErrorMessage} from "../api/client.ts";
import type {LibraryBookDetail} from "../api/types.ts";
import {holdingStatusMeta} from "../utils/libraryHelpers.ts";
import {LibraryStateView} from "../components/LibraryStateView.tsx";

const COPYABLE_LABEL = /索书号|ISBN|ISSN|条码/i;

export function LibraryBookDetailScreen() {
    const route = useRoute<any>();
    const {theme} = useTheme();
    const {createToast} = useUnToast();
    const bookId: string = route.params?.id ?? "";

    const [book, setBook] = useState<LibraryBookDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadBook = useCallback(
        async (signal?: AbortSignal) => {
            setError("");
            try {
                const data = await libraryCatalogApi.getBookDetail(bookId, signal);
                setBook(data);
            } catch (err) {
                if (axios.isCancel(err)) return;
                setError(libraryErrorMessage(err));
            }
        },
        [bookId],
    );

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        loadBook(controller.signal).finally(() => setLoading(false));
        return () => controller.abort();
    }, [loadBook]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadBook();
        setRefreshing(false);
    }, [loadBook]);

    const copyText = (value: string, label: string) => {
        Clipboard.setString(value);
        const toast = createToast(`已复制${label}`, undefined, "success");
        toast.close(2000);
    };

    if (loading && !book) {
        return <LibraryStateView mode="loading" title="正在读取书目和馆藏…" />;
    }

    if (error && !book) {
        return (
            <LibraryStateView
                mode="error"
                title={error}
                onRetry={() => {
                    setLoading(true);
                    loadBook().finally(() => setLoading(false));
                }}
            />
        );
    }

    if (!book) {
        return <LibraryStateView mode="empty" title="未找到书目详情" />;
    }

    const holdings = book.holdings.map(copy => ({
        ...copy,
        statusMeta: holdingStatusMeta(copy.status),
    }));
    const availableCount = holdings.filter(item => item.statusMeta.tone === "available").length;
    const primaryCallNumber =
        book.holdings.find(h => h.callNumber.trim())?.callNumber.trim() ??
        book.fields.find(f => /索书号/.test(f.label))?.value.trim() ??
        "";

    return (
        <ScrollView
            contentContainerStyle={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
            <UnCard style={styles.card}>
                <Text style={[styles.title, {color: theme.colors.black}]}>{book.title}</Text>

                <View style={styles.pillRow}>
                    {holdings.length > 0 ? (
                        <>
                            <View
                                style={[
                                    styles.pill,
                                    {backgroundColor: Color(theme.colors.grey4).setAlpha(0.5).rgbaString},
                                ]}>
                                <Text style={[styles.pillText, {color: theme.colors.black}]}>
                                    馆藏 {holdings.length} 册
                                </Text>
                            </View>
                            <View
                                style={[
                                    styles.pill,
                                    {
                                        backgroundColor: Color(
                                            availableCount > 0 ? theme.colors.primary : theme.colors.warning,
                                        ).setAlpha(0.16).rgbaString,
                                    },
                                ]}>
                                <Text
                                    style={[
                                        styles.pillText,
                                        {
                                            color:
                                                availableCount > 0
                                                    ? theme.colors.primary
                                                    : theme.colors.warning,
                                        },
                                    ]}>
                                    {availableCount > 0 ? `可借 ${availableCount} 册` : "暂无在馆可借"}
                                </Text>
                            </View>
                        </>
                    ) : null}

                    {primaryCallNumber ? (
                        <UnPressable
                            style={[
                                styles.pill,
                                styles.copyPill,
                                {backgroundColor: Color(theme.colors.primary).setAlpha(0.12).rgbaString},
                            ]}
                            onPress={() => copyText(primaryCallNumber, "索书号")}>
                            <Text style={[styles.pillText, {color: theme.colors.primary}]}>
                                索书号 {primaryCallNumber}
                            </Text>
                            <Icon name="content-copy" size={13} color={theme.colors.primary} />
                        </UnPressable>
                    ) : null}
                </View>

                {book.fields.length > 0 ? (
                    <View style={styles.fieldList}>
                        {book.fields.map((field, index) => {
                            const copyable = COPYABLE_LABEL.test(field.label);
                            return (
                                <View
                                    key={`${field.label}-${index}`}
                                    style={[
                                        styles.fieldRow,
                                        index > 0 && {
                                            borderTopWidth: StyleSheet.hairlineWidth,
                                            borderTopColor: Color(theme.colors.grey3).setAlpha(0.3).rgbaString,
                                        },
                                    ]}>
                                    <Text style={[styles.fieldLabel, {color: theme.colors.grey2}]}>
                                        {field.label}
                                    </Text>
                                    <View style={styles.fieldValueWrap}>
                                        <Text
                                            selectable
                                            style={[styles.fieldValue, {color: theme.colors.black}]}>
                                            {field.value}
                                        </Text>
                                        {copyable ? (
                                            <UnPressable onPress={() => copyText(field.value, field.label)}>
                                                <Icon
                                                    name="content-copy"
                                                    size={15}
                                                    color={theme.colors.primary}
                                                />
                                            </UnPressable>
                                        ) : null}
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                ) : null}
            </UnCard>

            <UnCard style={styles.card}>
                <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>
                    馆藏复本（{holdings.length}）
                </Text>
                {holdings.length === 0 ? (
                    <Text style={[styles.emptyHolding, {color: theme.colors.grey2}]}>暂无馆藏复本信息</Text>
                ) : (
                    holdings.map((copy, index) => {
                        const statusColor =
                            copy.statusMeta.tone === "available"
                                ? theme.colors.primary
                                : copy.statusMeta.tone === "busy"
                                  ? theme.colors.warning
                                  : theme.colors.grey2;
                        return (
                            <View
                                key={`${copy.barcode || index}`}
                                style={[
                                    styles.holdingRow,
                                    index > 0 && {
                                        borderTopWidth: StyleSheet.hairlineWidth,
                                        borderTopColor: Color(theme.colors.grey3).setAlpha(0.3).rgbaString,
                                    },
                                ]}>
                                <View style={styles.holdingMain}>
                                    <Text style={[styles.holdingLocation, {color: theme.colors.black}]}>
                                        {copy.location || "未知馆藏地"}
                                    </Text>
                                    <View style={styles.holdingMetaRow}>
                                        {copy.callNumber ? (
                                            <UnPressable
                                                style={styles.inlineCopy}
                                                onPress={() => copyText(copy.callNumber, "索书号")}>
                                                <Text style={[styles.holdingMeta, {color: theme.colors.grey2}]}>
                                                    索书号：{copy.callNumber}
                                                </Text>
                                            </UnPressable>
                                        ) : null}
                                        {copy.barcode ? (
                                            <UnPressable
                                                style={styles.inlineCopy}
                                                onPress={() => copyText(copy.barcode, "条码")}>
                                                <Text style={[styles.holdingMeta, {color: theme.colors.grey2}]}>
                                                    条码：{copy.barcode}
                                                </Text>
                                            </UnPressable>
                                        ) : null}
                                    </View>
                                </View>
                                <View
                                    style={[
                                        styles.statusBadge,
                                        {backgroundColor: Color(statusColor).setAlpha(0.15).rgbaString},
                                    ]}>
                                    <Text style={[styles.statusText, {color: statusColor}]}>
                                        {copy.statusMeta.label}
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
    title: {
        fontSize: 18,
        fontWeight: "700",
        lineHeight: 25,
    },
    pillRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    pill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },
    copyPill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    pillText: {
        fontSize: 12,
        fontWeight: "600",
    },
    fieldList: {
        marginTop: 4,
    },
    fieldRow: {
        flexDirection: "row",
        paddingVertical: 8,
        gap: 10,
    },
    fieldLabel: {
        width: 82,
        fontSize: 13,
    },
    fieldValueWrap: {
        flex: 1,
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 8,
    },
    fieldValue: {
        flex: 1,
        fontSize: 13,
        lineHeight: 19,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    emptyHolding: {
        fontSize: 13,
        paddingVertical: 8,
    },
    holdingRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 10,
        gap: 10,
    },
    holdingMain: {
        flex: 1,
        gap: 4,
    },
    holdingLocation: {
        fontSize: 14,
        fontWeight: "600",
    },
    holdingMetaRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    inlineCopy: {
        paddingVertical: 1,
    },
    holdingMeta: {
        fontSize: 12,
    },
    statusBadge: {
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 999,
    },
    statusText: {
        fontSize: 12,
        fontWeight: "600",
    },
});
