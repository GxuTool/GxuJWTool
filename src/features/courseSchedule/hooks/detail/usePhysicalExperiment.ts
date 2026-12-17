import {ScheduleScope} from "@/features/courseSchedule/repo/personalSchedule.ts";
import {ScopedAdapter, useScopedQuery} from "@/features/courseSchedule/hooks/detail/useScopedQuery.ts";
import {mmkv} from "@/store/mmkv.ts";
import {getExperiments} from "@/features/physicsExperiment/api";
import type {PhysicsExperiment} from "gxu-tool-adapters/physicsExperiment";
import {useUnifiedAuth} from "@/core/auth/provider/unified/hook/useUnifiedAuth.ts";
import {unifiedAuthStore} from "@/core/auth/store.ts";
import {AuthStateMap} from "@/core/auth/engine/auth.type.ts";

export const usePhysicalExperiment = (scope: ScheduleScope | null) => {
    const {authState} = useUnifiedAuth();
    const enable = authState.status === AuthStateMap.Authenticated && Boolean(unifiedAuthStore.getSession()?.cookie);
    const adapter: ScopedAdapter<ScheduleScope, PhysicsExperiment> = {
        fetchRemote: async (): Promise<PhysicsExperiment> => {
            const cookie = unifiedAuthStore.getSession()?.cookie;
            if (!cookie || authState.status !== AuthStateMap.Authenticated) {
                throw new Error("未登录统一认证系统");
            }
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

    return useScopedQuery(scope, adapter, enable);
};
