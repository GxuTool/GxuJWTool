import {ScrollView, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {Color} from "@/shared/color.ts";
import {type NavigationProp, type ParamListBase, useNavigation} from "@react-navigation/native";
import {Icon} from "@/components/un-ui/Icon.tsx";
import React, {useEffect, useMemo, useState} from "react";
import {Flex, UnCard, UnPressable} from "@/components/un-ui";
import {useUserConfig} from "@/hooks/useUserConfig.ts";
import {mmkv} from "@/store/mmkv.ts";

type ToolboxItem = {
    label: string;
    icon?: React.ReactNode;
    type?: "navigation";
    navigation: string;
};

const iconSize = 25;

const toolList = [
    {
        title: "课表与实践",
        data: [
            {
                label: "个人课表",
                icon: <Icon name="calendar-month" size={iconSize} />,
                type: "navigation",
                navigation: "courseScheduleQuery",
            },
            {
                label: "班级课表",
                icon: <Icon name="calendar-month-outline" size={iconSize} />,
                type: "navigation",
                navigation: "classCourseSchedule",
            },
            {
                label: "导出课表",
                icon: <Icon name="file-export-outline" size={iconSize} />,
                type: "navigation",
                navigation: "ExportScheduleScreen",
            },
            {
                label: "物理实验",
                icon: <Icon name="flask" size={iconSize} />,
                type: "navigation",
                navigation: "phyExpScreen",
            },
            // {
            //     label: "金工实训",
            //     icon: <Icon name="tools" size={iconSize} />,
            //     type: "navigation",
            //     navigation: "engTrainingScheduleScreen",
            // },
            // {
            //     label: "调课信息",
            //     icon: <Icon name="clock-star-four-points-outline" size={iconSize} />,
            //     type: "navigation",
            //     navigation: "reschedulingNews",
            // },
            // {
            //     label: "调休信息",
            //     icon: <Icon name="calendar-clock" size={iconSize} />,
            //     type: "navigation",
            //     navigation: "timeShiftScreen",
            // },

            {
                label: "全校实时课表",
                icon: <Icon name="calendar-search" size={iconSize} />,
                type: "navigation",
                navigation: "FullCourseScreen",
            },
        ],
    },
    {
        title: "学业与成绩",
        data: [
            {
                label: "考试场地",
                icon: <Icon name="information-box-outline" size={iconSize} />,
                type: "navigation",
                navigation: "examInfo",
            },
            {
                label: "考试成绩",
                icon: <Icon name="chart-box" size={iconSize} />,
                type: "navigation",
                navigation: "examScore",
            },
            {
                label: "考勤信息",
                icon: <Icon name="clock" size={iconSize} />,
                type: "navigation",
                navigation: "AttendanceScreen",
            },
            {
                label: "校选课查漏",
                icon: <Icon name="archive-check-outline" size={iconSize} />,
                type: "navigation",
                navigation: "ElectiveStrategy",
            },
            {
                label: "期末评价",
                icon: <Icon name="invoice-text-edit" size={iconSize} />,
                type: "navigation",
                navigation: "EvaluationOverview",
            },
            // {
            //     label: "选课课程列表",
            //     icon: <Icon name="list-box" size={iconSize} />,
            //     type: "navigation",
            //     navigation: "courseSelectionList",
            // },
            // {
            //     label: "自主选课",
            //     icon: <Icon name="barschart" size={iconSize} />,
            //     navigation: "SelfSelectedCourse",
            // },
        ],
    },
    {
        title: "校园与空间",
        data: [
            {
                label: "教师信息",
                icon: <Icon type="material" name="account-search-outline" size={iconSize} />,
                type: "navigation",
                navigation: "TeacherInfo",
            },
            {
                label: "图书馆",
                icon: <Icon name="library" size={iconSize} />,
                type: "navigation",
                navigation: "LibraryHome",
            },
            {
                label: "校园导航",
                icon: <Icon name="map" size={iconSize} />,
                type: "navigation",
                navigation: "PositionListScreen",
            },
            {
                label: "空闲教室",
                icon: <Icon name="door-open" size={iconSize} />,
                type: "navigation",
                navigation: "emptyClassroom",
            },
            {
                label: "教学楼图",
                icon: <Icon name="city-variant" size={iconSize} />,
                type: "navigation",
                navigation: "TeachBuildingListScreen",
            },
        ],
    },

    {
        title: "校历与效率",
        data: [
            {
                label: "待办事项",
                icon: <Icon name="checkbox-marked-circle-outline" size={iconSize} />,
                type: "navigation",
                navigation: "TodoHome",
            },
            {
                label: "文件系统",
                icon: <Icon name={"file-document"} size={iconSize} />,
                type: "navigation",
                navigation: "MainScreen",
            },
            {
                label: "法定节假日",
                icon: <Icon name="bed" size={iconSize} />,
                type: "navigation",
                navigation: "HolidayScreen",
            },
        ],
    },
    // {
    //     title: "其他",
    //     data: [
    //         // {
    //         //     label: "测试页",
    //         //     icon: <Icon name="database-eye" size={iconSize} />,
    //         //     type: "navigation",
    //         //     navigation: "TestPage",
    //         // },
    //         // {
    //         //     label: "小部件预览",
    //         //     icon: <Icon name="widgets" size={iconSize} />,
    //         //     type: "navigation",
    //         //     navigation: "WidgetPreviewScreen",
    //         // },
    //         // {
    //         //     label: "校园网充值",
    //         //     icon: <Icon name="wifi" size={iconSize} />,
    //         //     type: "callback",
    //         //     onClick: () => {
    //         //         openInWeb("校园网充值", {
    //         //             uri: "https://xywjf.gxu.edu.cn/WebPay/toRecharge",
    //         //         });
    //         //     },
    //         // },
    //     ],
    // },
] as {
    title: string;
    data: ToolboxItem[];
}[];

export function ToolboxIndex() {
    const navigation = useNavigation<NavigationProp<ParamListBase>>();
    const {theme} = useTheme();
    const {store} = useUserConfig();
    const bgOpacity = store(s => s.theme.bgOpacity);

    const loadRecentIds = () => {
        const raw = mmkv.getObject<unknown>("tool:recent:ids");
        if (!Array.isArray(raw)) return [];
        return raw.filter(v => typeof v === "string").slice(0, 4);
    };

    const [recentIds, setRecentIds] = useState(loadRecentIds);

    const recentTools = useMemo(() => {
        const map = new Map<string, ToolboxItem>();
        for (const section of toolList) {
            for (const item of section.data) {
                map.set(item.navigation, item);
            }
        }
        return recentIds.map(id => map.get(id)).filter((x): x is ToolboxItem => Boolean(x));
    }, [recentIds]);

    const style = StyleSheet.create({
        settingContainer: {
            padding: "5%",
        },
        settingSectionContainer: {
            paddingHorizontal: "3%",
            paddingTop: "2%",
            paddingBottom: "5%",
            borderRadius: 16,
            backgroundColor: Color(theme.mode === "light" ? theme.colors.background : theme.colors.grey5).setAlpha(
                0.1 + ((theme.mode === "light" ? 0.7 : 0.1) * bgOpacity) / 100,
            ).rgbaString,
            marginBottom: 10,
        },
        toolListContainer: {
            flexWrap: "wrap",
            width: "100%",
        },
        settingItem: {
            width: "25%",
            borderRadius: 8,
            paddingVertical: 10,
        },
        toolIcon: {
            marginVertical: 10,
        },
        toolLabel: {
            fontSize: 14,
            textAlign: "center",
        },
    });

    useEffect(() => {
        return navigation.addListener("blur", () => {
            setRecentIds(loadRecentIds());
        });
    }, [navigation]);

    function itemClick(item: ToolboxItem) {
        const id = item.navigation;
        const nxt = [id, ...recentIds.filter(x => x !== id)].slice(0, 4);
        mmkv.set("tool:recent:ids", nxt);

        navigation.navigate(item.navigation);
    }

    const displaySections = useMemo(
        () => (recentTools.length > 0 ? [{title: "最近使用", data: recentTools}, ...toolList] : toolList),
        [recentTools],
    );

    return (
        <ScrollView contentContainerStyle={style.settingContainer}>
            {displaySections.map(section => (
                <UnCard
                    titleColor={theme.colors.black}
                    style={style.settingSectionContainer}
                    title={section.title}
                    key={`tool-${section.title}`}>
                    <Flex style={style.toolListContainer}>
                        {section.data.map(tool => (
                            <UnPressable
                                key={`tool-${section.title}-${tool.label}`}
                                style={style.settingItem}
                                onPress={function () {
                                    return itemClick(tool);
                                }}>
                                <Flex direction="column" inline>
                                    <View style={style.toolIcon}>{tool.icon}</View>
                                    <Text style={style.toolLabel}>{tool.label}</Text>
                                </Flex>
                            </UnPressable>
                        ))}
                    </Flex>
                </UnCard>
            ))}
        </ScrollView>
    );
}
