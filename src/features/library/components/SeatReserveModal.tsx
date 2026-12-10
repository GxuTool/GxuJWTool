import React, {useCallback, useEffect, useRef, useState} from "react";
import {ActivityIndicator, Modal, ScrollView, StyleSheet, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import axios from "axios";
import {Icon, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {LibraryApiError} from "../api/client.ts";
import {librarySeatApi} from "../api/seatWorkspaceApi.ts";
import type {SeatBookView, SeatChoice, SeatItem, SeatReserveResult} from "../api/types.ts";

export interface SelectedSeatTarget {
    seat: SeatItem;
    date: string;
    view: SeatBookView;
}

interface SeatReserveModalProps {
    session: string;
    target: SelectedSeatTarget | null;
    onClose: () => void;
    onReserved: (result: SeatReserveResult) => void;
    onSessionExpired: () => void;
}

export function SeatReserveModal({
    session,
    target,
    onClose,
    onReserved,
    onSessionExpired,
}: SeatReserveModalProps) {
    const {theme} = useTheme();

    const [startChoices, setStartChoices] = useState<SeatChoice[]>([]);
    const [endChoices, setEndChoices] = useState<SeatChoice[]>([]);
    const [start, setStart] = useState<string | null>(null);
    const [end, setEnd] = useState<string | null>(null);
    const [location, setLocation] = useState("");
    const [timeLoading, setTimeLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const abortRef = useRef<AbortController | null>(null);

    const loadTimes = useCallback(
        async (currentTarget: SelectedSeatTarget, startValue?: string) => {
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;

            setError("");
            setTimeLoading(true);
            try {
                const res = await librarySeatApi.getTimes(
                    session,
                    {
                        seat: currentTarget.seat.id,
                        date: currentTarget.date,
                        view: currentTarget.view,
                        start: startValue,
                    },
                    controller.signal,
                );
                if (startValue) {
                    setEndChoices(res.options);
                } else {
                    setStartChoices(res.options);
                    const loc = [res.building, res.room].filter(Boolean).join(" · ");
                    if (loc) setLocation(loc);
                }
            } catch (err) {
                if (axios.isCancel(err)) return;
                if (err instanceof LibraryApiError && err.isSessionExpired) {
                    onSessionExpired();
                    return;
                }
                setError(err instanceof Error ? err.message : "读取可预约时段失败");
            } finally {
                setTimeLoading(false);
            }
        },
        [session, onSessionExpired],
    );

    useEffect(() => {
        if (!target) return;
        setLocation(target.seat.room);
        setStartChoices([]);
        setEndChoices([]);
        setStart(null);
        setEnd(null);
        setError("");
        loadTimes(target);
        return () => abortRef.current?.abort();
    }, [target, loadTimes]);

    const handleChooseStart = (value: string) => {
        if (!target) return;
        setStart(value);
        setEnd(null);
        setEndChoices([]);
        loadTimes(target, value);
    };

    const handleSubmit = async () => {
        if (!target || !start || !end || submitting) return;
        setSubmitting(true);
        setError("");
        try {
            const result = await librarySeatApi.reserve(session, {
                seat: target.seat.id,
                date: target.date,
                view: target.view,
                start,
                end,
            });
            onReserved(result);
        } catch (err) {
            if (err instanceof LibraryApiError && err.isSessionExpired) {
                onSessionExpired();
                return;
            }
            setError(err instanceof Error ? err.message : "提交预约失败");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            visible={Boolean(target)}
            transparent
            animationType="slide"
            onRequestClose={() => {
                if (!submitting) onClose();
            }}>
            <View style={styles.backdrop}>
                <View style={[styles.sheet, {backgroundColor: theme.colors.background}]}>
                    <View style={styles.sheetHead}>
                        <View style={styles.headText}>
                            <Text style={[styles.sheetTitle, {color: theme.colors.black}]}>
                                预约座位 {target?.seat.label}
                            </Text>
                            <Text style={[styles.sheetSub, {color: theme.colors.grey2}]}>
                                {[target?.date, location].filter(Boolean).join(" · ")}
                            </Text>
                        </View>
                        <UnPressable disabled={submitting} onPress={onClose}>
                            <Icon name="close" size={22} color={theme.colors.grey2} />
                        </UnPressable>
                    </View>

                    {error ? (
                        <View
                            style={[
                                styles.errorBox,
                                {backgroundColor: Color(theme.colors.error).setAlpha(0.12).rgbaString},
                            ]}>
                            <Text style={{color: theme.colors.error, fontSize: 12.5}}>{error}</Text>
                        </View>
                    ) : null}

                    <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
                        <Text style={[styles.stepLabel, {color: theme.colors.black}]}>1. 选择开始时间</Text>
                        {timeLoading && startChoices.length === 0 ? (
                            <View style={styles.loadingRow}>
                                <ActivityIndicator size="small" color={theme.colors.primary} />
                                <Text style={{color: theme.colors.grey2, fontSize: 12.5}}>
                                    正在读取可预约开始时间…
                                </Text>
                            </View>
                        ) : startChoices.length === 0 ? (
                            <Text style={[styles.emptyHint, {color: theme.colors.grey2}]}>
                                暂无可用开始时段
                            </Text>
                        ) : (
                            <View style={styles.chipGrid}>
                                {startChoices.map(item => {
                                    const active = start === item.value;
                                    return (
                                        <UnPressable
                                            key={item.value}
                                            style={[
                                                styles.timeChip,
                                                {
                                                    backgroundColor: active
                                                        ? theme.colors.primary
                                                        : Color(theme.colors.grey4).setAlpha(0.55).rgbaString,
                                                },
                                            ]}
                                            onPress={() => handleChooseStart(item.value)}>
                                            <Text
                                                style={{
                                                    fontSize: 12.5,
                                                    fontWeight: "600",
                                                    color: active ? "#fff" : theme.colors.black,
                                                }}>
                                                {item.label}
                                            </Text>
                                        </UnPressable>
                                    );
                                })}
                            </View>
                        )}

                        {start ? (
                            <>
                                <Text style={[styles.stepLabel, styles.secondStep, {color: theme.colors.black}]}>
                                    2. 选择结束时间
                                </Text>
                                {timeLoading ? (
                                    <View style={styles.loadingRow}>
                                        <ActivityIndicator size="small" color={theme.colors.primary} />
                                        <Text style={{color: theme.colors.grey2, fontSize: 12.5}}>
                                            正在读取结束时间…
                                        </Text>
                                    </View>
                                ) : endChoices.length === 0 ? (
                                    <Text style={[styles.emptyHint, {color: theme.colors.grey2}]}>
                                        该开始时间暂无可选结束时段
                                    </Text>
                                ) : (
                                    <View style={styles.chipGrid}>
                                        {endChoices.map(item => {
                                            const active = end === item.value;
                                            return (
                                                <UnPressable
                                                    key={item.value}
                                                    style={[
                                                        styles.timeChip,
                                                        {
                                                            backgroundColor: active
                                                                ? theme.colors.primary
                                                                : Color(theme.colors.grey4)
                                                                      .setAlpha(0.55)
                                                                      .rgbaString,
                                                        },
                                                    ]}
                                                    onPress={() => setEnd(item.value)}>
                                                    <Text
                                                        style={{
                                                            fontSize: 12.5,
                                                            fontWeight: "600",
                                                            color: active ? "#fff" : theme.colors.black,
                                                        }}>
                                                        {item.label}
                                                    </Text>
                                                </UnPressable>
                                            );
                                        })}
                                    </View>
                                )}
                            </>
                        ) : null}
                    </ScrollView>

                    <View style={styles.actions}>
                        <Button
                            title="取消"
                            type="outline"
                            radius="md"
                            disabled={submitting}
                            onPress={onClose}
                            containerStyle={styles.actionBtn}
                        />
                        <Button
                            title={submitting ? "提交中…" : "确认预约"}
                            radius="md"
                            loading={submitting}
                            disabled={!start || !end || submitting}
                            onPress={handleSubmit}
                            containerStyle={styles.actionBtn}
                        />
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.45)",
        justifyContent: "flex-end",
    },
    sheet: {
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        padding: 16,
        maxHeight: "82%",
        gap: 12,
    },
    sheetHead: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 10,
    },
    headText: {
        flex: 1,
        gap: 2,
    },
    sheetTitle: {
        fontSize: 16,
        fontWeight: "700",
    },
    sheetSub: {
        fontSize: 12.5,
    },
    errorBox: {
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
    },
    scrollArea: {
        maxHeight: 360,
    },
    scrollContent: {
        paddingBottom: 6,
        gap: 8,
    },
    stepLabel: {
        fontSize: 13.5,
        fontWeight: "600",
    },
    secondStep: {
        marginTop: 8,
    },
    loadingRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingVertical: 6,
    },
    emptyHint: {
        fontSize: 12.5,
        paddingVertical: 4,
    },
    chipGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    timeChip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 8,
    },
    actions: {
        flexDirection: "row",
        gap: 10,
    },
    actionBtn: {
        flex: 1,
    },
});
