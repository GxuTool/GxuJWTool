import axios, {AxiosRequestConfig} from "axios";
import {backendHttp} from "@/features/backend/api/index.ts";

interface ApiEnvelope<T> {
    code: number;
    message: string;
    data: T;
}

export class LibraryApiError extends Error {
    constructor(
        message: string,
        public readonly status?: number,
    ) {
        super(message);
        this.name = "LibraryApiError";
    }
}

export async function libraryGet<T>(
    path: string,
    config?: AxiosRequestConfig,
): Promise<T> {
    try {
        const res = await backendHttp.get<ApiEnvelope<T>>(`/library${path}`, {
            timeout: 15000,
            ...config,
        });
        if (res.data.code !== 200) {
            throw new LibraryApiError(res.data.message || "暂时无法获取图书馆数据", res.data.code);
        }
        return res.data.data;
    } catch (err) {
        if (axios.isCancel(err)) throw err;
        if (err instanceof LibraryApiError) throw err;
        if (axios.isAxiosError<ApiEnvelope<unknown>>(err)) {
            const msg = err.response?.data?.message || "暂时无法连接图书馆，请稍后重试";
            throw new LibraryApiError(msg, err.response?.status);
        }
        throw new LibraryApiError("暂时无法连接图书馆，请稍后重试");
    }
}
