import type {
    CreateTodoListInput,
    SmartListKey,
    TodoListIcon,
} from "../type/todo";

export const SMART_LISTS = [
    {key: "my_day", title: "我的一天", icon: "weather-sunny"},
    {key: "important", title: "重要", icon: "star-outline"},
    {key: "tasks", title: "任务", icon: "inbox-outline"},
] as const satisfies ReadonlyArray<{
    key: SmartListKey;
    title: string;
    icon: string;
}>;

export const SEEDED_LISTS = [
    {name: "课程小作业", icon: "book-open-variant"},
    {name: "实践大作业", icon: "flask-outline"},
    {name: "社团活动", icon: "account-group-outline"},
] as const satisfies readonly CreateTodoListInput[];

export const TODO_ICON_LABELS: Record<TodoListIcon, string> = {
    "format-list-bulleted": "清单",
    "book-open-variant": "书本",
    "flask-outline": "烧瓶",
    "account-group-outline": "团队",
    "pencil-outline": "铅笔",
    "calendar-outline": "日历",
};

export const TODO_COLOR_OPTIONS = [
    {label: "跟随主题色", value: null},
    {label: "湖蓝", value: "#1976A3"},
    {label: "松绿", value: "#187C64"},
    {label: "琥珀", value: "#A65D11"},
    {label: "玫瑰", value: "#B93860"},
    {label: "鸢尾紫", value: "#7651AC"},
] as const;
