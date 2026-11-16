import {backendHttp} from "@/features/backend/api";
import {mmkv} from "@/store/mmkv.ts";

export const getExperiments = async () => {
    const res = await backendHttp.get(
        "/physics/schedule?page=1&limit=100",
        {headers: {"x-cas-cookie": mmkv.getString("x-cas-cookie")}},
    );
    return res.data;
};
