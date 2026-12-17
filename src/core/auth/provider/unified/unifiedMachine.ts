import {isAxiosError} from "axios";
import {backendHttp} from "@/features/backend/api";
import {AuthFailReason, createAuthCore} from "@/core/auth/engine/createAuthCore.ts";
import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {unifiedAuthStore} from "@/core/auth/store.ts";

const CAS_COOKIE_HEADER = "x-cas-cookie";

function isCasChallengeError(error: unknown): boolean {
    if (!isAxiosError(error)) return false;
    if (error.response?.status === 403) return true;
    const msg = String((error.response?.data as {message?: unknown} | undefined)?.message ?? "");
    return /验证码|滑块|验证身份|二次验证|额外验证/.test(msg);
}

/** 登录统一认证：清理旧会话后换取新 CASTGC，成功后仅写入 unifiedAuthStore。 */
async function loginUnified(account: Account): Promise<boolean> {
    const username = account.username.trim();
    const password = account.password;

    await unifiedAuthStore.clearSession();

    const res = await backendHttp.post(
        "/unified/login",
        {username, password},
        {
            headers: {"Content-Type": "application/json"},
            withCredentials: true,
            timeout: 10000,
        },
    );

    const cookie = res.headers[CAS_COOKIE_HEADER];
    if (res.data?.code !== 200 || typeof cookie !== "string" || !cookie.trim()) {
        throw new Error("统一认证登录未返回有效 Cookie");
    }

    unifiedAuthStore.setSession({cookie: cookie.trim(), studentId: username});
    return true;
}

/** 直接验证本地 CAS Cookie，避免依赖物理实验等下游缓存态。 */
async function checkUnifiedSession(account: Account): Promise<boolean> {
    const username = account.username.trim();
    const session = unifiedAuthStore.getSession();
    if (!session?.cookie?.trim()) return false;
    if (session.studentId && session.studentId !== username) return false;

    const {data} = await backendHttp.get<{code: number; data: {valid: boolean} | null}>("/unified/session", {
        headers: {[CAS_COOKIE_HEADER]: session.cookie},
    });
    if (data?.code !== 200 || data.data?.valid !== true) {
        throw new Error("统一认证探测响应异常");
    }
    return true;
}

export const unifiedMachine = createAuthCore({
    store: unifiedAuthStore,
    checkSession: checkUnifiedSession,
    loginWithAccount: loginUnified,
    classifyLoginError(error): AuthFailReason | undefined {
        if (isCasChallengeError(error)) return "captcha";
        return undefined;
    },
});

export async function ensureUnifiedAuthenticated(): Promise<boolean> {
    const state = await unifiedMachine.refreshToken();
    return state.status === AuthStateMap.Authenticated;
}
