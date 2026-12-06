import {endOfTodoDay, quickDueDates, todoDayKey} from "../todoDates";

describe("待办本地日期", () => {
    it("保存当地日期最后一毫秒", () => {
        const date = endOfTodoDay(new Date(2026, 10, 22, 8));
        expect(date).toEqual(new Date(2026, 10, 22, 23, 59, 59, 999));
        expect(todoDayKey(date)).toBe("2026-11-22");
    });

    it.each([
        [22, 23, 23],
        [23, 24, 30],
    ])("从 11 月 %i 日取明天和下一自然周的周一", (day, tomorrow, nextMonday) => {
        const dates = quickDueDates(new Date(2026, 10, day, 12)).map(option => option.date);
        expect(dates).toEqual([
            new Date(2026, 10, day, 23, 59, 59, 999),
            new Date(2026, 10, tomorrow, 23, 59, 59, 999),
            new Date(2026, 10, nextMonday, 23, 59, 59, 999),
        ]);
    });
});
