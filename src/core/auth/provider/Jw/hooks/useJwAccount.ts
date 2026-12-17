import {useCallback, useState, useSyncExternalStore} from "react";
import {JwMachine} from "@/core/auth/provider/Jw/JwMachine.ts";
import {jwAuthStore} from "@/core/auth/store.ts";

/**
 * 教务账号 Hook：
 * - `account` 为当前已持久化的有效账号，供业务查询（课表/成绩/考勤关联学号）读取；
 * - `username` / `password` 为登录页表单编辑态，首帧 0ms 同步从 MMKV 初始化。
 */
export function useJwAccount() {
    const authState = useSyncExternalStore(JwMachine.subscribe, JwMachine.getState);
    const initial = jwAuthStore.getAccount();

    const [username, setUsername] = useState(initial?.username ?? "");
    const [password, setPassword] = useState(initial?.password ?? "");

    const saveAccount = useCallback(
        async (u?: string, p?: string) => {
            const nextUsername = (u ?? username).trim();
            const nextPassword = (p ?? password).trim();
            await JwMachine.saveAccount({username: nextUsername, password: nextPassword});
            setUsername(nextUsername);
            setPassword(nextPassword);
        },
        [username, password],
    );

    return {
        account: "account" in authState ? authState.account : jwAuthStore.getAccount(),
        username,
        setUsername,
        password,
        setPassword,
        hydrating: false,
        saveAccount,
    };
}
