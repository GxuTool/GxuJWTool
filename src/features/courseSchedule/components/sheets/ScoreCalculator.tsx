import {Flex, Icon, UnPressable, UnText} from "@/components/un-ui";
import {TextInput, View} from "react-native";
import {Dialog, useTheme} from "@rneui/themed";
import {parseNum, ScoreWeightItem} from "@/features/courseSchedule/components/sheets/ScoreAccountSheet.tsx";
import {Color} from "@/shared/color";
import {useState} from "react";

const fmt = (n: number) => String(Number(n.toFixed(2)));
const TARGET_PRESETS = ["60", "80", "90", "100"];

export const ScoreCalculator = ({items, onClose}: {items: ScoreWeightItem[]; onClose: () => void}) => {
    const {
        theme: {colors},
    } = useTheme();
    const [targetInput, setTargetInput] = useState("60");
    const [scores, setScores] = useState<Record<number, string>>({});

    const target = parseNum(targetInput, 100) ?? 60;
    const calcRows = items.map((item, idx) => ({
        ...item,
        idx,
        value: scores[idx] ?? "",
        score: parseNum(scores[idx] ?? "", 100),
    }));
    const missing = calcRows.filter(r => r.score === null);
    const invalid = missing.find(r => r.value.trim() !== "");
    const earned = calcRows.reduce((sum, r) => sum + (r.score ?? 0) * r.weight, 0) / 100;
    const remaining = Math.max(0, target - earned);
    const singleMissing = missing.length === 1 && missing[0].weight > 0 ? missing[0] : null;
    const required = singleMissing ? Math.ceil((remaining * 10000) / singleMissing.weight - 1e-9) / 100 : null;

    let calcTip: {
        icon:
            | "alert-circle-outline"
            | "check-circle-outline"
            | "alert-outline"
            | "information-outline"
            | "calculator-variant-outline";
        text: string;
        color: string;
    } | null = null;
    if (invalid) {
        calcTip = {icon: "alert-circle-outline", text: `${invalid.name}须在 0–100 之间`, color: colors.error};
    } else if (missing.length < calcRows.length && remaining < 1e-9) {
        calcTip = {
            icon: "check-circle-outline",
            text: `已计入 ${fmt(earned)} 分，达到目标 ${target} 分`,
            color: colors.success,
        };
    } else if (singleMissing && required !== null) {
        calcTip =
            required > 100
                ? {
                      icon: "alert-outline",
                      text: `${singleMissing.name}需 ${fmt(required)} 分，已不可能`,
                      color: colors.warning,
                  }
                : {
                      icon: "information-outline",
                      text: `${singleMissing.name}至少需 ${fmt(required)} 分`,
                      color: colors.primary,
                  };
    } else if (missing.length === 0) {
        calcTip = {
            icon: "calculator-variant-outline",
            text: `加权总分 ${fmt(earned)} 分 · 距目标差 ${fmt(remaining)} 分`,
            color: colors.primary,
        };
    }

    return (
        <Dialog
            isVisible
            onBackdropPress={onClose}
            overlayStyle={{
                width: "86%",
                maxWidth: 340,
                backgroundColor: colors.background,
                borderRadius: 16,
                padding: 18,
                gap: 14,
            }}>
            {/* 标题栏 */}
            <Flex inline justify="space-between" align="center">
                <UnText size={18} bold>
                    测算目标分
                </UnText>
                <UnPressable onPress={onClose} style={{padding: 4}}>
                    <Icon name="close" size={20} color={colors.grey2} />
                </UnPressable>
            </Flex>

            {/* 目标总分 */}
            <Flex
                inline
                justify="space-between"
                align="center"
                style={{
                    backgroundColor: colors.grey5,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                }}>
                <Flex inline gap={6} align="center">
                    <UnText size={13} color={colors.grey1}>
                        目标
                    </UnText>
                    {TARGET_PRESETS.map(preset => {
                        const active = targetInput.trim() === preset;
                        return (
                            <UnPressable
                                key={preset}
                                onPress={() => setTargetInput(preset)}
                                style={{
                                    paddingHorizontal: 8,
                                    paddingVertical: 3,
                                    borderRadius: 999,
                                    backgroundColor: active
                                        ? Color(colors.primary).setAlpha(0.14).rgbaString
                                        : colors.background,
                                }}>
                                <UnText size={12} bold={active} color={active ? colors.primary : colors.grey2}>
                                    {preset}
                                </UnText>
                            </UnPressable>
                        );
                    })}
                </Flex>
                <TextInput
                    value={targetInput}
                    onChangeText={setTargetInput}
                    inputMode="decimal"
                    selectTextOnFocus
                    underlineColorAndroid="transparent"
                    style={{
                        width: 64,
                        height: 44,
                        paddingHorizontal: 8,
                        paddingVertical: 0,
                        includeFontPadding: false,
                        borderRadius: 8,
                        backgroundColor: colors.background,
                        color: colors.primary,
                        fontSize: 15,
                        fontWeight: "700",
                        fontVariant: ["tabular-nums"],
                        textAlign: "right",
                    }}
                />
            </Flex>

            {/* 各构成项分数 */}
            <View style={{gap: 10}}>
                {calcRows.map(row => (
                    <Flex key={row.idx} inline justify="space-between" align="center" style={{minHeight: 40}}>
                        <UnText size={15} style={{flexShrink: 1}}>
                            {row.name}{" "}
                            <UnText size={13} color={colors.grey2}>
                                {`${row.weight} % ${row.score ? `× ${row.score} = ${(row.score * row.weight) / 100}` : ""}`}
                            </UnText>
                        </UnText>
                        <TextInput
                            value={row.value}
                            onChangeText={v => setScores(prev => ({...prev, [row.idx]: v}))}
                            inputMode="decimal"
                            underlineColorAndroid="transparent"
                            placeholder={row === singleMissing && required !== null ? `≥${fmt(required)}` : "分数"}
                            placeholderTextColor={colors.grey4}
                            style={{
                                width: 84,
                                height: 38,
                                paddingHorizontal: 10,
                                paddingVertical: 0,
                                includeFontPadding: false,
                                borderRadius: 10,
                                backgroundColor: colors.grey5,
                                borderWidth: row === invalid ? 1 : 0,
                                borderColor: colors.error,
                                color: colors.black,
                                fontSize: 15,
                                fontWeight: "600",
                                fontVariant: ["tabular-nums"],
                                textAlign: "right",
                            }}
                        />
                    </Flex>
                ))}
            </View>

            {/* 测算结果提示 */}
            {calcTip && (
                <Flex
                    inline
                    gap={8}
                    align="center"
                    style={{
                        backgroundColor: Color(calcTip.color).setAlpha(0.1).rgbaString,
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                    }}>
                    <Icon name={calcTip.icon} size={16} color={calcTip.color} />
                    <UnText size={13} bold color={calcTip.color} style={{flexShrink: 1}}>
                        {calcTip.text}
                    </UnText>
                </Flex>
            )}
        </Dialog>
    );
};
