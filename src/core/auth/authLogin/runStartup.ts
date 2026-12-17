import {authBreaker, AuthSystem} from "@/core/auth/engine/circuitBreaker.ts";
import {AuthMachine, AuthState} from "@/core/auth/engine/createAuthCore.ts";
import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {bindBreakerAutoReset} from "@/core/auth/authLogin/hydrate.ts";
import {JwMachine} from "@/core/auth/provider/Jw/JwMachine.ts";
import {unifiedMachine} from "@/core/auth/provider/unified/unifiedMachine.ts";
import {attendanceMachine} from "@/core/auth/provider/attendance/attendanceMachine.ts";

async function autoLoginOne(sys: AuthSystem, machine: AuthMachine<Account>): Promise<AuthState<Account>> {
    try {
        const account = await machine.loadAccount();
        if (!account) return machine.getState();

        if (!authBreaker.canAutoLogin(sys, account)) {
            return machine.getState();
        }

        const next = await machine.refreshToken();
        if (next.status === AuthStateMap.Authenticated) {
            authBreaker.reset(sys);
        } else if (next.status === AuthStateMap.HasAccountNotAuthenticated) {
            authBreaker.recordFailure(sys, account, next.reason ?? "credentials");
        }
        return next;
    } catch (e) {
        console.warn(`autoLogin(${sys}) failed:`, e);
        return machine.getState();
    }
}

export async function runStartup() {
    bindBreakerAutoReset();

    const jw = await autoLoginOne("jw", JwMachine);

    const [attendance, unified] = await Promise.all([
        autoLoginOne("attendance", attendanceMachine),
        autoLoginOne("unified", unifiedMachine),
    ]);

    return {
        username: jw.status !== AuthStateMap.NoAccount ? jw.account.username : null,
        results: {jw, attendance, unified},
    };
}
