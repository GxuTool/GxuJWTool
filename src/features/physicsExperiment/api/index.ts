import {backendHttp} from "@/features/backend/api";
import {unifiedAuthStore} from "@/core/auth/store.ts";

export const getExperiments = async () => {
    const res = await backendHttp.get("/physics/schedule?page=1&limit=100", {
        headers: {"x-cas-cookie": unifiedAuthStore.getSession()?.cookie},
    });
    return res.data;
};
