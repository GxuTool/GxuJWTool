import React, {lazy, useMemo} from "react";
import {createNativeStackNavigator, type NativeStackNavigationProp} from "@react-navigation/native-stack";
import type {ParamListBase} from "@react-navigation/native";
import {Color} from "@/shared/color.ts";
import {Button, Text, useTheme} from "@rneui/themed";
import {Icon, UnPressable} from "@/components/un-ui";
import {useWebView} from "@/hooks/app.ts";
import {useUserConfig} from "@/hooks/useUserConfig.ts";
import {todoDetailSurface, todoToneSwatches} from "@/features/todoList/theme/todoDetailPalette";
import {RescheduleNotificationScreen} from "@/features/notification/screen/RescheduleNotificationScreen.tsx";

const Stack = createNativeStackNavigator();
const TodoHomeScreen = lazy(() =>
    import("@/features/todoList/screens/TodoHomeScreen").then(m => ({default: m.TodoHomeScreen})),
);
const TodoDetailScreen = lazy(() =>
    import("@/features/todoList/screens/TodoDetailScreen").then(m => ({default: m.TodoDetailScreen})),
);

/** 空闲教室第一屏的 header：跳转缓存管理。定义在组件外，避免每次渲染生成新的组件类型。 */
function emptyClassroomOptions({navigation}: {navigation: NativeStackNavigationProp<ParamListBase>}) {
    return {
        title: "空闲教室",
        headerRight: () => (
            <Button
                type="clear"
                containerStyle={{marginRight: 10}}
                onPress={() => navigation.navigate("emptyClassroomCache")}>
                缓存管理
            </Button>
        ),
    };
}

export function ToolboxStack() {
    const {theme} = useTheme();
    const {primary} = theme.colors;
    const detailSurface = useMemo(() => todoDetailSurface(primary, todoToneSwatches(primary)[0]), [primary]);
    const {store} = useUserConfig();
    const bgOpacity = store(s => s.theme.bgOpacity);
    const {openInJw, openInWeb} = useWebView();
    const headerRightEle = () => {
        return (
            <Button
                type="clear"
                containerStyle={{marginRight: 10}}
                onPress={() => {
                    openInJw("/xtgl/index_initMenu.html");
                }}>
                打开教务
            </Button>
        );
    };
    const libraryHeaderRightEle = () => {
        return (
            <UnPressable
                testID="library-opac-link"
                accessibilityRole="link"
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 3,
                    paddingHorizontal: 4,
                    paddingVertical: 6,
                    marginRight: 4,
                }}
                onPress={() => openInWeb("广西大学图书馆 OPAC", {uri: "https://opac.gxu.edu.cn"})}>
                <Icon name="open-in-new" size={13} color={theme.colors.primary} />
                <Text
                    style={{fontSize: 14, fontWeight: "600", color: theme.colors.primary}}
                    numberOfLines={1}>
                    打开图书馆OPAC原站
                </Text>
            </UnPressable>
        );
    };
    return (
        <Stack.Navigator
            initialRouteName="toolboxIndex"
            screenOptions={{
                headerShadowVisible: false,
                headerStyle: {
                    backgroundColor: Color.mix(theme.colors.background, theme.colors.primary, 0.2).setAlpha(
                        ((theme.mode === "dark" ? 0.7 : 0.9) * bgOpacity) / 100,
                    ).rgbaString,
                },
                contentStyle: {
                    backgroundColor: Color(theme.colors.background).setAlpha(
                        ((theme.mode === "dark" ? 0.5 : 0.6) * bgOpacity) / 100,
                    ).rgbaString,
                },
                animation: "fade",
                animationDuration: 100,
                headerRight: headerRightEle,
            }}>
            <Stack.Screen
                name="toolboxIndex"
                component={lazy(() => import("@/screens/tool/ToolboxIndex.tsx").then(m => ({default: m.ToolboxIndex})))}
                options={{
                    title: "工具箱",
                    contentStyle: {
                        backgroundColor: "transparent",
                    },
                }}
            />

            {/*  工具  */}
            <Stack.Screen
                name="TodoHome"
                component={TodoHomeScreen}
                options={{title: "待办事项", headerRight: () => null}}
            />
            <Stack.Screen
                name="TodoListDetail"
                component={TodoDetailScreen}
                options={{
                    title: "待办事项",
                    headerRight: () => null,
                    headerStyle: {backgroundColor: detailSurface.headerBg},
                    headerTintColor: detailSurface.textPrimary,
                    contentStyle: {backgroundColor: detailSurface.pageBg},
                }}
            />
            <Stack.Screen
                name="courseScheduleQuery"
                component={lazy(() =>
                    import("@/screens/tool/jw/infoQuery/courseSchedule/CourseScheduleQuery.tsx").then(m => ({
                        default: m.CourseScheduleQuery,
                    })),
                )}
                options={{title: "个人课表查询"}}
            />
            <Stack.Screen
                name="classCourseSchedule"
                component={lazy(() =>
                    import("@/features/classCourseSchedule/screen/ClassCourseSchedule.tsx").then(m => ({
                        default: m.ClassCourseSchedule,
                    })),
                )}
                options={{title: "班级课表查询"}}
            />
            <Stack.Screen
                name="emptyClassroom"
                component={lazy(() =>
                    import("@/features/emptyClassroom/screens/EmptyClassroomScreen.tsx").then(m => ({
                        default: m.EmptyClassroomScreen,
                    })),
                )}
                options={emptyClassroomOptions}
            />
            <Stack.Screen
                name="emptyClassroomCache"
                component={lazy(() =>
                    import("@/features/emptyClassroom/screens/EmptyClassroomCacheScreen.tsx").then(m => ({
                        default: m.EmptyClassroomCacheScreen,
                    })),
                )}
                options={{title: "缓存管理"}}
            />
            <Stack.Screen
                name="AttendanceScreen"
                component={lazy(() =>
                    import("@/features/attendance/screens/AttendanceScreen.tsx").then(m => ({
                        default: m.AttendanceScreen,
                    })),
                )}
                options={{title: "考勤信息查询"}}
            />

            <Stack.Screen
                name="examInfo"
                component={lazy(() =>
                    import("@/features/examInfo/screens/ExamInfo.tsx").then(m => ({default: m.ExamInfo})),
                )}
                options={{title: "考试信息查询"}}
            />
            <Stack.Screen
                name="examScore"
                component={lazy(() =>
                    import("@/features/examScore/screen/ExamScore.tsx").then(m => ({default: m.ExamScore})),
                )}
                options={{title: "考试成绩查询"}}
            />
            <Stack.Screen
                name="gpaCalculator"
                component={lazy(() =>
                    import("@/features/examScore/screen/GPAcalculator.tsx").then(m => ({default: m.GPAcalculator})),
                )}
                options={{title: "GPA计算器"}}
            />
            <Stack.Screen
                name="SelfSelectedCourse"
                component={lazy(() =>
                    import("@/screens/tool/jw/courseSelection/SelfCourseSelection.tsx").then(m => ({
                        default: m.SelfCourseSelection,
                    })),
                )}
                options={{title: "自主选课"}}
            />
            <Stack.Screen
                name="courseSelectionList"
                component={lazy(() => import("@/screens/tool/jw/courseSelection/CourseSelectionList.tsx"))}
                options={{title: "选课课程列表查询"}}
            />
            <Stack.Screen
                name="ElectiveStrategy"
                component={lazy(() => import("@/features/electiveStrategy/screen/ElectiveStrategy"))}
                options={{title: "校选课查漏"}}
            />
            <Stack.Screen
                name="TeacherInfo"
                component={lazy(() =>
                    import("@/features/teachersInfo/screens/HomeScreen.tsx").then(m => ({
                        default: m.HomeScreen,
                    })),
                )}
                options={{title: "教师信息查询"}}
            />

            <Stack.Screen
                name="phyExpScreen"
                component={lazy(() =>
                    import("@/features/physicsExperiment/screen/PhyExpScreen.tsx").then(m => ({
                        default: m.PhyExpScreen,
                    })),
                )}
                options={{title: "物理实验课查询"}}
            />
            <Stack.Screen
                name="engTrainingScheduleScreen"
                component={lazy(() =>
                    import("@/screens/tool/jw/infoQuery/praticalCourse/EngTrainingScheduleScreen.tsx").then(m => ({
                        default: m.EngTrainingScheduleScreen,
                    })),
                )}
                options={{title: "金工实训查询"}}
            />

            <Stack.Screen
                name="reschedulingNews"
                component={RescheduleNotificationScreen}
                options={{title: "调课信息查询"}}
            />
            <Stack.Screen
                name="timeShiftScreen"
                component={lazy(() =>
                    import("@/screens/tool/jw/notification/TimeShiftScreen.tsx").then(m => ({
                        default: m.TimeShiftScreen,
                    })),
                )}
                options={{title: "调休信息查询"}}
            />
            <Stack.Screen
                name="HolidayScreen"
                component={lazy(() =>
                    import("@/features/holidays/screen/HolidayScreen.tsx").then(m => ({default: m.HolidayScreen})),
                )}
                options={{title: "假期安排"}}
            />
            <Stack.Screen
                name="MainScreen"
                component={lazy(() =>
                    import("@/features/documents/screen/MainScreen.tsx").then(m => ({default: m.MainScreen})),
                )}
                options={{title: "学校文件"}}
            />

            <Stack.Screen
                name="EvaluationOverview"
                component={lazy(() =>
                    import("@/features/evaluation/screens/EvaluationOverview.tsx").then(m => ({
                        default: m.EvaluationOverview,
                    })),
                )}
                options={{title: "期末学生评价"}}
            />
            <Stack.Screen
                name="EvaluationDetail"
                component={lazy(() =>
                    import("@/features/evaluation/screens/EvaluationDetail.tsx").then(m => ({
                        default: m.EvaluationDetail,
                    })),
                )}
                options={{title: "学生评价细节"}}
            />
            <Stack.Screen
                name="EvaluationComment"
                component={lazy(() =>
                    import("@/features/evaluation/screens/EvaluationComment.tsx").then(m => ({
                        default: m.EvaluationComment,
                    })),
                )}
                options={{title: "填写评语"}}
            />
            <Stack.Screen
                name="EvaluationTemplate"
                component={lazy(() =>
                    import("@/features/evaluation/screens/EvaluationTemplate.tsx").then(m => ({
                        default: m.EvaluationTemplate,
                    })),
                )}
                options={{title: "评价模板"}}
            />

            <Stack.Screen
                name="TestPage"
                component={lazy(() => import("@/features/TestPage.tsx").then(m => ({default: m.TestPage})))}
                options={{title: "测试页"}}
            />
            <Stack.Screen
                name="FullCourseScreen"
                component={lazy(() =>
                    import("@/features/fullClassCourse/screens/FullCourseScreen.tsx").then(m => ({
                        default: m.FullCourseScreen,
                    })),
                )}
                options={{title: "全校实时课表"}}
            />

            <Stack.Screen
                name="PositionListScreen"
                component={lazy(() =>
                    import("@/screens/tool/other/mapNavigation/BuildingListScreen.tsx").then(m => ({
                        default: m.BuildingListScreen,
                    })),
                )}
                options={{title: "地图导航"}}
            />
            <Stack.Screen
                name="WidgetPreviewScreen"
                component={lazy(() =>
                    import("@/screens/tool/other/widgetPreview/WidgetPreviewScreen.tsx").then(m => ({
                        default: m.WidgetPreviewScreen,
                    })),
                )}
                options={{title: "小部件预览"}}
            />
            <Stack.Screen
                name="EduRechargeScreen"
                component={lazy(() => import("@/screens/WebViewScreen.tsx").then(m => ({default: m.default})))}
                options={{title: "校园网充值"}}
            />
            <Stack.Screen
                name="TeachBuildingListScreen"
                component={lazy(() =>
                    import("@/screens/tool/other/TeachingBuildingMap/TeachBuildingListScreen.tsx").then(m => ({
                        default: m.TeachBuildingListScreen,
                    })),
                )}
                options={{title: "教学楼平面图"}}
            />
            <Stack.Screen
                name="FloorListScreen"
                component={lazy(() =>
                    import("@/screens/tool/other/TeachingBuildingMap/FloorlistScreen.tsx").then(m => ({
                        default: m.FloorlistScreen,
                    })),
                )}
                options={{title: "楼层列表"}}
            />
            <Stack.Screen
                name="FloorMapScreen"
                component={lazy(() =>
                    import("@/screens/tool/other/TeachingBuildingMap/FloorMapScreen.tsx").then(m => ({
                        default: m.FloorMapScreen,
                    })),
                )}
                options={{title: "楼层平面图"}}
            />
            <Stack.Screen
                name="ExportScheduleScreen"
                component={lazy(() =>
                    import("@/screens/tool/jw/infoQuery/courseSchedule/ExportScheduleScreen.tsx").then(m => ({
                        default: m.ExportScheduleScreen,
                    })),
                )}
                options={{title: "导出课表"}}
            />
            <Stack.Screen
                name="LibraryHome"
                component={lazy(() =>
                    import("@/features/library/screens/LibraryHomeScreen.tsx").then(m => ({
                        default: m.LibraryHomeScreen,
                    })),
                )}
                options={{title: "图书馆", headerRight: libraryHeaderRightEle}}
            />
            <Stack.Screen
                name="LibrarySearch"
                component={lazy(() =>
                    import("@/features/library/screens/LibrarySearchScreen.tsx").then(m => ({
                        default: m.LibrarySearchScreen,
                    })),
                )}
                options={{title: "馆藏检索", headerRight: () => null}}
            />
            <Stack.Screen
                name="LibraryBookDetail"
                component={lazy(() =>
                    import("@/features/library/screens/LibraryBookDetailScreen.tsx").then(m => ({
                        default: m.LibraryBookDetailScreen,
                    })),
                )}
                options={{title: "书目详情", headerRight: () => null}}
            />
            <Stack.Screen
                name="LibrarySeats"
                component={lazy(() =>
                    import("@/features/library/screens/LibrarySeatsScreen.tsx").then(m => ({
                        default: m.LibrarySeatsScreen,
                    })),
                )}
                options={{title: "座位查询与预约", headerRight: () => null}}
            />
        </Stack.Navigator>
    );
}
