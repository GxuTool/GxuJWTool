import {and, count, eq, sql} from "drizzle-orm";
import {db, initDB} from "@/core/db";
import {todoItems, todoLists} from "@/core/schema";
import {mmkv} from "@/store/mmkv";
import {
    createTodoListSchema,
    DEFAULT_TODO_ICON,
    type CreateTodoListInput,
    type TodoListSummary,
    type TodoListInfo,
    type TodoOverview,
    todoListIcons,
} from "../type/todo";
import {SEEDED_LISTS} from "../utils/todoPresets";
import {todoDayKey} from "../utils/todoDates";
import {smartTodoScopes} from "./todoScopes";

const SEED_KEY = "todo:lists_seeded";
const activeItems = eq(todoItems.isCompleted, false);

/** 首次访问时补齐预置列表。单条 INSERT 原子检查空表并写入，MMKV 只在写入成功后置位。 */
export async function ensureSeeded(): Promise<void> {
    if (mmkv.getBoolean(SEED_KEY)) return;

    await initDB();
    const now = Date.now();
    const rows = SEEDED_LISTS.map(({name, icon}, index) => sql`(${name}, ${icon}, ${index}, ${now}, ${now})`);
    await db.run(sql`
        with presets(name, icon, sortOrder, createdAt, updatedAt) as (values ${sql.join(rows, sql`, `)})
        insert into ${todoLists} (name, icon, sortOrder, createdAt, updatedAt)
        select * from presets
        where not exists (select 1 from ${todoLists})
    `);
    mmkv.set(SEED_KEY, true);
}

/** 读取设备本地的清单与真实未完成数。我的一天按设备的当前自然日查询。 */
export async function listOverview(): Promise<TodoOverview> {
    await initDB();
    await ensureSeeded();

    const scopes = smartTodoScopes(todoDayKey());
    const [smartCounts] = await db
        .select({
            my_day: sql<number>`count(case when ${scopes.my_day.where} then 1 end)`,
            important: sql<number>`count(case when ${scopes.important.where} then 1 end)`,
            tasks: sql<number>`count(case when ${scopes.tasks.where} then 1 end)`,
        })
        .from(todoItems)
        .where(activeItems);
    const lists = await db
        .select({
            id: todoLists.id,
            name: todoLists.name,
            icon: todoLists.icon,
            color: todoLists.color,
            activeCount: count(todoItems.id),
        })
        .from(todoLists)
        .leftJoin(todoItems, and(eq(todoItems.listId, todoLists.id), activeItems))
        .groupBy(todoLists.id)
        .orderBy(todoLists.sortOrder, todoLists.id);

    return {
        smartCounts,
        lists: lists.map(list => ({...normalizeList(list), activeCount: list.activeCount})),
    };
}

function normalizeList({
    id,
    name,
    icon,
    color,
}: Pick<typeof todoLists.$inferSelect, "id" | "name" | "icon" | "color">): TodoListInfo {
    return {
        id,
        name,
        icon: todoListIcons.find(option => option === icon) ?? DEFAULT_TODO_ICON,
        color: /^#[0-9a-f]{6}$/i.test(color ?? "") ? color : null,
    };
}

/** 读取自定义清单名称、图标和强调色，清单已删除时返回空值。 */
export async function getList(id: number): Promise<TodoListInfo | null> {
    await initDB();
    const list = await db.select().from(todoLists).where(eq(todoLists.id, id)).get();
    return list ? normalizeList(list) : null;
}

/** 更新清单外观，保留其顺序和关联事项。 */
export async function updateList(id: number, input: CreateTodoListInput): Promise<void> {
    const values = createTodoListSchema.parse(input);
    await initDB();
    const result = await db
        .update(todoLists)
        .set({...values, updatedAt: new Date()})
        .where(eq(todoLists.id, id))
        .run();
    if (result.rowsAffected === 0) throw new Error("清单已删除");
}

/** SQLite 删除触发器在同一条语句中删除清单下的全部事项。 */
export async function removeList(id: number): Promise<void> {
    await initDB();
    await db.delete(todoLists).where(eq(todoLists.id, id)).run();
}

/** 校验并追加一个自定义清单。排序值在写入语句内计算，以支持并发创建。 */
export async function createList(input: CreateTodoListInput): Promise<TodoListSummary> {
    const values = createTodoListSchema.parse(input);
    await initDB();
    await ensureSeeded();

    const now = new Date();
    const [{id}] = await db
        .insert(todoLists)
        .values({
            ...values,
            sortOrder: sql`(select coalesce(max(sortOrder), -1) + 1 from ${todoLists})`,
            createdAt: now,
            updatedAt: now,
        })
        .returning({id: todoLists.id});

    return {...values, id, activeCount: 0};
}
