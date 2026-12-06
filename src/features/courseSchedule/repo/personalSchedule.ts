import type {Reschedule, Schedule} from "gxu-tool-adapters/jw";
import {mmkv} from "@/store/mmkv";

export interface ScheduleScope {
    username: string;
    year: number;
    term: number;
}

export interface PersonalScheduleData {
    schedule: Schedule;
    reschedules: Record<string, Reschedule[]>;
}

/** 用账号和逻辑学期定位缓存；不读取无法确认归属的旧全局缓存。 */
export function scheduleCacheKey(scope: ScheduleScope): string {
    return `scheduleData:${encodeURIComponent(scope.username)}:${scope.year}:${scope.term}`;
}

/** 只读写指定账号和学期的快照；读写失败由查询层分别处理。 */
export const personalScheduleRepo = {
    read(scope: ScheduleScope): PersonalScheduleData | null {
        const cached = mmkv.getObject<{
            schedule?: Schedule;
            reschedules?: Record<string, Reschedule[]>;
            updatedAt?: number;
        }>(scheduleCacheKey(scope));
        if (!cached?.schedule) return null;
        return {
            schedule: cached.schedule,
            reschedules: cached.reschedules ?? {},
        };
    },
    write(scope: ScheduleScope, data: PersonalScheduleData, updatedAt: number) {
        mmkv.set(scheduleCacheKey(scope), {
            schedule: data.schedule,
            reschedules: data.reschedules,
            updatedAt,
        });
        // 兼容小组件
        mmkv.set("personalSchedule", data.schedule);
    },
};
