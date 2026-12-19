import type {Schedule} from "gxu-tool-adapters/jw";

import {jwAuthStore} from "@/core/auth/store";
import type {TermStartDay} from "@/features/courseSchedule/repo/startDay";
import {examInfoRepo} from "@/features/examInfo/repo/ExamInfoRepo";
import {mmkv, mmkvStorage} from "@/store/mmkv";

export const PERSONAL_SCHEDULE_KEY = "personalSchedule";

/** 小组件只读取 App 已经保存好的个人课表，不再维护第二份缓存。 */
export function readPersonalSchedule(): Schedule | null {
    return mmkv.getObject<Schedule>(PERSONAL_SCHEDULE_KEY) ?? null;
}

/** 复用首页当前教务账号、学期的考试缓存，读不到时仍展示课程。 */
export function readWidgetExams({year, term}: TermStartDay) {
    try {
        const username = jwAuthStore.getAccount()?.username;
        return username ? (examInfoRepo.readCache({username, year, term}) ?? []) : [];
    } catch {
        return [];
    }
}

/** 课表、考试或教务账号变化时刷新桌面和预览。 */
export function onPersonalScheduleChanged(listener: () => void) {
    return mmkvStorage.addOnValueChangedListener(changedKey => {
        if (
            changedKey === PERSONAL_SCHEDULE_KEY ||
            changedKey.startsWith("examData:") ||
            changedKey === "auth:jw:account"
        ) {
            listener();
        }
    });
}
