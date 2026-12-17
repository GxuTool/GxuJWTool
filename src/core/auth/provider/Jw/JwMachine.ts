import CookieManager from "@preeternal/react-native-cookie-manager";
import {backendHttp} from "@/features/backend/api";
import {createAuthCore} from "@/core/auth/engine/createAuthCore.ts";
import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {jwAuthStore} from "@/core/auth/store.ts";

const JW_URL = "https://jwxt2018.gxu.edu.cn/jwglxt";
const BACKEND_URL = "https://api.tool.gxutech.xyz";

function readHeader(value: unknown): string {
    if (Array.isArray(value)) return value.join("; ");
    if (typeof value === "string") return value;
    return "";
}

function pickCookie(header: string, name: string): string | null {
    const pattern = new RegExp(`(?:^|[;,]\\s*)${name}=([^;,]+)`);
    return header.match(pattern)?.[1] ?? null;
}

/** 登录教务：只清理旧会话（不删已存账密），成功后写入 MMKV 并镜像到原生 CookieManager。 */
async function loginJw(account: Account): Promise<boolean> {
    const username = account.username.trim();
    const password = account.password;

    await jwAuthStore.clearSession();

    const res = await backendHttp.post(
        "/jw/login",
        {username, password},
        {
            headers: {"Content-Type": "application/json"},
            withCredentials: true,
            timeout: 10000,
        },
    );

    const header = readHeader(res.headers["set-cookie"]);
    const session = pickCookie(header, "JSESSIONID");
    const route = pickCookie(header, "route");

    if (!session || !route) {
        throw new Error("教务登录未返回有效会话 Cookie");
    }

    await Promise.all([
        CookieManager.set(JW_URL, {name: "JSESSIONID", value: session}),
        CookieManager.set(JW_URL, {name: "route", value: route}),
        CookieManager.set(BACKEND_URL, {name: "JSESSIONID", value: session}),
        CookieManager.set(BACKEND_URL, {name: "route", value: route}),
    ]);

    const saved = await CookieManager.get(JW_URL);
    if (!saved.JSESSIONID?.value || !saved.route?.value) {
        return false;
    }

    jwAuthStore.setSession({studentId: username, session, route});
    return true;
}

/** 探测教务会话：先核对本地归属，再由后端确认远端学籍与当前账号一致。 */
async function checkJwSession(account: Account): Promise<boolean> {
    const username = account.username.trim();
    const localSession = jwAuthStore.getSession();
    if (!localSession || localSession.studentId !== username) {
        return false;
    }

    const {data} = await backendHttp.get<{code: number; data: {valid: boolean; studentId: string} | null}>(
        "/jw/session",
    );
    const remote = data?.data;
    if (data?.code !== 200 || remote?.valid !== true || typeof remote.studentId !== "string" || !remote.studentId) {
        throw new Error("教务会话探测响应异常");
    }
    return remote.studentId === username;
}

export const JwMachine = createAuthCore({
    store: jwAuthStore,
    checkSession: checkJwSession,
    loginWithAccount: loginJw,
});

export async function ensureJwAuthenticated(): Promise<boolean> {
    const state = await JwMachine.refreshToken();
    return state.status === AuthStateMap.Authenticated;
}
