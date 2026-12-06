import {eq, isNull, type SQL} from "drizzle-orm";
import {todoItems} from "@/core/schema";
import type {SmartListKey, TodoListTarget} from "../type/todo";

type Defaults = {listId: number | null; isImportant: boolean; myDayDate: string | null};
type Scope = {where: SQL; defaultDraft: Defaults};
const inbox = {listId: null, isImportant: false, myDayDate: null};

/** 智能清单的过滤条件与新增默认值。总览计数和详情共用这些条件。 */
export function smartTodoScopes(today: string): Record<SmartListKey, Scope> {
    return {
        my_day: {where: eq(todoItems.myDayDate, today), defaultDraft: {...inbox, myDayDate: today}},
        important: {where: eq(todoItems.isImportant, true), defaultDraft: {...inbox, isImportant: true}},
        tasks: {where: isNull(todoItems.listId), defaultDraft: inbox},
    };
}

export function todoScope(target: TodoListTarget, today: string): Scope {
    if (target.kind === "smart") return smartTodoScopes(today)[target.key];
    return {where: eq(todoItems.listId, target.listId), defaultDraft: {...inbox, listId: target.listId}};
}
