import {desc, eq, sql} from "drizzle-orm";
import {db, initDB} from "@/core/db";
import {todoItems, todoLists} from "@/core/schema";
import {
    createTodoItemSchema,
    updateTodoItemSchema,
    type CreateTodoItemInput,
    type TodoDetail,
    type TodoListTarget,
    type UpdateTodoItemInput,
} from "../type/todo";
import {endOfTodoDay, todoDayKey} from "../utils/todoDates";
import {getList} from "./todoRepo";
import {todoScope} from "./todoScopes";

/** 返回同一视图的未完成和已完成事项。自定义清单已删除时返回空值。 */
export async function listDetail(target: TodoListTarget, now: Date): Promise<TodoDetail | null> {
    await initDB();
    const list = target.kind === "custom" ? await getList(target.listId) : null;
    if (target.kind === "custom" && !list) return null;

    const items = await db
        .select({
            id: todoItems.id,
            title: todoItems.title,
            note: todoItems.note,
            dueAt: todoItems.dueAt,
            listId: todoItems.listId,
            listName: todoLists.name,
            isCompleted: todoItems.isCompleted,
            isImportant: todoItems.isImportant,
            myDayDate: todoItems.myDayDate,
            completedAt: todoItems.completedAt,
        })
        .from(todoItems)
        .leftJoin(todoLists, eq(todoItems.listId, todoLists.id))
        .where(todoScope(target, todoDayKey(now)).where)
        .orderBy(desc(todoItems.completedAt), desc(todoItems.id));
    return {list, items};
}

/** 按当前视图追加事项。检查自定义清单存在性与插入在同一条 SQL 中完成。 */
export async function createItem(target: TodoListTarget, input: CreateTodoItemInput): Promise<void> {
    const values = createTodoItemSchema.parse(input);
    await initDB();
    const now = new Date();
    const {defaultDraft} = todoScope(target, todoDayKey(now));
    const {listId, myDayDate} = defaultDraft;
    const important = Number(values.isImportant ?? defaultDraft.isImportant);
    const dueAt = values.dueAt === null ? null : endOfTodoDay(values.dueAt).getTime();
    const timestamp = now.getTime();
    const result = await db.run(sql`
        insert into ${todoItems} (listId, title, note, dueAt, isImportant, myDayDate, createdAt, updatedAt)
        select ${listId}, ${values.title}, ${values.note}, ${dueAt}, ${important}, ${myDayDate}, ${timestamp}, ${timestamp}
        where ${listId} is null or exists (select 1 from ${todoLists} where id = ${listId})
    `);
    if (result.rowsAffected === 0) throw new Error("清单已删除");
}

/** 完成状态和完成时间在同一次写入中变更，撤回时清除完成时间。 */
export async function toggleItem(id: number, isCompleted: boolean): Promise<void> {
    await initDB();
    const now = new Date();
    const result = await db
        .update(todoItems)
        .set({isCompleted, completedAt: isCompleted ? now : null, updatedAt: now})
        .where(eq(todoItems.id, id))
        .run();
    if (result.rowsAffected === 0) throw new Error("事项已删除");
}

/** 仅修改给定字段。加入我的一天以提交时的当地日期为准。 */
export async function updateItem(id: number, input: UpdateTodoItemInput): Promise<void> {
    const {inMyDay, dueAt, ...values} = updateTodoItemSchema.parse(input);
    await initDB();
    const now = new Date();
    const result = await db
        .update(todoItems)
        .set({
            ...values,
            dueAt: dueAt ? endOfTodoDay(dueAt) : dueAt,
            myDayDate: inMyDay === undefined ? undefined : inMyDay ? todoDayKey(now) : null,
            updatedAt: now,
        })
        .where(eq(todoItems.id, id))
        .run();
    if (result.rowsAffected === 0) throw new Error("事项已删除");
}

/** 删除指定事项，重复调用时保持已删除状态。 */
export async function removeItem(id: number): Promise<void> {
    await initDB();
    await db.delete(todoItems).where(eq(todoItems.id, id)).run();
}
