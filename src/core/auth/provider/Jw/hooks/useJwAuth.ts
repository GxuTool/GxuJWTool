import {useCallback, useRef, useState, useSyncExternalStore} from "react";
import {AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {JwMachine} from "@/core/auth/provider/Jw/JwMachine.ts";
import {authBreaker} from "@/core/auth/engine/circuitBreaker.ts";

type UiResult = {
    kind: "idle" | "success" | "error";
    title: string;
    message?: string;
};

export function useJwAuth() {
    const authState = useSyncExternalStore(JwMachine.subscribe, JwMachine.getState);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<UiResult>({kind: "idle", title: ""});

    const inFlightRef = useRef(false);
    const lastStartAtRef = useRef<number>(0);

    const clearResult = useCallback(() => {
        setResult({kind: "idle", title: ""});
    }, []);

    const login = useCallback(
        async (username: string, password: string) => {
            const u = username.trim();
            const p = password.trim();

            if (!u || !p) {
                setResult({kind: "error", title: "输入无效", message: "账号或密码为空"});
                return {ok: false as const, state: JwMachine.getState()};
            }

            const now = Date.now();
            if (now - lastStartAtRef.current < 800 || inFlightRef.current) {
                return {ok: false as const, state: JwMachine.getState()};
            }

            inFlightRef.current = true;
            lastStartAtRef.current = now;
            setLoading(true);
            clearResult();

            try {
                const account = {username: u, password: p};
                await JwMachine.saveAccount(account);
                const state = await JwMachine.loginWithAccount(account);

                if (state.status === AuthStateMap.Authenticated) {
                    authBreaker.reset("jw");
                    setResult({kind: "success", title: "登录成功", message: ""});
                    return {ok: true as const, state};
                }

                const message =
                    state.status === AuthStateMap.HasAccountNotAuthenticated && state.message
                        ? state.message
                        : "请检查账号密码或网络环境";

                setResult({
                    kind: "error",
                    title: "登录失败",
                    message,
                });
                return {ok: false as const, state};
            } catch (e: any) {
                setResult({
                    kind: "error",
                    title: "发生异常",
                    message: e?.message ? String(e.message) : "未知错误",
                });
                return {ok: false as const, state: JwMachine.getState()};
            } finally {
                inFlightRef.current = false;
                setLoading(false);
            }
        },
        [clearResult],
    );

    return {
        authState,
        loading,
        result,
        clearResult,
        login,
    };
}
