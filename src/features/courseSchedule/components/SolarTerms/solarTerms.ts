import type {MaterialDesignIconsIconName} from "@react-native-vector-icons/material-design-icons";
import {backendHttp} from "@/features/backend/api";
import {z} from "zod";
import {mmkv} from "@/store/mmkv";

export const solarTermNames = [
    "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
    "立夏", "小满", "芒种", "夏至", "小暑", "大暑",
    "立秋", "处暑", "白露", "秋分", "寒露", "霜降",
    "立冬", "小雪", "大雪", "冬至", "小寒", "大寒",
] as const;

export type SolarTermName = string;

export interface SolarTerm {
    name: SolarTermName;
    icon: MaterialDesignIconsIconName;
    colors: {surface: string; accent: string; ink: string};
    description: string;
    poem: {lines: string[]; author: string; title: string};
}

const SOLAR_TERMS_URL = "https://api.tool.gxutech.xyz/event-timeline/public";
const SOLAR_TERMS_CACHE_KEY = "solarTerms.remoteCache";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
//默认立冬的颜色
const DEFAULT_TERM_COLORS = {surface: "#DCE1EB", accent: "#526482", ink: "#303D53"};
// 开发期配色：__DEV__ 时覆盖服务器下发的所有 colors；发行版仍用服务器颜色
const DEV_COLORS = {surface: "#DCE1EB", accent: "#526482", ink: "#303D53"};

const solarTermPayloadSchema = z.object({
    dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
    icon: z.string().min(1),
    colors: z.object({surface: hexColor, accent: hexColor, ink: hexColor}).default(DEFAULT_TERM_COLORS),
    description: z.string().min(1),
    poem: z.object({
        lines: z.array(z.string().min(1)).min(1),
        author: z.string(),
        title: z.string().min(1),
    }),
});

type SolarTermPayload = z.infer<typeof solarTermPayloadSchema>;
type SolarTermMap = Partial<Record<string, SolarTermPayload>>;

const solarTermCacheSchema = z.object({
    fetchedDay: z.string(),
    terms: z.unknown(),
});

export function isSolarTerm(name: string): boolean {
    return (solarTermNames as readonly string[]).includes(name);
}

function toSolarTerm(name: SolarTermName, payload?: SolarTermPayload): SolarTerm | null {
    if (!payload) return null;
    const {dates: _dates, ...rest} = payload;
    return {
        name,
        ...rest,
        icon: rest.icon as MaterialDesignIconsIconName,
        colors: __DEV__ ? DEV_COLORS : rest.colors,
    };
}

function matchTerm(terms: SolarTermMap, day: string): SolarTerm | null {
    for (const [name, payload] of Object.entries(terms)) {
        if (payload?.dates.includes(day)) return toSolarTerm(name as SolarTermName, payload);
    }
    return null;
}

function parseSolarTermMap(raw: unknown): SolarTermMap | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const out: SolarTermMap = {};
    for (const [key, value] of Object.entries(raw)) {
        const parsed = solarTermPayloadSchema.safeParse(value);
        if (parsed.success) {
            out[key] = parsed.data;
        }
    }
    return Object.keys(out).length > 0 ? out : null;
}

function readCache(): {fetchedDay: string; terms: SolarTermMap} | null {
    const parsed = solarTermCacheSchema.safeParse(mmkv.getObject<unknown>(SOLAR_TERMS_CACHE_KEY));
    if (!parsed.success) return null;
    const terms = parseSolarTermMap(parsed.data.terms);
    return terms ? {fetchedDay: parsed.data.fetchedDay, terms} : null;
}

async function fetchRemoteTerms(): Promise<SolarTermMap | null> {
    try {
        const {data} = await backendHttp.get<unknown>("/event-timeline/public");
        return parseSolarTermMap(data);
    } catch {
        return null;
    }
}

export function getCachedSolarTerm(day: string): SolarTerm | null {
    const cache = readCache();
    return cache ? matchTerm(cache.terms, day) : null;
}

export async function loadSolarTerm(day: string): Promise<SolarTerm | null> {
    const cache = readCache();
    if (cache?.fetchedDay === day) return matchTerm(cache.terms, day);
    const remote = await fetchRemoteTerms();
    if (remote) {
        mmkv.set(SOLAR_TERMS_CACHE_KEY, {fetchedDay: day, terms: remote});
        return matchTerm(remote, day);
    }
    return cache ? matchTerm(cache.terms, day) : null;
}

export function beijingDate(now = Date.now()) {
    return new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
}
