import {backendHttp} from "@/features/backend/api";
import {mmkv} from "@/store/mmkv.ts";

export const UnifiedAuthApi = {
    async login(username: string, password: string): Promise<boolean> {
        const res = await backendHttp.post(
            "/unified/login",
            {username, password},
            {
                headers: {"Content-Type": "application/json"},
                withCredentials: true,
                timeout: 10000,
            },
        );

        if (res.data.code !== 200) {
            return false;
        }

        mmkv.set("x-cas-cookie", res.headers["x-cas-cookie"]);


        return true;
    },

    async logout() {
        // TODO
    }
};
