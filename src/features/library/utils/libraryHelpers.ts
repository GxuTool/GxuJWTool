import dayjs from "dayjs";
import type {SeatView} from "../api/types.ts";

export const WORKSPACE_VIEW_TABS: {value: SeatView; label: string}[] = [
    {value: "self", label: "自选座位"},
    {value: "map", label: "布局选座"},
    {value: "favorites", label: "常用座位"},
    {value: "reservations", label: "我的预约"},
    {value: "violations", label: "违约记录"},
];

export const WORKSPACE_FILTER_LABELS: Record<string, string> = {
    onDate: "日期",
    building: "场馆",
    room: "房间",
    floor: "楼层",
    hour: "时长",
    startMin: "开始时间",
    endMin: "结束时间",
    power: "电源",
    window: "靠窗",
};

/** 座位工作台的去框化浅色画布、纯白卡片、浅灰输入框与轻量强调色。 */
export const LIBRARY_COLORS = {
    pageBackground: "#F6F8FB",
    cardBackground: "#FFFFFF",
    inputBackground: "#F2F4F7",
    accentText: "#245B8F",
    accentSoft: "#E8F2FD",
    mutedTrack: "#D9DEE7",
    divider: "#E4E9F0",
} as const;

export interface SeatOccupancySummary {
    total: number | null;
    ratePercent: number | null;
    freePercent: number | null;
    tone: "good" | "tight" | "full" | "unknown";
}

export interface HoldingStatusMeta {
    label: string;
    tone: "available" | "busy" | "info";
}

export type RecordStatusTone = "active" | "success" | "warn" | "error" | "muted";

export interface ClassifiedSeatRecord {
    title: string;
    status: string;
    tone: RecordStatusTone;
    meta: string[];
}

export interface SeatCountSummary {
    total: number;
    selectable: number;
    free: number;
}

export function seatOccupancySummary(
    available: number | null,
    inUse: number | null,
): SeatOccupancySummary {
    if (available === null || inUse === null) {
        return {total: null, ratePercent: null, freePercent: null, tone: "unknown"};
    }
    const total = available + inUse;
    if (total === 0) {
        return {total: 0, ratePercent: null, freePercent: null, tone: "unknown"};
    }
    const ratePercent = Math.round((inUse / total) * 100);
    const freePercent = 100 - ratePercent;
    const tone = available === 0 ? "full" : freePercent < 15 ? "tight" : "good";
    return {total, ratePercent, freePercent, tone};
}

export function formatClockTime(iso: string | undefined): string {
    if (!iso) return "";
    const parsed = dayjs(iso);
    return parsed.isValid() ? parsed.format("HH:mm:ss") : "";
}

export function holdingStatusMeta(rawStatus: string): HoldingStatusMeta {
    const label = rawStatus.trim() || "状态待确认";
    if (/(不可|已借|借出|预约|损坏|遗失|丢失|剔除|装订|注销)/.test(label)) {
        return {label, tone: "busy"};
    }
    if (/(可借|在馆)/.test(label)) {
        return {label, tone: "available"};
    }
    return {label, tone: "info"};
}

const RECORD_STATUS_RULES: {pattern: RegExp; tone: RecordStatusTone}[] = [
    {pattern: /违约|逾期|超时|未签到|黑名单/, tone: "error"},
    {pattern: /已取消|取消预约|无效|已关闭/, tone: "muted"},
    {pattern: /生效中|使用中|已签到|监督中|暂离/, tone: "active"},
    {pattern: /已预约|预约成功|待签到/, tone: "success"},
    {pattern: /已结束|已离开|已完成|签退/, tone: "warn"},
];

export function classifySeatRecord(row: readonly string[]): ClassifiedSeatRecord {
    const clean = row.map(cell => cell.trim()).filter(Boolean);
    if (!clean.length) {
        return {title: "未知记录", status: "", tone: "muted", meta: []};
    }
    let statusIndex = -1;
    let tone: RecordStatusTone = "muted";
    for (let i = clean.length - 1; i >= 0; i -= 1) {
        const matched = RECORD_STATUS_RULES.find(rule => rule.pattern.test(clean[i]));
        if (matched && clean[i].length <= 24) {
            statusIndex = i;
            tone = matched.tone;
            break;
        }
    }
    if (clean.length === 1) {
        return {
            title: clean[0],
            status: statusIndex === 0 ? clean[0] : "",
            tone,
            meta: [],
        };
    }
    const titleIndex = statusIndex === 0 ? 1 : 0;
    return {
        title: clean[titleIndex],
        status: statusIndex >= 0 ? clean[statusIndex] : "",
        tone,
        meta: clean.filter((_, index) => index !== statusIndex && index !== titleIndex),
    };
}

export function countSeatsSummary<T extends {state: string; disabled: boolean}>(
    list: readonly T[],
): SeatCountSummary {
    let total = 0;
    let selectable = 0;
    let free = 0;
    for (const seat of list) {
        total += 1;
        if (!seat.disabled) selectable += 1;
        if (!seat.disabled && seat.state === "free") free += 1;
    }
    return {total, selectable, free};
}

export function countLayoutSummary<T extends {state: string; disabled: boolean}>(
    board: readonly (readonly (T | null)[])[],
): SeatCountSummary {
    const flat: T[] = [];
    for (const row of board) {
        for (const seat of row) {
            if (seat) flat.push(seat);
        }
    }
    return countSeatsSummary(flat);
}
