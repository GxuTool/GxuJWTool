import {AuthFailReason} from "@/core/auth/engine/createAuthCore.ts";
import {Account} from "@/core/auth/engine/auth.type.ts";
import {mmkv} from "@/store/mmkv.ts";

export type AuthSystem = "jw" | "unified" | "attendance";

interface BreakerRecord {
    reason: AuthFailReason;
    fingerprint: string;
    until: number;
}

const keyOf = (sys: AuthSystem) => `auth:breaker:${sys}`;

/** FNV-1a 32-bit 哈希：不存密码明文，同时避免同长度同尾号改密撞指纹。 */
function fingerprintOf(a: Account): string {
    const input = `${a.username.trim()}\0${a.password}`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return `${a.username.trim()}:${(hash >>> 0).toString(16)}`;
}

/**
 * 自动登录熔断器：避免用户改了密码后，APP 每次冷启动仍在后台拿旧密码狂撞导致锁号。
 */
export const authBreaker = {
    canAutoLogin(sys: AuthSystem, account: Account): boolean {
        const rec = mmkv.getObject<BreakerRecord>(keyOf(sys));
        if (!rec) return true;
        if (rec.fingerprint !== fingerprintOf(account)) {
            mmkv.remove(keyOf(sys));
            return true;
        }
        return Date.now() >= rec.until;
    },

    recordFailure(sys: AuthSystem, account: Account, reason: AuthFailReason = "credentials") {
        const until =
            reason === "credentials"
                ? Number.MAX_SAFE_INTEGER
                : reason === "captcha"
                  ? Date.now() + 15 * 60_000
                  : Date.now() + 30_000;
        mmkv.set(keyOf(sys), {reason, fingerprint: fingerprintOf(account), until});
    },

    reset(sys: AuthSystem) {
        mmkv.remove(keyOf(sys));
    },
};
