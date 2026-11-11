import React, {useState} from "react";
import {Icon, UnText} from "@/components/un-ui";
import Flex from "@/components/un-ui/Flex.tsx";
import {useReschedules} from "../../hooks/detail/useReschedules";
import {useTheme} from "@rneui/themed";

/** 展示一个教学班的调课原因、说明和调整前后的时间。 */
export function CourseRescheduleDetails({classId}: {classId: string}) {
    const records = useReschedules(classId);
    const loaded = records !== null && records !== "error";
    const [currentRecord, setCurrentRecord] = useState<number>(0);

    return (
        <Flex
            inline
            direction="column"
            align="stretch"
            gap={6}
            style={{
                backgroundColor: "#FEF4ED",
                padding: 14,
                borderRadius: 20,
                borderWidth: 0.3,
                borderColor: "#C76315",
            }}>
            <Flex inline direction="row" gap={12} align="center">
                <Flex direction="row" gap={12} align="center">
                    <Icon name="calendar-alert" size={24} color="#C76315" />
                    <UnText size={22} bold color="#C76315" style={{flexShrink: 1}}>
                        调课通知
                    </UnText>
                </Flex>

                {records && records.length > 1 && (
                    <Flex inline direction="row" gap={4} align="center">
                        <Icon
                            size={24}
                            color="#C76315"
                            name="skip-previous"
                            onPress={() => setCurrentRecord(r => Math.max(0, r - 1))}
                        />
                        <UnText size={16} bold color="#C76315">
                            {currentRecord + 1} / {records.length}
                        </UnText>
                        <Icon
                            size={24}
                            color="#C76315"
                            name="skip-next"
                            onPress={() => setCurrentRecord(r => Math.min(records.length - 1, r + 1))}
                        />
                    </Flex>
                )}
            </Flex>

            {records === null && <UnText>正在加载调课记录…</UnText>}
            {records === "error" && <UnText>调课记录加载失败</UnText>}
            {loaded && records.length === 0 && <UnText>暂无调课记录</UnText>}
            {loaded && records[currentRecord] && <RescheduleCard record={records[currentRecord]} />}
        </Flex>
    );
}

// 调课记录卡片组件
function RescheduleCard({record}: {record: any}) {
    const {type, before, after, reason, reasonCategory} = record;
    const {theme} = useTheme();
    const isTimeSame = before.weeks === after.weeks && before.weekday === after.weekday;
    const isSectionsSame = before.sections === after.sections;
    const isTeacherSame = before.teacher === after.teacher;
    const isVenueSame = before.venueName === after.venueName;

    const renderRow = (iconName: string, text: string) => (
        <Flex inline direction="row" align="flex-start" gap={4}>
            <Icon name={iconName} size={18} />
            <UnText style={{flexShrink: 1}}>{text}</UnText>
        </Flex>
    );

    return (
        <Flex inline direction="column" align="stretch" gap={2}>
            <Flex inline direction="row" align="flex-start" gap={4}>
                <UnText
                    style={{
                        borderWidth: 0.5,
                        borderRadius: 20,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                    }}>
                    {type}
                </UnText>
                {reason && <UnText style={{flexShrink: 1}}>原因：{reason}</UnText>}
            </Flex>
            {reasonCategory && <UnText>类别：{reasonCategory}</UnText>}

            <Flex inline direction="row" gap={8} style={{marginTop: 8}}>
                {/* 原安排 */}
                <Flex
                    direction="column"
                    align="flex-start"
                    style={{
                        borderWidth: 0.5,
                        borderColor: theme.colors.grey4,
                        borderRadius: 20,
                        backgroundColor: theme.colors.grey5,
                        padding: 8,
                    }}
                    gap={2}>
                    <UnText
                        bold
                        style={{
                            paddingHorizontal: 4,
                            paddingVertical: 2,
                            backgroundColor: theme.colors.grey3,
                            borderRadius: 50,
                            color: theme.colors.white,
                            marginBottom: 4,
                        }}>
                        原安排
                    </UnText>
                    {!isTimeSame && renderRow("calendar", `第${before.weeks}·周${before.weekday}`)}
                    {!isSectionsSame && renderRow("clock-outline", before.sections)}
                    {!isTeacherSame && renderRow("account-outline", before.teacher)}
                    {!isVenueSame && renderRow("office-building-outline", before.venueName)}
                </Flex>

                <Icon name="arrow-right" size={24} color="#C76315" />

                {/* 现安排 */}
                <Flex
                    direction="column"
                    align="flex-start"
                    style={{
                        borderWidth: 0.5,
                        borderRadius: 20,
                        backgroundColor: "#FEEFE3",
                        padding: 8,
                        borderColor: "#F39F43",
                    }}
                    gap={2}>
                    <UnText
                        bold
                        style={{
                            paddingHorizontal: 4,
                            paddingVertical: 2,
                            backgroundColor: "#F39F43",
                            borderRadius: 50,
                            color: theme.colors.white,
                            marginBottom: 4,
                        }}>
                        现安排
                    </UnText>
                    {!isTimeSame && renderRow("calendar", `第${after.weeks}·周${after.weekday}`)}
                    {!isSectionsSame && renderRow("clock-outline", after.sections)}
                    {!isTeacherSame && renderRow("account-outline", after.teacher)}
                    {!isVenueSame && renderRow("office-building-outline", after.venueName)}
                </Flex>
            </Flex>
        </Flex>
    );
}
