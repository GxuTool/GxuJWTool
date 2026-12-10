import React from "react";
import {ScrollView, StyleSheet, TextInput, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {UnCard} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import type {SeatChoice, SeatView} from "../../api/types.ts";
import {WORKSPACE_FILTER_LABELS} from "../../hooks/useSeatWorkspace.ts";
import {SeatOptionChip} from "./SeatOptionChip.tsx";

interface SeatFilterCardProps {
    view: SeatView;
    filterKeys: string[];
    filtersConfig: Record<string, SeatChoice[]>;
    values: Record<string, string>;
    seatNumber: string;
    working: boolean;
    onSelectFilter: (key: string, value: string) => void;
    onChangeSeatNumber: (value: string) => void;
    onSearch: (byNumber: boolean) => void;
    onFindRooms: () => void;
}

export function SeatFilterCard({
    view,
    filterKeys,
    filtersConfig,
    values,
    seatNumber,
    working,
    onSelectFilter,
    onChangeSeatNumber,
    onSearch,
    onFindRooms,
}: SeatFilterCardProps) {
    const {theme} = useTheme();

    return (
        <UnCard style={styles.card}>
            {filterKeys.map(key => {
                const options = filtersConfig[key] ?? [];
                const current = values[key] ?? "";
                return (
                    <View key={key} style={styles.filterBlock}>
                        <Text style={[styles.filterLabel, {color: theme.colors.grey2}]}>
                            {WORKSPACE_FILTER_LABELS[key] ?? key}
                        </Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.optionRow}>
                            {options.map(opt => (
                                <SeatOptionChip
                                    key={`${key}-${opt.value}`}
                                    label={opt.label}
                                    active={current === opt.value}
                                    onPress={() => onSelectFilter(key, opt.value)}
                                />
                            ))}
                        </ScrollView>
                    </View>
                );
            })}

            {view === "self" ? (
                <View style={styles.selfActions}>
                    <View
                        style={[
                            styles.seatInputWrap,
                            {
                                borderColor: Color(theme.colors.grey3).setAlpha(0.5).rgbaString,
                                backgroundColor: Color(theme.colors.background)
                                    .setAlpha(0.7)
                                    .rgbaString,
                            },
                        ]}>
                        <TextInput
                            value={seatNumber}
                            onChangeText={onChangeSeatNumber}
                            placeholder="按座位号查找（可选）"
                            placeholderTextColor={theme.colors.grey3}
                            maxLength={24}
                            returnKeyType="search"
                            onSubmitEditing={() => onSearch(true)}
                            style={[styles.seatInput, {color: theme.colors.black}]}
                        />
                    </View>
                    <View style={styles.btnRow}>
                        <Button
                            title="按条件查询"
                            radius="md"
                            size="sm"
                            loading={working}
                            onPress={() => onSearch(false)}
                            containerStyle={styles.flexBtn}
                        />
                        <Button
                            title="按座位号找"
                            type="outline"
                            radius="md"
                            size="sm"
                            disabled={!seatNumber.trim() || working}
                            onPress={() => onSearch(true)}
                            containerStyle={styles.flexBtn}
                        />
                    </View>
                </View>
            ) : null}

            {view === "map" ? (
                <Button
                    title="查看该楼层房间"
                    radius="md"
                    size="sm"
                    loading={working}
                    onPress={onFindRooms}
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
    filterBlock: {
        gap: 6,
    },
    filterLabel: {
        fontSize: 12,
        fontWeight: "600",
    },
    optionRow: {
        gap: 6,
    },
    selfActions: {
        gap: 10,
        marginTop: 2,
    },
    seatInputWrap: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        height: 40,
        justifyContent: "center",
    },
    seatInput: {
        fontSize: 14,
        paddingVertical: 0,
    },
    btnRow: {
        flexDirection: "row",
        gap: 8,
    },
    flexBtn: {
        flex: 1,
    },
});
