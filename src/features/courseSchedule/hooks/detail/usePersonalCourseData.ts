import {useEffect} from "react";
import type {Reschedule} from "gxu-tool-adapters/jw";
import {classScheduleApi} from "@/features/classCourseSchedule/api";
import {fetchReschedules} from "@/features/courseSchedule/api/reschedules";
import {
    type PersonalScheduleData,
    personalScheduleRepo,
    scheduleCacheKey,
    type ScheduleScope,
} from "@/features/courseSchedule/repo/personalSchedule";
import {ScopedAdapter, useScopedQuery} from "@/features/courseSchedule/hooks/detail/useScopedQuery.ts";
import {useRescheduleStore} from "@/features/courseSchedule/stores/rescheduleStore";

const EMPTY_RESCHEDULES: Record<string, Reschedule[]> = {};

/**
 * 读取指定账号/学期的缓存并查询【个人课表】与调课明细。null 表示不查询；输入使用逻辑学期 1/2。
 * 每次调用独立持有状态，只有最新请求能提交结果。账号读取和会话归属由认证/API 层负责。
 */
export function usePersonalCourseData(scope: ScheduleScope | null) {
    const adapter: ScopedAdapter<ScheduleScope, PersonalScheduleData> = {
        getKey: scheduleCacheKey,
        readCache: s => personalScheduleRepo.read(s),
        writeCache: (s, data, updatedAt) => personalScheduleRepo.write(s, data, updatedAt),
        fetchRemote: async s => {
            const schedule = await classScheduleApi.fetchPersonalSchedule(s.year, s.term);
            if (!schedule) {
                throw new Error("获取课表错误");
            }

            const classIds = [
                ...new Set(schedule.theoryList.filter(c => c.isRescheduled && c.classId).map(c => c.classId)),
            ];
            const reschedules: Record<string, Reschedule[]> = {};
            if (classIds.length > 0) {
                const results = await Promise.allSettled(classIds.map(id => fetchReschedules(id)));
                classIds.forEach((id, i) => {
                    const r = results[i];
                    if (r.status === "fulfilled") {
                        reschedules[id] = r.value;
                    }
                });
            }

            return {schedule, reschedules};
        },
    };
    const u = useScopedQuery(scope, adapter);
    const reschedules = u.data?.reschedules ?? EMPTY_RESCHEDULES;

    useEffect(() => {
        useRescheduleStore.getState().setAll(reschedules);
    }, [reschedules]);

    return {
        ...u,
        schedule: u.data?.schedule ?? null,
        reschedules,
    };
}
