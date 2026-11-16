import {ScheduleScope} from "@/features/courseSchedule/repo/personalSchedule.ts";
import {ScopedAdapter, useScopedQuery} from "@/features/courseSchedule/hooks/detail/useScopedQuery.ts";
import {mmkv} from "@/store/mmkv.ts";
import {getExperiments} from "@/features/physicsExperiment/api";
import type {PhysicsExperiment} from "gxu-tool-adapters/physicsExperiment";
export const usePhysicalExperiment = (scope: ScheduleScope | null) => {
    const adapter: ScopedAdapter<ScheduleScope, PhysicsExperiment> = {
        fetchRemote: async (): Promise<PhysicsExperiment> => {
            const res = await getExperiments();
            if (!res) {
                throw new Error("获取物理课表错误");
            }
            return res.data;
        },
        getKey: s => `physics:${encodeURIComponent(s.username)}:${s.year}:${s.term}`,
        readCache(s: ScheduleScope): any | null {
            const key = `physics:${encodeURIComponent(s.username)}:${s.year}:${s.term}`;
            const cached = mmkv.getObject<{data: any; updatedAt: number}>(key);
            return cached?.data ?? null;
        },
        writeCache(s: ScheduleScope, data: any, updatedAt: number) {
            const key = `physics:${encodeURIComponent(s.username)}:${s.year}:${s.term}`;
            mmkv.set(key, {data, updatedAt});
        },
    };

    return useScopedQuery(scope, adapter);
};
