import {useEffect, useState} from "react";
import type {Reschedule} from "gxu-tool-adapters/jw";
import {fetchReschedules} from "../../api/reschedules";

/** 详情区块按教学班挂载时发起查询，null 表示正在加载。 */
export function useReschedules(classId: string) {
    const [records, setRecords] = useState<Reschedule[] | "error" | null>(null);

    useEffect(() => {
        fetchReschedules(classId).then(setRecords, () => setRecords("error"));
    }, [classId]);

    return records;
}
