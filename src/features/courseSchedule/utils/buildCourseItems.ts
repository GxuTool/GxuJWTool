import {ScheduleTableItem} from "@/features/courseSchedule/type/schedule.ts";
import type {Reschedule} from "gxu-tool-adapters/jw";
import type {PhysicsExperiment} from "gxu-tool-adapters/physicsExperiment";
import type {Moment} from "moment";

function courseDate(startDay: Moment, item: Pick<ScheduleTableItem, "week" | "day">): string {
    // 距离学期第一天过了多少天：整周 * 7 + 本周第几天 - 1
    const daysFromStart = (item.week - 1) * 7 + (item.day - 1);
    return startDay.clone().startOf("day").add(daysFromStart, "days").format("YYYYMMDD");
}

function matchSlot(slot: Reschedule["after"], course: ScheduleTableItem): boolean {
    const day = "一二三四五六日".indexOf(slot.weekday === "天" ? "日" : (slot.weekday ?? "")) + 1;
    if (day !== course.day) return false;
    if (slot.sections?.replace(/[第节]/g, "") !== course.raw?.sectionRange) return false;

    return (slot.weeks ?? "").split(",").some(p => {
        const [a, b = a] = p
            .replace(/[^\d-]/g, "")
            .split("-")
            .map(Number);
        return course.week >= a && course.week <= b;
    });
}

/**
 * 作用：把理论课方块与物理实验、考勤、调课数据合并成课表最终渲染项。
 * 入参：
 * - courses：normalizeCourse 展开后的理论课；
 * - phyExpList：物理实验列表，按上课日期匹配到标题含“物理实验”的课；
 * - attendanceList：已归一化的考勤项，按 week-day-begin-end 挂载 status；未登录考勤时传 []；
 * - startDay：学期开始日；为 null 时不匹配物理实验；
 * - reschedules：按教学班 ID 分组的调课明细，用于精确标记当前周次/节次是否为调课。
 * 出参：新数组，不修改任何入参。
 * 修改注意：保持纯函数，不要在这里读 store / mmkv / 鉴权状态。
 */
export const buildCourseItems = (
    courses: readonly ScheduleTableItem[],
    phyExpList: PhysicsExperiment,
    attendanceList: readonly ScheduleTableItem[],
    startDay: Moment | null,
    reschedules?: Record<string, Reschedule[]>,
): ScheduleTableItem[] => {
    const phyExpMap = new Map<string, PhysicsExperiment[0]>();
    for (const e of phyExpList) {
        phyExpMap.set(e.date.trim().replace(/-/g, ""), e);
    }

    const attendanceMap = new Map<string, ScheduleTableItem>();
    for (const item of attendanceList) {
        const key = `${item.week}-${item.day}-${item.begin}-${item.end}`;
        if (!attendanceMap.has(key)) attendanceMap.set(key, item);
    }

    return courses.map(course => {
        let result = course;

        // 标题里带"物理实验"的课，尝试用实验数据覆盖老师和地点，没传 startDay 就没法算日期，直接跳过
        if (startDay && course.title?.includes("物理实验")) {
            const exp = phyExpMap.get(courseDate(startDay, course));
            if (exp) {
                const specificTitle = exp.experiment;
                const teacher = exp.teacher;
                const location = exp.room || exp.lab;
                result = {
                    ...result,
                    title: specificTitle,
                    teacher,
                    location,
                };
            }
        }
        const att = attendanceMap.get(`${course.week}-${course.day}-${course.begin}-${course.end}`);
        if (att) {
            result = {...result, status: att.status};
        }

        const records = reschedules?.[result.raw?.classId];
        const isRescheduled = records?.length
            ? records.some(r => matchSlot(r.after, result) || matchSlot(r.before, result))
            : Boolean(result.raw?.isRescheduled);
        if (isRescheduled) {
            result = {...result, isRescheduled: true};
        }

        return result;
    });
};
