import {useCallback, useRef, useState, useSyncExternalStore} from "react";
import {AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {unifiedMachine} from "@/core/auth/provider/unified/unifiedMachine.ts";
import {authBreaker} from "@/core/auth/engine/circuitBreaker.ts";

export function useUnifiedAuth() {
    const authState = useSyncExternalStore(unifiedMachine.subscribe, unifiedMachine.getState);
    const [loading, setLoading] = useState(false);
    const inFlightRef = useRef(false);

    const refreshState = useCallback(async () => {
        return unifiedMachine.refreshToken();
    }, []);

    const login = useCallback(async (username: string, password: string) => {
        if (inFlightRef.current) return;
        inFlightRef.current = true;
        setLoading(true);
        try {
            const account = {username: username.trim(), password: password.trim()};
            await unifiedMachine.saveAccount(account);
            const state = await unifiedMachine.loginWithAccount(account);
            if (state.status === AuthStateMap.Authenticated) {
                authBreaker.reset("unified");
            }
            return state;
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    }, []);

    return {authState, loading, login, refreshState};
}
