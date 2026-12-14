import React, {useCallback, useEffect, useRef, useState} from "react";
import {ActivityIndicator, Modal, ScrollView, StyleSheet, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import axios from "axios";
import {Icon, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {LibraryApiError, libraryErrorMessage} from "../api/client.ts";
import {librarySeatApi} from "../api/seatWorkspaceApi.ts";
import type {SeatChoice, SeatReserveResult, SelectedSeatTarget} from "../api/types.ts";
import {SeatOptionChip} from "./workspace/SeatOptionChip.tsx";

interface TimeChoiceSectionProps {
    label: string;
    loading: boolean;
    loadingText: string;
    emptyText: string;
    choices: SeatChoice[];
    selected: string | null;
    onSelect: (value: string) => void;
    topGap?: boolean;
}

function TimeChoiceSection({
    label,
    loading,
    loadingText,
    emptyText,
    choices,
    selected,
    onSelect,
    topGap,
}: TimeChoiceSectionProps) {
    const {theme} = useTheme();
    return (
        <>
            <Text
                style={[
                    styles.stepLabel,
                    topGap && styles.secondStep,
                    {color: theme.colors.black},
                ]}>
                {label}
            </Text>
            {loading ? (
                <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text style={{color: theme.colors.grey2, fontSize: 12.5}}>{loadingText}</Text>
                </View>
            ) : choices.length === 0 ? (
                <Text style={[styles.emptyHint, {color: theme.colors.grey2}]}>{emptyText}</Text>
            ) : (
                <View style={styles.chipGrid}>
                    {choices.map(item => (
                        <SeatOptionChip
                            key={item.value}
                            label={item.label}
                            size="md"
                            active={selected === item.value}
                            onPress={() => onSelect(item.value)}
                        />
                    ))}
                </View>
            )}
        </>
    );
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
                if (controller.signal.aborted) return;
                if (startValue) {
                    setEndChoices(res.options);
                } else {
                    setStartChoices(res.options);
                    const loc = [res.building, res.room].filter(Boolean).join(" · ");
                    if (loc) setLocation(loc);
                }
            } catch (err) {
                if (axios.isCancel(err) || controller.signal.aborted) return;
                if (err instanceof LibraryApiError && err.isSessionExpired) {
                    onSessionExpired();
                    return;
                }
                setError(libraryErrorMessage(err));
            } finally {
                if (!controller.signal.aborted) setTimeLoading(false);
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
            setError(libraryErrorMessage(err));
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
                        <TimeChoiceSection
                            label="1. 选择开始时间"
                            loading={timeLoading && startChoices.length === 0}
                            loadingText="正在读取可预约开始时间…"
                            emptyText="暂无可用开始时段"
                            choices={startChoices}
                            selected={start}
                            onSelect={handleChooseStart}
                        />

                        {start ? (
                            <TimeChoiceSection
                                label="2. 选择结束时间"
                                loading={timeLoading}
                                loadingText="正在读取结束时间…"
                                emptyText="该开始时间暂无可选结束时段"
                                choices={endChoices}
                                selected={end}
                                onSelect={setEnd}
                                topGap
                            />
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
    actions: {
        flexDirection: "row",
        gap: 10,
    },
    actionBtn: {
        flex: 1,
    },
});
