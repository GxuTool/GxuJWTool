import {Dialog, useTheme} from "@rneui/themed";
import {parseNum, ScoreWeightItem} from "@/features/courseSchedule/components/sheets/ScoreAccountSheet.tsx";
import {useState} from "react";
import {Keyboard, StyleSheet, TextInput, View} from "react-native";
import {Flex, Icon, UnPressable, UnText} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";

interface WeightEditor {
    initialItems: ScoreWeightItem[];
    hasSaved: boolean;
    onSave: (items: ScoreWeightItem[]) => void;
    onClear: () => void;
    onCancel: () => void;
}

interface DraftWeightItem {
    name: string;
    weight: string;
}

const TEMPLATES: Array<{label: string; items: ScoreWeightItem[]}> = [
    {
        label: "3 | 7",
        items: [
            {name: "平时分", weight: 30},
            {name: "期末成绩", weight: 70},
        ],
    },
    {
        label: "4 | 6",
        items: [
            {name: "平时分", weight: 40},
            {name: "期末成绩", weight: 60},
        ],
    },
    {
        label: "3 | 2 | 5",
        items: [
            {name: "平时分", weight: 30},
            {name: "实验", weight: 20},
            {name: "期末成绩", weight: 50},
        ],
    },
];

const fmt = (n: number) => String(Number(n.toFixed(2)));

export function WeightEditor({initialItems, hasSaved, onSave, onClear, onCancel}: WeightEditor) {
    const {
        theme: {colors},
    } = useTheme();
    const [draft, setDraft] = useState<DraftWeightItem[]>(() =>
        initialItems.map(item => ({name: item.name, weight: String(item.weight)})),
    );

    const draftTotal = draft.reduce((sum, item) => sum + (parseNum(item.weight, 100) ?? 0), 0);
    const draftValid = draft.some(item => (parseNum(item.weight, 100) ?? 0) > 0);

    const moveItem = (from: number, to: number) => {
        setDraft(prev => {
            const next = [...prev];
            [next[from], next[to]] = [next[to], next[from]];
            return next;
        });
    };

    const handleSave = () => {
        const cleaned = draft
            .map((item, idx) => ({
                name: item.name.trim() || `项目 ${idx + 1}`,
                weight: parseNum(item.weight, 100) ?? 0,
            }))
            .filter(item => item.weight > 0);
        if (cleaned.length === 0) return;
        Keyboard.dismiss();
        onSave(cleaned);
    };

    return (
        <Dialog style={{gap: 10, backgroundColor: colors.grey5, borderRadius: 12, padding: 12}}>
            <UnText size={16} style={{paddingBottom: 12}}>
                编辑成绩构成比例
            </UnText>
            <Flex inline gap={8} align="center" style={{flexWrap: "wrap", marginBottom: 8}}>
                <UnText size={12} color={colors.grey2}>
                    常用
                </UnText>
                {TEMPLATES.map(tpl => (
                    <UnPressable
                        key={tpl.label}
                        onPress={() => setDraft(tpl.items.map(i => ({name: i.name, weight: String(i.weight)})))}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 999,
                            backgroundColor: colors.background,
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: colors.divider,
                        }}>
                        <UnText size={12} color={colors.grey1}>
                            {tpl.label}
                        </UnText>
                    </UnPressable>
                ))}
            </Flex>

            {/* 构成项列表 */}
            {draft.map((item, idx) => (
                <Flex key={item.name} inline gap={8} align="center">
                    <TextInput
                        value={item.name}
                        aria-disabled={item.name === "期末成绩"}
                        onChangeText={v => setDraft(prev => prev.map((it, i) => (i === idx ? {...it, name: v} : it)))}
                        placeholder={`项目 ${idx + 1}`}
                        placeholderTextColor={colors.grey2}
                        underlineColorAndroid="transparent"
                        style={{
                            flex: 1,
                            height: 42,
                            paddingRight: 10,
                            backgroundColor: colors.background,
                            color: colors.black,
                            fontSize: 16,
                        }}
                    />
                    <Flex
                        inline
                        gap={2}
                        align="center"
                        style={{
                            width: 72,
                            height: 48,
                            paddingHorizontal: 8,
                            backgroundColor: colors.background,
                        }}>
                        <TextInput
                            value={item.weight}
                            onChangeText={v =>
                                setDraft(prev => prev.map((it, i) => (i === idx ? {...it, weight: v} : it)))
                            }
                            inputMode="decimal"
                            placeholder="0"
                            placeholderTextColor={colors.grey3}
                            underlineColorAndroid="transparent"
                            style={{
                                flex: 1,
                                paddingVertical: 0,
                                includeFontPadding: false,
                                color: colors.black,
                                fontSize: 16,
                                height: 48,
                                fontWeight: "600",
                                textAlign: "right",
                            }}
                        />
                        <UnText size={14} color={colors.grey2} style={{includeFontPadding: false}}>
                            %
                        </UnText>
                    </Flex>
                    <UnPressable
                        onPress={() => moveItem(idx, idx - 1)}
                        disabled={draft.length <= 1 || idx === 0}
                        style={{padding: 2, opacity: draft.length <= 1 || idx === 0 ? 0.25 : 1}}>
                        <Icon name="arrow-up" size={16} color={colors.grey2} />
                    </UnPressable>
                    <UnPressable
                        onPress={() => moveItem(idx, idx + 1)}
                        disabled={draft.length <= 1 || idx + 1 === draft.length}
                        style={{padding: 2, opacity: draft.length <= 1 || idx + 1 === draft.length ? 0.25 : 1}}>
                        <Icon name="arrow-down" size={16} color={colors.grey2} />
                    </UnPressable>
                    <UnPressable
                        onPress={() => setDraft(prev => prev.filter((_, i) => i !== idx))}
                        disabled={draft.length <= 1 || item.name === "期末成绩"}
                        style={{padding: 4, opacity: draft.length <= 1 || item.name === "期末成绩" ? 0.25 : 1}}>
                        <Icon name="close" size={16} color={colors.grey2} />
                    </UnPressable>
                </Flex>
            ))}

            {/* 添加与合计 */}
            <Flex inline justify="space-between" align="center" style={{paddingTop: 2}}>
                {!draft.some(d => d.name === "") ? (
                    <UnPressable
                        onPress={() => setDraft(prev => [...prev, {name: "", weight: ""}])}
                        style={{flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4}}>
                        <Icon name="plus" size={15} color={colors.primary} />
                        <UnText size={13} color={colors.primary}>
                            添加一项
                        </UnText>
                    </UnPressable>
                ) : (
                    <View />
                )}
                <UnText size={12} bold color={Math.abs(draftTotal - 100) < 1e-6 ? colors.success : colors.warning}>
                    合计 {fmt(draftTotal)}%
                </UnText>
            </Flex>

            {/* 取消或保存 */}
            <Flex inline justify="flex-end" gap={8} style={{paddingTop: 4}}>
                {hasSaved && (
                    <UnPressable
                        onPress={onClear}
                        style={{
                            paddingHorizontal: 12,
                            paddingVertical: 7,
                            borderRadius: 8,
                        }}>
                        <UnText size={13} color={colors.grey2}>
                            清空记录
                        </UnText>
                    </UnPressable>
                )}
                <UnPressable onPress={onCancel} style={{paddingVertical: 4, paddingHorizontal: 6}}>
                    <UnText size={13} color={colors.grey2}>
                        取消
                    </UnText>
                </UnPressable>
                <UnPressable
                    onPress={handleSave}
                    disabled={!draftValid}
                    style={{
                        paddingHorizontal: 20,
                        paddingVertical: 7,
                        borderRadius: 8,
                        backgroundColor: draftValid ? colors.primary : Color(colors.primary).setAlpha(0.35).rgbaString,
                    }}>
                    <UnText size={13} bold color={colors.white}>
                        保存
                    </UnText>
                </UnPressable>
            </Flex>
        </Dialog>
    );
}
