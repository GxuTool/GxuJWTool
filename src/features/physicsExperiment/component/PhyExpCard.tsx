import {useTheme} from "@rneui/themed";
import {View} from "react-native";
import type {PhysicsExperiment} from "gxu-tool-adapters/physicsExperiment";
import {Flex, Icon, UnCard, UnText} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";

/** 展示一条实验课安排，已结束的安排使用淡色并标注状态。 */
export function PhyExpCard({item, isEnded}: {item: PhysicsExperiment[number]; isEnded: boolean}) {
    const {theme} = useTheme();
    const {background, black, primary} = theme.colors;
    const accent = isEnded ? Color.mix(black, background, 0.3).rgbaString : Color.mix(black, primary, 0.55).rgbaString;
    const tint = isEnded
        ? Color(black).setAlpha(0.08).rgbaString
        : Color(primary).setAlpha(theme.mode === "light" ? 0.12 : 0.2).rgbaString;
    const outline = Color(isEnded ? black : primary).setAlpha(isEnded ? 0.12 : 0.22).rgbaString;
    const date = item.date.trim() || "日期待定";
    const location = [...new Set([item.room.trim(), item.lab.trim()].filter(Boolean))].join(" · ");
    const participants = Number.isFinite(item.participants) && item.participants > 0 ? `${item.participants} 人` : "";
    const details = [
        {icon: "map-marker-outline", label: "地点", value: location},
        {icon: "account-outline", label: "教师", value: item.teacher.trim()},
        {icon: "account-group-outline", label: "人数", value: participants},
    ] as const;
    const Card = isEnded ? View : UnCard;

    return (
        <Card
            style={[
                {borderWidth: 1, borderColor: outline},
                isEnded && {
                    backgroundColor: Color.mix(background, black, 0.03).rgbaString,
                    borderRadius: 8,
                    padding: 8,
                },
            ]}>
            <Flex inline direction="column" align="stretch" gap={12} style={{padding: 6}}>
                <Flex inline gap={10}>
                    <Icon name="flask-outline" color={accent} size={23} accessible={false} />
                    <UnText accessibilityRole="header" size={17} weight="700" style={{flex: 1}}>
                        {item.experiment.trim() || "物理实验"}
                    </UnText>
                    {isEnded && (
                        <UnText
                            color={accent}
                            size={12}
                            weight="600"
                            style={{backgroundColor: tint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6}}>
                            已结束
                        </UnText>
                    )}
                </Flex>

                <Flex
                    inline
                    accessible
                    accessibilityLabel={`上课日期，${date}`}
                    gap={8}
                    style={{backgroundColor: tint, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8}}>
                    <Icon name="calendar-blank-outline" color={accent} size={17} accessible={false} />
                    <UnText size={14} weight="600" style={{flex: 1, fontVariant: ["tabular-nums"]}}>
                        {date}
                    </UnText>
                </Flex>

                {details.map(({icon, label, value}) =>
                    value ? (
                        <Flex
                            key={icon}
                            inline
                            accessible
                            accessibilityLabel={`${label}，${value}`}
                            align="flex-start"
                            gap={8}
                            style={{paddingHorizontal: 10}}>
                            <Icon name={icon} color={accent} size={17} accessible={false} />
                            <UnText size={14} style={{flex: 1}}>
                                {value}
                            </UnText>
                        </Flex>
                    ) : null,
                )}
            </Flex>
        </Card>
    );
}
