import type {Schedule} from "gxu-tool-adapters/jw";

export type AdapterTheoryItem = Schedule["theoryList"][number];

export class CourseScheduleClass {
    schedule: Schedule;

    constructor(schedule: Schedule) {
        this.schedule = schedule;
    }

    getCourseListByWeek(week: number) {
        return this.schedule.theoryList
            .filter(c => c.weeks.includes(week))
            .reduce(
                (acc, c) => {
                    acc[c.weekday - 1].push(c);
                    return acc;
                },
                [[], [], [], [], [], [], []] as Schedule["theoryList"][],
            );
    }
}

export class CourseClass {
    _ori: AdapterTheoryItem;

    constructor(ori: AdapterTheoryItem | CourseClass) {
        this._ori = ori instanceof CourseClass ? ori._ori : ori;
    }
}
