import type {Reschedule} from "gxu-tool-adapters/jw";
import {ensureJwAuthenticated} from "@/core/auth/provider/Jw/JwMachine.ts";
import {backendHttp} from "@/features/backend/api";

/** 按教学班 ID 查询后端已解析的调课记录。 */
export async function fetchReschedules(classId: string): Promise<Reschedule[]> {
    if (!(await ensureJwAuthenticated())) {
        throw new Error("请先登录教务系统");
    }

    const {data} = await backendHttp.get<{data: Reschedule[]}>("/jw/schedule/personal/reschedules", {
        params: {classId},
    });
    return data.data;
}
