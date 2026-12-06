import {View} from "react-native";
import {useTheme} from "@rneui/themed";
import {useEffect, useState} from "react";
import {Flex, Icon, UnPressable, UnText} from "@/components/un-ui";
import {mmkv} from "@/store/mmkv";
import {WeightEditor} from "@/features/courseSchedule/components/sheets/WeightEditor.tsx";
import {ScoreCalculator} from "@/features/courseSchedule/components/sheets/ScoreCalculator.tsx";

export interface ScoreWeightItem {
    name: string;
    weight: number;
}

const DEFAULT_ITEMS: ScoreWeightItem[] = [{name: "期末成绩", weight: 100}];
export function parseNum(value: string, max = 100): number | null {
    const text = value.trim();
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text)) return null;
    const num = Number(text);
    return num >= 0 && num <= max ? num : null;
}

const storageKey = (courseKey: string) => `scoreWeights:${courseKey}`;

export const ScoreAccountSheet = ({courseKey = "default"}: {courseKey?: string}) => {
    const {
        theme: {colors},
    } = useTheme();
    const palette = [colors.primary, colors.secondary, colors.success, colors.warning, colors.grey2];

    const [saved, setSaved] = useState<ScoreWeightItem[] | undefined>(() =>
        mmkv.getObject<ScoreWeightItem[]>(storageKey(courseKey)),
    );

    const [editing, setEditing] = useState(false);
    const [calcOpen, setCalcOpen] = useState(false);

    useEffect(() => {
        setSaved(mmkv.getObject<ScoreWeightItem[]>(storageKey(courseKey)));
        setEditing(false);
    }, [courseKey]);

    const items = saved && saved.length > 0 ? saved : DEFAULT_ITEMS;
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);

    const startEdit = () => {
        setEditing(true);
    };

    return (
        <View style={{gap: 10, paddingTop: 6}}>
            {/* 标题栏 */}
            <Flex inline justify="space-between" align="center">
                <UnText size={20} bold>
                    成绩构成
                </UnText>

                {/*添头：折叠算分器 */}
                <UnPressable
                    onPress={() => setCalcOpen(v => !v)}
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        borderWidth: 0.5,
                        borderRadius: 16,
                        borderColor: colors.grey2,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                    }}>
                    <UnText size={14} color={colors.grey2}>
                        测算目标分
                    </UnText>
                </UnPressable>

                {!editing && (
                    <UnPressable
                        onPress={startEdit}
                        style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                            paddingVertical: 4,
                            paddingHorizontal: 6,
                        }}>
                        <Icon name="pencil-outline" size={14} color={colors.primary} />
                        <UnText size={14} bold color={colors.primary}>
                            {saved ? "编辑" : "记录"}
                        </UnText>
                    </UnPressable>
                )}
            </Flex>

            {/* 分段比例条 */}
            <View
                style={{
                    height: 8,
                    borderRadius: 4,
                    overflow: "hidden",
                    flexDirection: "row",
                    gap: 2,
                    backgroundColor: colors.grey5,
                    opacity: saved ? 1 : 0.45,
                }}>
                {totalWeight > 0 &&
                    items.map((item, idx) =>
                        item.weight > 0 ? (
                            <View
                                key={`${item.name}-${idx}`}
                                style={{
                                    flex: item.weight,
                                    backgroundColor: palette[idx % palette.length],
                                }}
                            />
                        ) : null,
                    )}
            </View>

            {/* 图例标签 */}
            <View style={{flexDirection: "row", flexWrap: "wrap", gap: 12}}>
                {items.map((item, idx) => (
                    <Flex key={`${item.name}-${idx}`} inline gap={5} align="center">
                        <View
                            style={{
                                width: 7,
                                height: 7,
                                borderRadius: 4,
                                backgroundColor: palette[idx % palette.length],
                            }}
                        />
                        <UnText size={13} color={saved ? colors.black : colors.grey2}>
                            {item.name} {item.weight}%
                        </UnText>
                    </Flex>
                ))}
            </View>

            {calcOpen && <ScoreCalculator items={items} onClose={() => setCalcOpen(false)} />}

            {editing && (
                /* 编辑态 */
                <WeightEditor
                    initialItems={items}
                    hasSaved={Boolean(saved)}
                    onSave={next => {
                        mmkv.set(storageKey(courseKey), next);
                        setSaved(next);
                        setEditing(false);
                    }}
                    onClear={() => {
                        mmkv.remove(storageKey(courseKey));
                        setSaved(undefined);
                        setEditing(false);
                    }}
                    onCancel={() => setEditing(false)}
                />
            )}
        </View>
    );
};
