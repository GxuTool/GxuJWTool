import {AuthMachine} from "@/core/auth/engine/createAuthCore.ts";
import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {authBreaker, AuthSystem} from "@/core/auth/engine/circuitBreaker.ts";
import {JwMachine} from "@/core/auth/provider/Jw/JwMachine.ts";
import {unifiedMachine} from "@/core/auth/provider/unified/unifiedMachine.ts";
import {attendanceMachine} from "@/core/auth/provider/attendance/attendanceMachine.ts";
import {attendanceAuthStore, jwAuthStore, unifiedAuthStore} from "@/core/auth/store.ts";

const AUTH_SYSTEMS: ReadonlyArray<{
    id: AuthSystem;
    machine: AuthMachine;
    getAccount: () => Account | null;
}> = [
    {id: "jw", machine: JwMachine, getAccount: jwAuthStore.getAccount},
    {id: "unified", machine: unifiedMachine, getAccount: unifiedAuthStore.getAccount},
    {id: "attendance", machine: attendanceMachine, getAccount: attendanceAuthStore.getAccount},
];

let breakerListenersBound = false;

/** 任意系统进入已登录或无账号态时自动清熔断，避免手动登录漏调 reset 导致永久锁死。 */
export function bindBreakerAutoReset() {
    if (breakerListenersBound) return;
    breakerListenersBound = true;

    for (const {id, machine} of AUTH_SYSTEMS) {
        machine.subscribe(state => {
            if (state.status === AuthStateMap.Authenticated || state.status === AuthStateMap.NoAccount) {
                authBreaker.reset(id);
            }
        });
    }
}

function hydrateOne(machine: AuthMachine, account: Account | null) {
    if (machine.getState().status !== AuthStateMap.NoAccount) return;
    if (!account) return;

    machine.setState({
        status: AuthStateMap.HasAccountNotAuthenticated,
        account,
    });
}

/**
 * 启动瞬间 0ms 同步检查三套账号，先将首帧状态从红叉转为已保存待认证，并挂载熔断自动解锁。
 */
export const hydrateAuth = () => {
    bindBreakerAutoReset();
    for (const {machine, getAccount} of AUTH_SYSTEMS) {
        hydrateOne(machine, getAccount());
    }
};
