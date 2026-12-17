import React, {useMemo} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {UnCard} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {classifySeatRecord, type RecordStatusTone} from "../../utils/libraryHelpers.ts";

interface SeatRecordListCardProps {
    title: string;
    records: string[][];
    cancelIds?: (string | null)[];
    cancellingId?: string | null;
    hasMore: boolean;
    working: boolean;
    onLoadMore: () => void;
    onCancel?: (id: string) => void;
}

export function SeatRecordListCard({
    title,
    records,
    cancelIds,
    cancellingId,
    hasMore,
    working,
    onLoadMore,
    onCancel,
}: SeatRecordListCardProps) {
    const {theme} = useTheme();
    const structured = useMemo(() => records.map(classifySeatRecord), [records]);
    const loadingMore = working && !cancellingId;

    const confirmCancel = (id: string, label: string) => {
        Alert.alert("取消预约", `确定取消「${label}」的座位预约吗？`, [
            {text: "再想想", style: "cancel"},
            {text: "确定取消", style: "destructive", onPress: () => onCancel?.(id)},
        ]);
    };

    const toneColor = (tone: RecordStatusTone) => {
        switch (tone) {
            case "error":
                return theme.colors.error;
            case "active":
                return theme.colors.primary;
            case "success":
                return theme.colors.success;
            case "warn":
                return theme.colors.warning;
            default:
                return theme.colors.grey2;
        }
    };

    return (
        <UnCard style={styles.card}>
            <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>
                {title}（{structured.length}）
            </Text>

            {structured.length === 0 ? (
                <Text style={[styles.emptyText, {color: theme.colors.grey2}]}>暂无记录</Text>
            ) : (
                structured.map((rec, idx) => {
                    const color = toneColor(rec.tone);
                    const cancelId = cancelIds?.[idx] ?? null;
                    const isCancelling = Boolean(cancelId && cancellingId === cancelId);
                    return (
                        <View
                            key={`rec-${idx}`}
                            style={[
                                styles.recordRow,
                                idx > 0 && {
                                    borderTopWidth: StyleSheet.hairlineWidth,
                                    borderTopColor: Color(theme.colors.grey3)
                                        .setAlpha(0.3)
                                        .rgbaString,
                                },
                            ]}>
                            <View style={styles.recordHead}>
                                <Text style={[styles.recordTitle, {color: theme.colors.black}]}>
                                    {rec.title}
                                </Text>
                                {rec.status ? (
                                    <View
                                        style={[
                                            styles.statusPill,
                                            {backgroundColor: Color(color).setAlpha(0.15).rgbaString},
                                        ]}>
                                        <Text
                                            style={{
                                                fontSize: 11.5,
                                                fontWeight: "600",
                                                color,
                                            }}>
                                            {rec.status}
                                        </Text>
                                    </View>
                                ) : null}
                            </View>
                            {rec.meta.map((line, mIdx) => (
                                <Text
                                    key={`meta-${mIdx}`}
                                    style={[styles.recordMeta, {color: theme.colors.grey2}]}>
                                    {line}
                                </Text>
                            ))}
                            {cancelId && onCancel ? (
                                <View style={styles.recordActions}>
                                    <Button
                                        title={isCancelling ? "取消中…" : "取消预约"}
                                        type="outline"
                                        size="sm"
                                        radius="md"
                                        color="error"
                                        loading={isCancelling}
                                        disabled={working}
                                        onPress={() => confirmCancel(cancelId, rec.title)}
                                        buttonStyle={[
                                            styles.cancelBtn,
                                            {borderColor: theme.colors.error},
                                        ]}
                                        titleStyle={[
                                            styles.cancelBtnTitle,
                                            {color: theme.colors.error},
                                        ]}
                                        loadingProps={{color: theme.colors.error}}
                                    />
                                </View>
                            ) : null}
                        </View>
                    );
                })
            )}

            {hasMore ? (
                <Button
                    title={loadingMore ? "加载中…" : "加载更多记录"}
                    type="outline"
                    size="sm"
                    radius="md"
                    loading={loadingMore}
                    disabled={working}
                    onPress={onLoadMore}
                />
            ) : null}
        </UnCard>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    emptyText: {
        fontSize: 13,
        paddingVertical: 8,
    },
    recordRow: {
        paddingVertical: 10,
        gap: 4,
    },
    recordHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    recordTitle: {
        flex: 1,
        fontSize: 14,
        fontWeight: "600",
    },
    statusPill: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
    recordMeta: {
        fontSize: 12,
        lineHeight: 17,
    },
    recordActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        marginTop: 6,
    },
    cancelBtn: {
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    cancelBtnTitle: {
        fontSize: 12,
        fontWeight: "600",
    },
});
