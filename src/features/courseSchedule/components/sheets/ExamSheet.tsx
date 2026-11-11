import {useMemo} from "react";
import {PanResponder, StyleSheet, ToastAndroid, View} from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";
import {useTheme} from "@rneui/themed";
import dayjs from "dayjs";
import {Icon, UnPressable, UnText} from "@/components/un-ui";
import type {ExamWithMeta} from "@/features/examInfo/type/exam.types";
import {parseExamTime} from "@/features/examInfo/utils/timeParser";
import {Color} from "@/shared/color";
import {DetailRow} from "./DetailRow";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

interface Props {
    exam: ExamWithMeta;
    onClose: () => void;
}

/** 展示所选考试的最新时间状态、座位和考场，并支持复制当前所见信息。 */
export function ExamSheet({exam, onClose}: Props) {
    const {theme} = useTheme();
    const {colors} = theme;
    const handle = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_, {dx, dy}) => dy > 8 && dy > Math.abs(dx),
                onPanResponderRelease: (_, {dy}) => {
                    if (dy >= 32) onClose();
                },
            }),
        [onClose],
    );

    const now = dayjs();
    const rawTime = exam.time.trim();
    const {date, status} = parseExamTime(rawTime, now);
    const isPast = status === "past";
    const daysUntil = date?.startOf("day").diff(now.startOf("day"), "day");
    const endTime = rawTime.match(/\d{2}:\d{2}(?=\))/)?.[0];
    const timeText =
        date && endTime
            ? `${date.format("YYYY年M月D日")} (周${WEEKDAYS[date.day()]}) ${date.format("HH:mm")} - ${endTime}`
            : rawTime || "考试时间待定";

    let statusLabel = "时间待定";
    if (isPast) {
        statusLabel = "已结束";
    } else if (date && daysUntil !== undefined) {
        if (!now.isBefore(date)) {
            statusLabel = "考试进行中";
        } else {
            statusLabel = daysUntil === 0 ? `今天 ${date.format("HH:mm")} 开考` : `还有 ${daysUntil} 天`;
        }
    }

    const isUrgent = status === "upcoming" && daysUntil !== undefined && daysUntil >= 0 && daysUntil <= 3;
    const accent = isPast ? colors.grey1 : colors.primary;
    const statusColor = isUrgent ? colors.error : date ? accent : colors.grey1;
    const ink = isPast ? colors.grey1 : colors.black;
    const statusInk = Color.mix(statusColor, colors.black, 0.45).rgbaString;
    const accentInk = Color.mix(accent, colors.black, 0.25).rgbaString;
    const course = exam.course.trim() || "课程名称待定";
    const type = exam.type.trim() || "考试类别待定";
    const classroom = exam.classroom.trim();
    const seat = exam.seat?.trim();
    const classroomText = classroom || "考场待定";
    const seatText = seat || "暂未知座位";

    return (
        <View style={[styles.sheet, isPast && styles.past]}>
            <View style={styles.handleArea} {...handle.panHandlers}>
                <View style={[styles.handle, {backgroundColor: colors.grey3}]} />
            </View>

            <View style={styles.heading}>
                <View style={[styles.titleMarker, {backgroundColor: accent}]} />
                <UnText accessibilityRole="header" size={22} weight="700" color={ink} style={styles.title}>
                    {course}
                </UnText>
            </View>
            <View style={styles.badges}>
                <UnText
                    size={12}
                    weight="600"
                    color={colors.grey1}
                    style={[styles.badge, {backgroundColor: colors.grey5}]}>
                    {type}
                </UnText>
                <UnText
                    size={12}
                    weight="600"
                    color={statusInk}
                    style={[styles.badge, {backgroundColor: Color(statusColor).setAlpha(0.12).rgbaString}]}>
                    {statusLabel}
                </UnText>
            </View>

            <View
                style={[
                    styles.seatCard,
                    {
                        backgroundColor: Color(accent).setAlpha(0.1).rgbaString,
                        borderColor: Color(accent).setAlpha(0.25).rgbaString,
                    },
                ]}>
                <Icon name="seat-outline" size={23} color={accentInk} />
                <UnText size={14} weight="600" color={accentInk} style={styles.seatLabel}>
                    我的考场座位号
                </UnText>
                <UnText
                    size={seat ? 36 : 14}
                    weight={seat ? "800" : "600"}
                    color={seat ? accentInk : colors.grey1}
                    style={styles.seatValue}>
                    {seatText}
                </UnText>
            </View>

            <View style={styles.info}>
                <DetailRow
                    icon="clock-outline"
                    label="考试时间"
                    value={timeText}
                    muted={isPast}
                    style={styles.infoRow}
                />
                <DetailRow
                    icon="map-marker-outline"
                    label="考场教室"
                    value={classroomText}
                    muted={isPast}
                    style={styles.infoRow}
                    action={
                        classroom
                            ? {
                                  icon: "content-copy",
                                  label: "复制",
                                  accessibilityLabel: "复制考场教室",
                                  onPress: () => {
                                      Clipboard.setString(classroom);
                                      ToastAndroid.show("已复制考场教室", ToastAndroid.SHORT);
                                  },
                              }
                            : undefined
                    }
                />
                <DetailRow icon="book-outline" label="课程名称" value={course} muted={isPast} style={styles.infoRow} />
            </View>

            <UnPressable
                accessibilityRole="button"
                style={[styles.copyAll, {backgroundColor: Color(accent).setAlpha(0.12).rgbaString}]}
                onPress={() => {
                    Clipboard.setString(
                        [
                            `课程名称：${course}`,
                            `考试类别：${type}`,
                            `考试时间：${timeText}`,
                            `考场教室：${classroomText}`,
                            `座位号：${seatText}`,
                        ].join("\n"),
                    );
                    ToastAndroid.show("已复制全部考试信息", ToastAndroid.SHORT);
                }}>
                <Icon name="content-copy" size={17} color={accentInk} />
                <UnText size={14} weight="700" color={accentInk}>
                    复制全部考试信息
                </UnText>
            </UnPressable>
        </View>
    );
}

const styles = StyleSheet.create({
    sheet: {gap: 12},
    past: {opacity: 0.75},
    handleArea: {height: 24, alignItems: "center", justifyContent: "center", marginBottom: -6},
    handle: {width: 36, height: 4, borderRadius: 2},
    heading: {flexDirection: "row", gap: 8, alignItems: "center"},
    titleMarker: {width: 3, height: 20, borderRadius: 2},
    title: {flex: 1},
    badges: {flexDirection: "row", flexWrap: "wrap", gap: 6, paddingStart: 11, marginTop: -6},
    badge: {borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, maxWidth: "100%"},
    seatCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        minHeight: 76,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 12,
    },
    seatLabel: {flex: 1},
    seatValue: {maxWidth: "55%", textAlign: "right", fontVariant: ["tabular-nums"]},
    info: {gap: 4},
    infoRow: {minHeight: 48, paddingVertical: 2},
    copyAll: {
        minHeight: 42,
        paddingVertical: 8,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderRadius: 8,
        overflow: "hidden",
    },
});
