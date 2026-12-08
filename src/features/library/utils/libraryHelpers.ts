import dayjs from "dayjs";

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

export function seatOccupancySummary(
    available: number | null,
    inUse: number | null,
): SeatOccupancySummary {
    if (available === null || inUse === null) {
        return {total: null, ratePercent: null, freePercent: null, tone: "unknown"};
    }
    const total = available + inUse;
    if (total === 0) {
        return {total: 0, ratePercent: 0, freePercent: 0, tone: "full"};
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
