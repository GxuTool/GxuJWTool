import {z} from "zod";

export const todoListIcons = [
    "format-list-bulleted",
    "book-open-variant",
    "flask-outline",
    "account-group-outline",
    "pencil-outline",
    "calendar-outline",
] as const;

export const DEFAULT_TODO_ICON = todoListIcons[0];

export const createTodoListSchema = z.object({
    name: z.string().trim().min(1, "请输入列表名称").max(24, "列表名称最多 24 个字符"),
    icon: z.enum(todoListIcons).default(DEFAULT_TODO_ICON),
    color: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, "请选择有效的强调色")
        .nullable()
        .default(null),
});

export type CreateTodoListInput = z.input<typeof createTodoListSchema>;
export type TodoListIcon = (typeof todoListIcons)[number];
export type SmartListKey = "my_day" | "important" | "tasks";

export type TodoListTarget = {kind: "smart"; key: SmartListKey} | {kind: "custom"; listId: number};

export type TodoListSummary = z.output<typeof createTodoListSchema> & {
    id: number;
    activeCount: number;
};

export type TodoOverview = {
    smartCounts: Record<SmartListKey, number>;
    lists: TodoListSummary[];
};

const itemFields = z.object({
    title: z.string().trim().min(1, "请输入事项标题").max(120, "标题最多 120 个字符"),
    note: z.string().trim().max(2000, "备注最多 2000 个字符"),
    dueAt: z.date().nullable(),
    isImportant: z.boolean(),
});

export const createTodoItemSchema = itemFields.extend({
    note: itemFields.shape.note.default(""),
    dueAt: itemFields.shape.dueAt.default(null),
    isImportant: itemFields.shape.isImportant.optional(),
});
export const updateTodoItemSchema = itemFields.partial().extend({inMyDay: z.boolean().optional()});
export type CreateTodoItemInput = z.input<typeof createTodoItemSchema>;
export type UpdateTodoItemInput = z.input<typeof updateTodoItemSchema>;
export type TodoItem = z.output<typeof itemFields> & {
    id: number;
    listId: number | null;
    listName: string | null;
    isCompleted: boolean;
    myDayDate: string | null;
    completedAt: Date | null;
};

export type TodoListInfo = Omit<TodoListSummary, "activeCount">;
export type TodoDetail = {list: TodoListInfo | null; items: TodoItem[]};
export type TodoStackParams = {TodoHome: undefined; TodoListDetail: TodoListTarget};
