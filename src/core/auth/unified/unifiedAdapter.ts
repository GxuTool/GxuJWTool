import {AuthAdapter} from "@/core/auth/createAuthCore.ts";
import {Account} from "@/core/auth/auth.type.ts";
import {userMgr} from "@/js/mgr/user.ts";
import {authApi} from "@/js/auth/auth.ts";
import {UnifiedAuthApi} from "@/core/auth/unified/unifiedAuthApi.ts";

export const unifiedAdapter: AuthAdapter<Account> = {
    async clearAccount(): Promise<unknown> {
        await authApi.logout();
        return userMgr.auth.storeAccount("", "");
    },
    async loginWithAccount(account: Account): Promise<boolean> {
        const {username, password} = account;

        // 清理旧的 Cookie
        // await authApi.logout();

        return await UnifiedAuthApi.login(username, password);
    },
    async testToken(): Promise<boolean> {
        return await authApi.testToken();
    },
    async loadAccount() {
        const syncAccount = userMgr.auth.getAccountSync();
        if (syncAccount?.username && syncAccount?.password) {
            return syncAccount;
        }
        return userMgr.auth.getAccount();
    },
    async saveAccount(account: Account) {
        return userMgr.auth.storeAccount(account.username, account.password);
    },
};
