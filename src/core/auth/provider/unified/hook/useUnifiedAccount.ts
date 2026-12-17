import {useCallback, useState, useSyncExternalStore} from "react";
import {unifiedMachine} from "@/core/auth/provider/unified/unifiedMachine.ts";
import {unifiedAuthStore} from "@/core/auth/store.ts";

/**
 * 统一认证账号 Hook：首帧 0ms 同步从 MMKV 初始化表单态。
 */
export function useUnifiedAccount() {
    const authState = useSyncExternalStore(unifiedMachine.subscribe, unifiedMachine.getState);
    const initial = unifiedAuthStore.getAccount();

    const [username, setUsername] = useState(initial?.username ?? "");
    const [password, setPassword] = useState(initial?.password ?? "");

    const saveAccount = useCallback(
        async (u?: string, p?: string) => {
            const nextUsername = (u ?? username).trim();
            const nextPassword = (p ?? password).trim();
            await unifiedMachine.saveAccount({username: nextUsername, password: nextPassword});
            setUsername(nextUsername);
            setPassword(nextPassword);
        },
        [username, password],
    );

    return {
        account: "account" in authState ? authState.account : unifiedAuthStore.getAccount(),
        username,
        setUsername,
        password,
        setPassword,
        hydrating: false,
        saveAccount,
    };
}
