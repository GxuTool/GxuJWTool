import dayjs from "dayjs";
import moment, {type Moment} from "moment";
import type {SchoolTermValue} from "@/type/global.ts";
import {ensureStartDay, type TermStartDay} from "@/features/courseSchedule/repo/startDay.ts";
import {useStartDayStore} from "@/features/courseSchedule/stores/startDayStore.ts";
import {useEffect, useMemo} from "react";

export interface TermInfo {
    startDay: Moment;
    weekCount: number;
    isStarted: boolean;
    isEnded: boolean;
    year: number;
    term: number;
    /**
     * @Deprecated 由于早已准备好，所以永远返回true
     */
    ready: boolean;
}

function toLogicalTerm(term?: SchoolTermValue | string): 1 | 2 | null {
    if (term === 1 || term === 3 || term === "1" || term === "3") return 1;
    if (term === 2 || term === 12 || term === "2" || term === "12") return 2;
    return null;
}

function toTermInfo(term: TermStartDay): TermInfo {
    const startDay = dayjs(term.day);
    const endDay = startDay.add(term.week, "week");
    const now = dayjs();

    return {
        startDay: moment(term.day),
        weekCount: term.week,
        isStarted: !now.isBefore(startDay, "day"),
        isEnded: now.isAfter(endDay, "day"),
        year: term.year,
        term: term.term,
        ready: true,
    };
}

/**
 * 读取学期开学信息。传入 year/term 时查询明确学期；不传时返回当前或下一个学期。
 * term 同时兼容旧教务码 3/12 与逻辑码 1/2，向外始终返回逻辑码。
 * 【read only】不应在这里写入信息。
 */
export function useStartDay(year?: number, term?: SchoolTermValue | string): TermInfo {
    const logicalTerm = toLogicalTerm(term);
    const terms = useStartDayStore(s => s.terms);

    useEffect(() => {
        if (!terms.length) {
            ensureStartDay();
        }
    }, [terms.length]);

    // 计划要返回的就是这个学期
    const target = useMemo((): TermStartDay => {
        if (year && logicalTerm) {
            return (
                terms.find(t => t.year === year && t.term === logicalTerm) ??
                ({
                    year,
                    term,
                    day: term === 1 ? `${year}-09-07` : `${year + 1}-03-01`,
                    week: 20,
                    is_current: false,
                } as TermStartDay)
            );
        } else {
            return terms.find(t => t.is_current) ?? terms[0];
        }
    }, [terms, year, logicalTerm]);

    return useMemo(() => toTermInfo(target), [target]);
}
