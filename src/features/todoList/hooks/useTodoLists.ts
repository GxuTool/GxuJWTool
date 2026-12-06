import {useCallback, useRef, useState} from "react";
import * as todoRepo from "../repo/todoRepo";
import type {CreateTodoListInput, TodoOverview} from "../type/todo";
import {useTodoRefresh} from "./useTodoRefresh";

/** 管理总览读写状态。页面聚焦、应用回前台和跨日时刷新未完成数。 */
export function useTodoLists() {
    const [overview, setOverview] = useState<TodoOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const currentRead = useRef(0);
    const writePending = useRef(false);

    const reload = useCallback(async () => {
        const request = ++currentRead.current;
        setLoading(true);
        setError(null);
        try {
            const data = await todoRepo.listOverview();
            if (request === currentRead.current) setOverview(data);
        } catch {
            if (request === currentRead.current) setError("暂时无法读取待办列表");
        } finally {
            if (request === currentRead.current) setLoading(false);
        }
    }, []);

    const invalidate = useCallback(() => {
        currentRead.current += 1;
    }, []);
    useTodoRefresh(reload, invalidate);

    /** 成功后立即展示已保存的列表。后续读库失败会由总览重试入口处理。 */
    async function createList(input: CreateTodoListInput): Promise<boolean> {
        if (writePending.current) return false;
        writePending.current = true;
        setSaving(true);
        try {
            const list = await todoRepo.createList(input);
            setOverview(previous => {
                if (!previous || previous.lists.some(item => item.id === list.id)) return previous;
                return {...previous, lists: [...previous.lists, list]};
            });
            reload();
            return true;
        } catch {
            return false;
        } finally {
            writePending.current = false;
            setSaving(false);
        }
    }

    return {overview, loading, error, saving, reload, createList};
}
