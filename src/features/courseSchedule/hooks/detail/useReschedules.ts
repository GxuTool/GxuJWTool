import type {Reschedule} from "gxu-tool-adapters/jw";
import {useRescheduleStore} from "@/features/courseSchedule/stores/rescheduleStore";

const EMPTY: Reschedule[] = [];

/** 从课表缓存同步到 store 的调课记录中按教学班读取。 */
export function useReschedules(classId: string): Reschedule[] {
    return useRescheduleStore(s => s.byClassId[classId] ?? EMPTY);
}
