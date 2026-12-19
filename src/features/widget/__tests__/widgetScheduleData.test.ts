import {mmkv, mmkvStorage} from "@/store/mmkv";
import {getWidgetSchedule} from "../widgetScheduleData";
import {onPersonalScheduleChanged} from "../widgetStore";

jest.mock("@/core/db", () => ({}));
jest.mock("@preeternal/react-native-cookie-manager", () => ({}));
jest.mock("@/store/mmkv", () => ({
    mmkv: {getObject: jest.fn()},
    mmkvStorage: {addOnValueChangedListener: jest.fn()},
}));
jest.mock("@/features/courseSchedule/stores/startDayStore.ts", () => ({
    getStartDay: () => ({year: 2026, term: 1, day: "2026-09-07"}),
}));

const examKey = "examData:student:2026:1";
const exam = {course: "机器学习", classroom: "西3-406", time: "2026-09-07(08:15-09:25)"};
const cache = new Map<string, unknown>();

beforeEach(() => {
    cache.clear();
    cache.set("auth:jw:account", {username: "student", password: "fake"});
    jest.mocked(mmkv.getObject).mockImplementation(key => cache.get(key));
});

it("按实际时间混排，重叠时先在较早的结束点刷新", async () => {
    cache.set("personalSchedule", {
        theoryList: [{courseName: "软件安全", begin: 1, end: 2, weeks: [1], weekday: 1}],
    });
    cache.set(examKey, {exams: [exam, {...exam, time: "待定"}]});
    const data = await getWidgetSchedule(new Date(2026, 8, 7, 8, 10));
    expect(data.today.map(item => item.name)).toEqual(["软件安全", "机器学习"]);
    expect(data.next).toMatchObject({isExam: true, beginTime: "08:15", endTime: "09:25", room: "西3-406"});
    expect(data.nextRefreshAt).toBe(new Date(2026, 8, 7, 9, 25, 1).getTime());
    const after = await getWidgetSchedule(new Date(2026, 8, 7, 9, 25));
    expect(after.today.map(item => item.name)).toEqual(["软件安全"]);
});

it("只有考试时也能显示下一场、明日预告及进行中的考试", async () => {
    cache.set(examKey, {exams: [exam]});
    expect((await getWidgetSchedule(new Date(2026, 8, 5))).next?.date).toBe("2026-09-07");
    expect((await getWidgetSchedule(new Date(2026, 8, 6))).tomorrow).toHaveLength(1);
    expect((await getWidgetSchedule(new Date(2026, 8, 7, 9))).today).toHaveLength(1);
});

it("不显示其他账号、其他学期或已清空的考试", async () => {
    const now = new Date(2026, 8, 7);
    cache.set("examData:other:2026:1", {exams: [exam]});
    cache.set("examData:student:2026:2", {exams: [exam]});
    cache.set(examKey, {exams: []});
    expect((await getWidgetSchedule(now)).today).toEqual([]);
    cache.set(examKey, {exams: [exam]});
    cache.delete("auth:jw:account");
    expect((await getWidgetSchedule(now)).next).toBeNull();
});

it("考试缓存和账号变化会通知小组件，其他设置不会", () => {
    const refresh = jest.fn();
    onPersonalScheduleChanged(refresh);
    const [notify] = jest.mocked(mmkvStorage.addOnValueChangedListener).mock.calls[0];
    notify(examKey);
    notify("auth:jw:account");
    notify("app:theme:config");
    expect(refresh).toHaveBeenCalledTimes(2);
});
