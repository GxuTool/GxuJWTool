import {class2023} from "@/features/electiveStrategy/utils/class2023.ts";
import {class2024} from "@/features/electiveStrategy/utils/class2024.ts";
import {class2025} from "@/features/electiveStrategy/utils/class2025.ts";
import {class2022} from "@/features/electiveStrategy/utils/class2022.ts";
import {class2021} from "@/features/electiveStrategy/utils/class2021.ts";
import {class2026} from "@/features/electiveStrategy/utils/class2026.ts";
import {z} from "zod";
import type {SelectedCourse} from "gxu-tool-adapters/jw";

export const getStrategy = (grade: number) => {
    if (grade === 2021) {
        return class2021;
    }
    if (grade === 2022) {
        return class2022;
    }
    if (grade === 2023) {
        return class2023;
    }
    if (grade === 2024) {
        return class2024;
    }
    if (grade === 2025) {
        return class2025;
    }
    if (grade === 2026) {
        return class2026;
    }
    return class2025;
};

// 只读取旧页需要的字段，保留其余字段以兼容已有的整份服务端缓存。
export const electiveProgressSchema = z.looseObject({
    studentId: z.string().min(1),
    grade: z.number().int(),
    complete: z.boolean(),
    isQualified: z.boolean().nullable(),
    remainingRequired: z.array(z.string()),
    requirements: z.array(
        z.looseObject({
            key: z.string(),
            actual: z.number(),
            required: z.number(),
            unit: z.enum(["credits", "courses", "modules", "ratio"]),
            passed: z.boolean().nullable(),
        }),
    ),
    courses: z.array(
        z.looseObject({
            courseId: z.string(),
            attempts: z.array(
                z.looseObject({
                    year: z.number(),
                    term: z.number(),
                    classId: z.string(),
                    status: z.enum(["passed", "failed", "pending", "voided", "review"]),
                    score: z.number().nullable(),
                }),
            ),
        }),
    ),
});

export type ElectiveProgress = z.infer<typeof electiveProgressSchema>;

const requirementKeys: Record<string, string> = {
    totalScore: "totalCredits",
    offlineScore: "offlineCredits",
    artScore: "art",
    hasLeadModule: "lead",
    hasEntModule: "entrepreneurship",
    specialModulesCount: "specialModules",
    tech: "lead",
};

/** 沿用原年级页面的标题、顺序和数值格式；每一项的数值、门槛和结论取自后端。 */
export function getElectiveSummary(progress: ElectiveProgress) {
    const strategy = getStrategy(progress.grade);
    const results = new Map(progress.requirements.map(item => [item.key, item]));
    const requirements = strategy.ui.requirements.map(({key, label}) => {
        const item = results.get(requirementKeys[key] ?? key);
        const passed = progress.complete ? (item?.passed ?? null) : null;
        if (!item) return {key, label, passed, value: "待核对"};
        const value =
            item.unit === "courses"
                ? passed === null
                    ? "待核对"
                    : passed
                      ? "已完成  "
                      : "未完成  "
                : `${item.actual} / ${item.required}  `;
        return {key, label: label.replace(/\(要求: [\d.]+\)$/, `(要求: ${item.required})`), passed, value};
    });
    return {
        name: strategy.name,
        requirements,
        remainingRequired: progress.remainingRequired,
        complete: progress.complete,
        isQualified: progress.complete ? progress.isQualified : null,
    };
}

/** 将后端已匹配的及格成绩放回原选课行，保留教务返回的课程分类、顺序和未出分文案。 */
export function getElectiveCourseRows(selected: SelectedCourse[], progress: ElectiveProgress) {
    const attemptKey = (courseId: string, year: number, term: number, classId: string) =>
        JSON.stringify([courseId.trim(), year, term, classId.trim()]);
    const scores = new Map<string, number | null>();
    for (const course of progress.courses) {
        for (const attempt of course.attempts) {
            const key = attemptKey(course.courseId, attempt.year, attempt.term, attempt.classId);
            scores.set(key, attempt.status === "passed" ? attempt.score : null);
        }
    }
    return selected
        .filter(course => course.selectionType === "通识选修课")
        .map((course, index) => {
            const key = attemptKey(course.courseId, course.year, course.term, course.classId);
            return {...course, rowKey: `${key}:${index}`, score: scores.get(key) ?? null};
        });
}
