import {Account} from "@/core/auth/engine/auth.type.ts";
import {mmkv} from "@/store/mmkv.ts";

export interface AccountStoreOptions {
    accountKey: string;
    sessionKey: string;
    onClearSession?: () => void | Promise<unknown>;
    onAccountSwitch?: (prev: Account, next: Account) => void | Promise<unknown>;
}

/**
 * 统一管理单个系统的账密与 Session 对象（纯同步 MMKV）。
 * 约束：换学号或清空账号时自动清理旧 Session，防止跨账号污染。
 */
export function createAccountStore<T extends object>(opts: AccountStoreOptions) {
    function getAccount(): Account | null {
        const raw = mmkv.getObject<Account>(opts.accountKey);
        const username = raw?.username?.trim();
        if (!username || !raw?.password) return null;
        return {username, password: raw.password};
    }

    async function saveAccount(account: Account) {
        const next: Account = {username: account.username.trim(), password: account.password};
        const prev = getAccount();
        if (prev && prev.username !== next.username) {
            await clearSession();
            await opts.onAccountSwitch?.(prev, next);
        }
        mmkv.set(opts.accountKey, next);
    }

    function getSession(): T | null {
        return mmkv.getObject<T>(opts.sessionKey) ?? null;
    }

    function setSession(session: T) {
        mmkv.set(opts.sessionKey, session);
    }

    async function clearSession() {
        mmkv.remove(opts.sessionKey);
        await opts.onClearSession?.();
    }

    async function clearAll() {
        mmkv.remove(opts.accountKey);
        await clearSession();
    }

    return {
        getAccount,
        saveAccount,
        getSession,
        setSession,
        clearSession,
        clearAll,
    };
}

export type AuthStore<T extends object = object> = ReturnType<typeof createAccountStore<T>>;
