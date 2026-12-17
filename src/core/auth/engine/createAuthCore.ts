import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import type {AuthStore} from "@/core/auth/engine/createAccountStore.ts";
import {isAxiosError} from "axios";

export type AuthFailReason = "credentials" | "transport" | "captcha";

export type AuthState<A = Account> =
    | {status: AuthStateMap.NoAccount}
    | {status: AuthStateMap.HasAccountNotAuthenticated; account: A; reason?: AuthFailReason; message?: string}
    | {status: AuthStateMap.Authenticating; account: A}
    | {status: AuthStateMap.Authenticated; account: A};

export interface AuthAdapter<TSession extends object = object> {
    store: AuthStore<TSession>;
    /** 有效为 true，缺少或不匹配为 false，无法完成探测时抛出错误。 */
    checkSession: (account: Account) => Promise<boolean>;
    loginWithAccount: (account: Account) => Promise<boolean>;
    classifyLoginError?: (error: unknown) => AuthFailReason | undefined;
}

export interface AuthMachine<A = Account> {
    refreshToken: () => Promise<AuthState<A>>;
    getState: () => AuthState<A>;
    loadAccount: () => Promise<A | null>;
    saveAccount: (account: A) => Promise<unknown>;
    clearAccount: () => Promise<AuthState<A>>;
    loginWithAccount: (account: A) => Promise<AuthState<A>>;
    loginWithStoredAccount: () => Promise<AuthState<A>>;
    setState: (state: AuthState<A>) => AuthState<A>;
    subscribe: (listener: (state: AuthState<A>) => void) => () => void;
}

function extractErrorMessage(error: unknown): string | undefined {
    if (isAxiosError(error)) {
        const msg = (error.response?.data as {message?: unknown} | undefined)?.message;
        if (typeof msg === "string" && msg.trim()) return msg.trim();
        if (error.message?.trim()) return error.message.trim();
    }
    if (error instanceof Error && error.message.trim()) {
        return error.message.trim();
    }
    return undefined;
}

function isSameAccount(a: Account, b: Account): boolean {
    return a.username.trim() === b.username.trim() && a.password === b.password;
}

export function createAuthCore<TSession extends object = object>(adapter: AuthAdapter<TSession>): AuthMachine<Account> {
    const {store} = adapter;
    let currentState: AuthState<Account> = {status: AuthStateMap.NoAccount};
    let version = 0;
    let pendingRefresh: Promise<AuthState<Account>> | null = null;
    const listeners = new Set<(state: AuthState<Account>) => void>();

    function setState(nextState: AuthState<Account>) {
        currentState = nextState;
        listeners.forEach(listener => listener(nextState));
        return nextState;
    }

    function subscribe(listener: (state: AuthState<Account>) => void) {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    }

    function loginFailed(account: Account, error?: unknown) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        const transportError =
            error instanceof Error && (status === undefined || status === 408 || status === 429 || status >= 500);
        const reason = adapter.classifyLoginError?.(error) ?? (transportError ? "transport" : undefined);
        const message = extractErrorMessage(error);
        return setState({
            status: AuthStateMap.HasAccountNotAuthenticated,
            account,
            ...(reason && {reason}),
            ...(message && {message}),
        });
    }

    async function refreshToken() {
        if (pendingRefresh) {
            return pendingRefresh;
        }

        const myVersion = ++version;
        let task: Promise<AuthState<Account>> | null = null;
        task = (async () => {
            try {
                const account = store.getAccount();
                if (myVersion !== version) return currentState;
                if (!account) {
                    return setState({status: AuthStateMap.NoAccount});
                }

                setState({status: AuthStateMap.Authenticating, account});

                let ok = false;
                try {
                    ok = await adapter.checkSession(account);
                } catch (error) {
                    if (myVersion !== version) return currentState;
                    // 探测请求的 401 才能证明会话失效，超时或异常响应只能记为待确认。
                    if (!isAxiosError(error) || error.response?.status !== 401) {
                        return setState({
                            status: AuthStateMap.HasAccountNotAuthenticated,
                            account,
                            reason: "transport",
                            message: "暂时无法验证登录状态",
                        });
                    }
                }
                if (myVersion !== version) return currentState;
                if (ok) {
                    return setState({status: AuthStateMap.Authenticated, account});
                }

                // 会话缺失、失效或账号不匹配时尝试重新登录。
                try {
                    ok = await adapter.loginWithAccount(account);
                } catch (e) {
                    if (myVersion !== version) return currentState;
                    return loginFailed(account, e);
                }
                if (myVersion !== version) return currentState;
                return ok ? setState({status: AuthStateMap.Authenticated, account}) : loginFailed(account);
            } finally {
                if (pendingRefresh === task) {
                    pendingRefresh = null;
                }
            }
        })();

        pendingRefresh = task;
        return task;
    }

    function getState() {
        return currentState;
    }

    async function loadAccount() {
        return store.getAccount();
    }

    async function saveAccount(account: Account) {
        const normalized: Account = {username: account.username.trim(), password: account.password};
        const keepAuthenticated =
            currentState.status === AuthStateMap.Authenticated && isSameAccount(currentState.account, normalized);
        if (!keepAuthenticated) {
            version++;
            pendingRefresh = null;
            setState({status: AuthStateMap.HasAccountNotAuthenticated, account: normalized});
        }
        return store.saveAccount(normalized);
    }

    async function clearAccount() {
        version++;
        pendingRefresh = null;
        await store.clearAll();
        return setState({status: AuthStateMap.NoAccount});
    }

    /** 显式登录：递增版本号使后台旧 refreshToken 失效，绝不被旧密码的自动登录劫持。 */
    async function loginWithAccount(account: Account) {
        const normalized: Account = {username: account.username.trim(), password: account.password};
        const myVersion = ++version;
        pendingRefresh = null;
        setState({status: AuthStateMap.Authenticating, account: normalized});

        let ok = false;
        try {
            ok = await adapter.loginWithAccount(normalized);
        } catch (e) {
            if (myVersion !== version) return currentState;
            console.warn("login failed", e);
            return loginFailed(normalized, e);
        }

        if (myVersion !== version) return currentState;
        return ok ? setState({status: AuthStateMap.Authenticated, account: normalized}) : loginFailed(normalized);
    }

    async function loginWithStoredAccount() {
        const account = store.getAccount();
        if (!account) {
            return setState({status: AuthStateMap.NoAccount});
        }
        return loginWithAccount(account);
    }

    return {
        refreshToken,
        getState,
        loadAccount,
        saveAccount,
        clearAccount,
        loginWithAccount,
        loginWithStoredAccount,
        setState,
        subscribe,
    };
}
