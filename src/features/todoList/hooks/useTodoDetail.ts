import {useCallback, useRef, useState} from "react";
import * as itemRepo from "../repo/todoItemRepo";
import * as listRepo from "../repo/todoRepo";
import type {
    CreateTodoItemInput,
    CreateTodoListInput,
    TodoDetail,
    TodoItem,
    TodoListTarget,
    UpdateTodoItemInput,
} from "../type/todo";
import {useTodoRefresh} from "./useTodoRefresh";

/** 通用详情的读写状态。写入串行化，勾选和星标失败时恢复事项原值。 */
export function useTodoDetail(target: TodoListTarget) {
    const [data, setData] = useState<TodoDetail | null>(null);
    const [now, setNow] = useState(() => new Date());
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const request = useRef(0);
    const writing = useRef(false);
    const invalidate = useCallback(() => {
        request.current += 1;
    }, []);

    const reload = useCallback(async () => {
        if (writing.current) return;
        const current = ++request.current;
        const readAt = new Date();
        setNow(readAt);
        setLoading(true);
        setError(null);
        try {
            const detail = await itemRepo.listDetail(target, readAt);
            if (current === request.current) setData(detail);
        } catch {
            if (current === request.current) setError("暂时无法读取事项");
        } finally {
            if (current === request.current) setLoading(false);
        }
    }, [target]);
    useTodoRefresh(reload, invalidate);

    function patchItem(item: TodoItem) {
        setData(
            previous =>
                previous && {
                    ...previous,
                    items: previous.items.map(current => (current.id === item.id ? item : current)),
                },
        );
    }

    async function write(
        operation: () => Promise<void>,
        feedback?: {message: string; previous?: TodoItem; optimistic?: TodoItem},
    ): Promise<boolean> {
        if (writing.current) return false;
        writing.current = true;
        invalidate();
        setSaving(true);
        setLoading(false);
        setError(null);
        if (feedback?.optimistic) patchItem(feedback.optimistic);
        try {
            await operation();
        } catch {
            if (feedback?.previous) patchItem(feedback.previous);
            if (feedback) setError(feedback.message);
            return false;
        } finally {
            writing.current = false;
            setSaving(false);
        }
        reload();
        return true;
    }

    function toggleCompleted(item: TodoItem) {
        const isCompleted = !item.isCompleted;
        return write(() => itemRepo.toggleItem(item.id, isCompleted), {
            message: "完成状态保存失败，请重试",
            previous: item,
            optimistic: {...item, isCompleted, completedAt: isCompleted ? new Date() : null},
        });
    }

    function toggleImportant(item: TodoItem) {
        const isImportant = !item.isImportant;
        return write(() => itemRepo.updateItem(item.id, {isImportant}), {
            message: "星标保存失败，请重试",
            previous: item,
            optimistic: {...item, isImportant},
        });
    }

    return {
        data,
        now,
        loading,
        saving,
        error,
        reload,
        toggleCompleted,
        toggleImportant,
        createItem: (input: CreateTodoItemInput) => write(() => itemRepo.createItem(target, input)),
        updateItem: (id: number, input: UpdateTodoItemInput) => write(() => itemRepo.updateItem(id, input)),
        removeItem: (id: number) => write(() => itemRepo.removeItem(id)),
        updateList: (id: number, input: CreateTodoListInput) => write(() => listRepo.updateList(id, input)),
        removeList: (id: number) => write(() => listRepo.removeList(id), {message: "删除清单失败，请重试"}),
    };
}
