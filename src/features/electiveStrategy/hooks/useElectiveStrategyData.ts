import {useEffect, useMemo, useState} from "react";
import {isAxiosError} from "axios";
import type {SelectedCourse} from "gxu-tool-adapters/jw";
import {useJwAccount} from "@/core/auth/provider/Jw/hooks/useJwAccount.ts";
import {ensureJwAuthenticated} from "@/core/auth/provider/Jw/JwMachine.ts";
import type {ApiResponse} from "@/core/type/global.ts";
import {backendHttp} from "@/features/backend/api";
import {selectedCourseApi} from "@/features/selectedCourse/api";
import {selectedCourseRepo} from "@/features/selectedCourse/repo/SelectedCourseRepo.ts";
import {mmkv} from "@/store/mmkv.ts";
import {type ElectiveProgress, electiveProgressSchema, getElectiveCourseRows, getElectiveSummary} from "../utils";

const ALL_SELECTED_COURSES = {kind: "all"} as const;

interface StrategyData {
    studentId: string;
    progress: ElectiveProgress | null;
    selected: SelectedCourse[];
    error: string | null;
}

/** 获取当前账号的校选课计算结果，并校验服务端返回的学号。 */
async function fetchProgress(studentId: string, signal: AbortSignal) {
    if (!(await ensureJwAuthenticated())) throw new Error("教务系统未登录，请先登录教务账号");
    const {data} = await backendHttp.get<ApiResponse<unknown>>("/jw/elective-progress", {timeout: 30000, signal});
    if (data?.code !== 200) throw new Error(data?.message || "校选课进度获取失败");
    const result = electiveProgressSchema.safeParse(data.data);
    if (!result.success) throw new Error("校选课进度数据格式异常，请稍后重试");
    if (result.data.studentId !== studentId) throw new Error("返回结果与当前教务账号不一致，请重新登录");
    return result.data;
}

/** 校选课查漏仍以原选课记录展示明细，成绩匹配、学分和毕业资格由后端计算。 */
export function useElectiveStrategyData() {
    const {username, hydrating} = useJwAccount();
    const studentId = username.trim();
    const [state, setState] = useState<StrategyData | null>(null);

    useEffect(() => {
        if (hydrating || !studentId) return;
        const controller = new AbortController();
        const {signal} = controller;
        const cacheKey = `elective-progress:v1:${encodeURIComponent(studentId)}`;

        const load = async () => {
            let selected: SelectedCourse[] = [];
            try {
                selected = await selectedCourseRepo.getList(studentId, ALL_SELECTED_COURSES);
                const cached = electiveProgressSchema.safeParse(mmkv.getObject<unknown>(cacheKey));
                if (!signal.aborted && cached.success && cached.data.studentId === studentId) {
                    setState({studentId, selected, progress: cached.data, error: null});
                }
            } catch (cause) {
                console.warn("[校选课查漏] 读取缓存失败", cause);
            }
            if (signal.aborted) return;

            // 聚合接口不含教务原始课程分类。保留原列表查询以展示原文及顺序。
            const [progress, courses] = await Promise.allSettled([
                fetchProgress(studentId, signal),
                selectedCourseApi.getList(ALL_SELECTED_COURSES),
            ]);
            if (signal.aborted) return;
            if (courses.status === "fulfilled") selected = courses.value.items;
            if (progress.status === "rejected") throw progress.reason;
            if (courses.status === "rejected" && !selected.length && progress.value.courses.length)
                throw courses.reason;
            setState({studentId, selected, progress: progress.value, error: null});

            try {
                mmkv.set(cacheKey, progress.value);
                if (courses.status === "fulfilled") await selectedCourseRepo.replaceAll(studentId, selected);
            } catch (cause) {
                console.warn("[校选课查漏] 保存缓存失败", cause);
            }
        };

        load().catch((cause: unknown) => {
            if (signal.aborted) return;
            const error =
                (isAxiosError<{message?: string}>(cause) && cause.response?.data?.message) ||
                (cause instanceof Error ? cause.message : "校选课查漏数据加载失败");
            setState(previous =>
                previous?.studentId === studentId && previous.progress
                    ? previous
                    : {studentId, selected: [], progress: null, error},
            );
        });
        return () => controller.abort();
    }, [hydrating, studentId]);

    const current = !hydrating && studentId && state?.studentId === studentId ? state : null;
    const progress = current?.progress;
    const stats = useMemo(() => (progress ? getElectiveSummary(progress) : null), [progress]);
    const courses = useMemo(
        () => (current?.progress ? getElectiveCourseRows(current.selected, current.progress) : []),
        [current],
    );
    return {
        stats,
        courses,
        loading: hydrating || (!!studentId && !current),
        error: !hydrating && !studentId ? "未找到当前教务账号" : current?.error,
    };
}
