import dayjs, {type ConfigType} from "dayjs";

/** 转成设备当地日期，供我的一天查询和跨日刷新使用。 */
export function todoDayKey(date = new Date()): string {
    return dayjs(date).format("YYYY-MM-DD");
}

/** 截止日期保留到当地日末，避免时区转换把日期移到隔天。 */
export function endOfTodoDay(date: ConfigType): Date {
    return dayjs(date).endOf("day").toDate();
}

/** 下周一是下一自然周的周一，周一当天也会返回七天之后。 */
export function quickDueDates(now: Date) {
    const today = dayjs(now);
    return [
        {label: "今天", date: endOfTodoDay(today)},
        {label: "明天", date: endOfTodoDay(today.add(1, "day"))},
        {label: "下周一", date: endOfTodoDay(today.add(7 - ((today.day() + 6) % 7), "day"))},
    ];
}

export function formatTodoDue(date: Date, now: Date): string {
    return dayjs(date).format(date.getFullYear() === now.getFullYear() ? "M月D日" : "YYYY年M月D日");
}
