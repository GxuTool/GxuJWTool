import React, {useState} from "react";
import {StyleSheet, TextInput, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import dayjs from "dayjs";
import {Icon, UnBottomSheet, UnPressable} from "@/components/un-ui";
import type {SeatChoice} from "../../api/types.ts";
import {LIBRARY_COLORS, WORKSPACE_FILTER_LABELS} from "../../utils/libraryHelpers.ts";
import {SeatOptionChip} from "./SeatOptionChip.tsx";

interface SeatSelfFilterFormProps {
    mode: "self" | "map";
    filtersConfig: Record<string, SeatChoice[]>;
    values: Record<string, string>;
    seatNumber?: string;
    working: boolean;
    onSelectFilter: (key: string, value: string) => void;
    onSeatNumberChange?: (value: string) => void;
    onSearch: () => void;
}

type DropdownFilterKey = "onDate" | "building" | "room" | "floor" | "startMin" | "endMin";
type ToggleFilterKey = "power" | "window";

interface FilterDropdownFieldProps {
    label: string;
    valueLabel: string;
    empty: boolean;
    onPress: () => void;
}

/**
 * 把“今/明”解析为馆方日期候选项值。
 * 入参：日期候选项、目标日期与快捷字样；出参：可直接写入 onDate 的值。
 * 注意：优先匹配真实候选项，匹配不到时才回退到 YYYY-MM-DD。
 */
function resolveDateChoice(options: SeatChoice[], target: dayjs.Dayjs, quickLabel: string): string {
    const targetDate = target.format("YYYY-MM-DD");
    const dateTokens = [
        targetDate,
        target.format("YYYYMMDD"),
        target.format("M月D日"),
        target.format("MM月DD日"),
        target.format("MM-DD"),
        target.format("M/D"),
        target.format("MM/DD"),
    ];
    return (
        options.find(option => {
            const parsed = dayjs(option.value);
            return (
                (parsed.isValid() && parsed.format("YYYY-MM-DD") === targetDate) ||
                dateTokens.some(token => `${option.value} ${option.label}`.includes(token))
            );
        })?.value ??
        options.find(option => option.label.includes(`${quickLabel}天`))?.value ??
        targetDate
    );
}

/**
 * 从接口候选项中找到电源/靠窗的肯定选项。
 * 入参：该条件的候选项；出参：可直接提交的肯定值，无有效值时返回空字符串。
 */
function pickToggleValue(options: SeatChoice[]): string {
    const available = options.filter(option => {
        const value = option.value.trim();
        return value && !/^(null|undefined|all)$/i.test(value) && !/(不限|全部|无要求)/.test(option.label);
    });
    const positive = available.find(option => {
        const value = option.value.trim();
        const negative = /(不|没|无|非|否|关闭)/.test(option.label) || /^(false|no|0|off)$/i.test(value);
        const affirmative = /(有|是|需要|靠窗|支持|可用)/.test(option.label) || /^(true|yes|1|on)$/i.test(value);
        return !negative && affirmative;
    });
    return (positive ?? available[0])?.value ?? "";
}

/** 自选座位下拉字段的统一外观与下拉箭头。 */
function FilterDropdownField({label, valueLabel, empty, onPress}: FilterDropdownFieldProps) {
    const {theme} = useTheme();
    return (
        <UnPressable
            accessibilityRole="button"
            accessibilityLabel={`${label}，${valueLabel}`}
            onPress={onPress}
            style={[styles.inlineInput, styles.field, {backgroundColor: LIBRARY_COLORS.inputBackground}]}>
            <Text style={[styles.fieldLabel, {color: theme.colors.grey2}]}>{label}</Text>
            <Text
                numberOfLines={1}
                style={[styles.fieldValue, {color: empty ? theme.colors.grey3 : theme.colors.black}]}>
                {valueLabel}
            </Text>
            <Icon name="chevron-down" size={17} color={theme.colors.grey3} />
        </UnPressable>
    );
}

/**
 * 座位预约条件表单。
 * 作用：自选座位展示完整条件；布局选座复用同一视觉和日期/场馆逻辑，只保留日期、场馆、楼层。
 * 注意：其他页签不要扩展此组件，避免把不同业务流程塞进同一份表单。
 */
export function SeatSelfFilterForm({
    mode,
    filtersConfig,
    values,
    seatNumber = "",
    working,
    onSelectFilter,
    onSeatNumberChange,
    onSearch,
}: SeatSelfFilterFormProps) {
    const {theme} = useTheme();
    const isSelf = mode === "self";
    const secondaryKey: DropdownFilterKey = isSelf ? "room" : "floor";
    const [activeKey, setActiveKey] = useState<DropdownFilterKey | null>(null);
    const [sheetKey, setSheetKey] = useState<DropdownFilterKey>("onDate");

    const activeLabel = WORKSPACE_FILTER_LABELS[sheetKey] ?? sheetKey;
    const activeOptions = filtersConfig[sheetKey] ?? [];
    const activeValue = values[sheetKey] ?? "";
    const emptyOptionText = sheetKey === secondaryKey && !values.building ? "请先选择场馆" : "暂无可选项";
    const today = dayjs();
    const quickDates = [
        {
            label: "今",
            value: resolveDateChoice(filtersConfig.onDate ?? [], today, "今"),
        },
        {
            label: "明",
            value: resolveDateChoice(filtersConfig.onDate ?? [], today.add(1, "day"), "明"),
        },
    ];
    const powerValue = pickToggleValue(filtersConfig.power ?? []);
    const windowValue = pickToggleValue(filtersConfig.window ?? []);

    const dropdownValue = (key: DropdownFilterKey) => {
        const current = values[key] ?? "";
        const selected = (filtersConfig[key] ?? []).find(option => option.value === current);
        return {
            valueLabel: selected?.label ?? (current || "请选择"),
            empty: !current,
        };
    };
    const dateValue = dropdownValue("onDate");
    const buildingValue = dropdownValue("building");
    const secondaryValue = dropdownValue(secondaryKey);
    const startValue = dropdownValue("startMin");
    const endValue = dropdownValue("endMin");

    const closeOptions = () => setActiveKey(null);
    const openOptions = (key: DropdownFilterKey) => {
        setSheetKey(key);
        setActiveKey(key);
    };
    const toggleTag = (key: ToggleFilterKey, affirmativeValue: string) => {
        if (values[key]) {
            onSelectFilter(key, "");
            return;
        }
        if (affirmativeValue) onSelectFilter(key, affirmativeValue);
    };

    return (
        <>
            <View style={styles.card}>
                <View style={styles.formRows}>
                    <View style={[styles.inlineInput, {backgroundColor: LIBRARY_COLORS.inputBackground}]}>
                        <UnPressable
                            accessibilityRole="button"
                            accessibilityLabel={`日期，${dateValue.valueLabel}`}
                            style={styles.dateSelectArea}
                            onPress={() => openOptions("onDate")}>
                            <Text style={[styles.fieldLabel, {color: theme.colors.grey2}]}>日期</Text>
                            <Text
                                numberOfLines={1}
                                style={[
                                    styles.fieldValue,
                                    {
                                        color: dateValue.empty ? theme.colors.grey3 : theme.colors.black,
                                    },
                                ]}>
                                {dateValue.valueLabel}
                            </Text>
                            <Icon name="chevron-down" size={17} color={theme.colors.grey3} />
                        </UnPressable>
                        <View style={styles.dateQuickRow}>
                            {quickDates.map(choice => (
                                <SeatOptionChip
                                    key={choice.label}
                                    label={choice.label}
                                    compact
                                    active={values.onDate === choice.value}
                                    onPress={() => onSelectFilter("onDate", choice.value)}
                                />
                            ))}
                        </View>
                    </View>

                    <View style={styles.twoColumnRow}>
                        <FilterDropdownField label="场馆" {...buildingValue} onPress={() => openOptions("building")} />
                        <FilterDropdownField
                            label={isSelf ? "房间" : "楼层"}
                            {...secondaryValue}
                            onPress={() => openOptions(secondaryKey)}
                        />
                    </View>

                    {isSelf ? (
                        <>
                            <View style={styles.twoColumnRow}>
                                <FilterDropdownField
                                    label="开始时间"
                                    {...startValue}
                                    onPress={() => openOptions("startMin")}
                                />
                                <FilterDropdownField
                                    label="结束时间"
                                    {...endValue}
                                    onPress={() => openOptions("endMin")}
                                />
                            </View>

                            <View style={styles.toggleRow}>
                                <SeatOptionChip
                                    label="电源"
                                    active={Boolean(values.power)}
                                    disabled={!values.power && !powerValue}
                                    onPress={() => toggleTag("power", powerValue)}
                                />
                                <SeatOptionChip
                                    label="靠窗"
                                    active={Boolean(values.window)}
                                    disabled={!values.window && !windowValue}
                                    onPress={() => toggleTag("window", windowValue)}
                                />
                            </View>
                        </>
                    ) : null}
                </View>

                {isSelf ? (
                    <View style={[styles.inlineInput, {backgroundColor: LIBRARY_COLORS.inputBackground}]}>
                        <Text style={[styles.fieldLabel, {color: theme.colors.grey2}]}>座位号（可选）</Text>
                        <TextInput
                            value={seatNumber}
                            onChangeText={value => onSeatNumberChange?.(value)}
                            placeholder="输入座位号"
                            placeholderTextColor={theme.colors.grey3}
                            maxLength={24}
                            returnKeyType="search"
                            onSubmitEditing={onSearch}
                            style={[styles.seatInput, {color: theme.colors.black}]}
                        />
                    </View>
                ) : null}

                <Button
                    title={isSelf ? "查询座位" : "查询房间"}
                    radius="md"
                    size="md"
                    loading={working}
                    disabled={working}
                    onPress={onSearch}
                    containerStyle={styles.submitButton}
                    buttonStyle={styles.submitButtonInner}
                />
            </View>

            <UnBottomSheet
                isVisible={Boolean(activeKey)}
                onBackdropPress={closeOptions}
                useDefaultContainer={false}
                containerStyle={[styles.sheet, {backgroundColor: LIBRARY_COLORS.cardBackground}]}
                scrollViewProps={{
                    style: styles.sheetScroll,
                    contentContainerStyle: styles.sheetContent,
                    showsVerticalScrollIndicator: false,
                }}>
                <View style={styles.sheetHead}>
                    <Text style={[styles.sheetTitle, {color: theme.colors.black}]}>{activeLabel}</Text>
                    <UnPressable
                        accessibilityRole="button"
                        accessibilityLabel="关闭"
                        hitSlop={10}
                        onPress={closeOptions}>
                        <Icon name="close" size={22} color={theme.colors.grey2} />
                    </UnPressable>
                </View>

                {activeOptions.length === 0 ? (
                    <Text style={[styles.emptyText, {color: theme.colors.grey2}]}>{emptyOptionText}</Text>
                ) : (
                    <View style={styles.optionList}>
                        {activeOptions.map(option => (
                            <SeatOptionChip
                                key={option.value}
                                label={option.label}
                                size="md"
                                active={option.value === activeValue}
                                onPress={() => {
                                    onSelectFilter(sheetKey, option.value);
                                    closeOptions();
                                }}
                            />
                        ))}
                    </View>
                )}
            </UnBottomSheet>
        </>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        padding: 14,
        gap: 12,
        backgroundColor: LIBRARY_COLORS.cardBackground,
    },
    formRows: {
        gap: 10,
    },
    twoColumnRow: {
        flexDirection: "row",
        alignItems: "stretch",
        gap: 8,
    },
    toggleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingLeft: 2,
    },
    inlineInput: {
        height: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderRadius: 10,
        paddingHorizontal: 12,
    },
    field: {
        flex: 1,
        minWidth: 0,
    },
    dateSelectArea: {
        flex: 1,
        minWidth: 0,
        height: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    dateQuickRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    fieldLabel: {
        fontSize: 12,
        fontWeight: "500",
    },
    fieldValue: {
        flex: 1,
        minWidth: 0,
        textAlign: "right",
        fontSize: 13.5,
        fontWeight: "600",
    },
    seatInput: {
        flex: 1,
        minWidth: 0,
        textAlign: "right",
        fontSize: 13.5,
        fontWeight: "600",
        paddingVertical: 0,
    },
    submitButton: {
        width: "100%",
    },
    submitButtonInner: {
        height: 48,
        borderRadius: 12,
    },
    sheet: {
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 18,
        gap: 10,
    },
    sheetScroll: {
        maxHeight: 420,
    },
    sheetContent: {
        paddingBottom: 2,
    },
    sheetHead: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
    },
    sheetTitle: {
        fontSize: 16,
        fontWeight: "700",
    },
    optionList: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        paddingBottom: 2,
    },
    emptyText: {
        fontSize: 13,
        paddingVertical: 18,
        textAlign: "center",
    },
});
