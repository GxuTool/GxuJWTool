import {isAxiosError} from "axios";
import {backendHttp} from "@/features/backend/api";
import {AuthFailReason, createAuthCore} from "@/core/auth/engine/createAuthCore.ts";
import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {attendanceAuthStore} from "@/core/auth/store.ts";
import type {AttendanceLoginInput, AttendanceSession} from "@/core/auth/provider/attendance/attendance.type.ts";

class CaptchaUnavailableError extends Error {
    constructor(message = "考勤自动识别验证码失败") {
        super(message);
        this.name = "CaptchaUnavailableError";
    }
}

function isCaptchaError(error: unknown): boolean {
    if (error instanceof CaptchaUnavailableError) return true;
    if (!isAxiosError(error)) return false;
    const msg = String((error.response?.data as {message?: unknown} | undefined)?.message ?? "");
    return /验证码/.test(msg);
}

/** 供手动验证码登录（登录页 / QuickLogin）复用。 */
export const attendanceAuthApi = {
    async getCaptcha(): Promise<{challengeToken: string | null; imageUrl: string; text: string | null}> {
        const {data} = await backendHttp.get<{
            data: {imageUrl: string; challengeToken: string | null; text: string | null};
        }>("/attendance/v2/captcha");
        return data.data;
    },

    async login(input: AttendanceLoginInput): Promise<AttendanceSession> {
        const {data} = await backendHttp.post<{code: number; data: AttendanceSession}>("/attendance/v2/login", input);
        return data.data;
    },
};

/** 探测已保存的考勤会话，不匹配或缺失时返回 false。 */
async function checkAttendanceSession(account: Account): Promise<boolean> {
    const username = account.username.trim();
    const session = attendanceAuthStore.getSession();
    if (!session?.token || !session.calendarId || !session.userId) return false;
    if (session.studentId && session.studentId !== username) return false;

    const {data} = await backendHttp.get<{code: number; data: {valid: boolean} | null}>("/attendance/v2/session", {
        headers: {Authorization: `Token ${session.token}`},
        params: {calendarId: session.calendarId, userId: session.userId},
    });
    if (data?.code !== 200 || data.data?.valid !== true) {
        throw new Error("考勤会话探测响应异常");
    }
    return true;
}

/** 考勤自动登录：依赖服务端 OCR 验证码，偶发认错最多重试 1 次；密码/网络错直接抛出不重复撞密。 */
async function loginAttendance(account: Account): Promise<boolean> {
    const username = account.username.trim();
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const captcha = await attendanceAuthApi.getCaptcha();
        const code = captcha.text?.trim();

        if (!captcha.challengeToken || !code || code.length !== 4) {
            if (attempt < maxAttempts) continue;
            throw new CaptchaUnavailableError("OCR 未返回有效验证码");
        }

        try {
            const session = await attendanceAuthApi.login({
                username,
                password: account.password,
                captchaCode: code,
                ticket: captcha.challengeToken,
            });

            if (!session?.token) return false;
            attendanceAuthStore.setSession({...session, studentId: username});
            return true;
        } catch (error) {
            if (isCaptchaError(error) && attempt < maxAttempts) continue;
            throw error;
        }
    }

    return false;
}

export const attendanceMachine = createAuthCore({
    store: attendanceAuthStore,
    checkSession: checkAttendanceSession,
    loginWithAccount: loginAttendance,
    classifyLoginError(error): AuthFailReason | undefined {
        if (isCaptchaError(error)) return "captcha";
        return undefined;
    },
});

export async function ensureAttendanceAuthenticated(): Promise<boolean> {
    const state = await attendanceMachine.refreshToken();
    return state.status === AuthStateMap.Authenticated;
}
