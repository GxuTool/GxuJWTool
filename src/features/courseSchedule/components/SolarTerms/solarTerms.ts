import type {MaterialDesignIconsIconName} from "@react-native-vector-icons/material-design-icons";

// 每行依次为节气底色、强调色和文字色。
export const termColors = {
    立春: {surface: "#DCEEDB", accent: "#46754C", ink: "#233F2E"},
    雨水: {surface: "#D8EBEE", accent: "#386E80", ink: "#233E4B"},
    惊蛰: {surface: "#E5ECD0", accent: "#596C2C", ink: "#38432B"},
    春分: {surface: "#F1E2EA", accent: "#91566F", ink: "#523644"},
    清明: {surface: "#D9ECE7", accent: "#3C7565", ink: "#284C42"},
    谷雨: {surface: "#DCEAD1", accent: "#537640", ink: "#33492A"},
    立夏: {surface: "#D3EDE1", accent: "#34755A", ink: "#204B3B"},
    小满: {surface: "#ECECC8", accent: "#686E2D", ink: "#404522"},
    芒种: {surface: "#F2E7C3", accent: "#856724", ink: "#55431F"},
    夏至: {surface: "#F7E6B7", accent: "#99651F", ink: "#553B1C"},
    小暑: {surface: "#F8DED0", accent: "#A5593B", ink: "#5A382C"},
    大暑: {surface: "#F6D6CF", accent: "#A44739", ink: "#5B302C"},
    立秋: {surface: "#EFE1C9", accent: "#866638", ink: "#4F402B"},
    处暑: {surface: "#E5E7D4", accent: "#626E48", ink: "#3D4831"},
    白露: {surface: "#DDE9EB", accent: "#4C7180", ink: "#304956"},
    秋分: {surface: "#F1DDCA", accent: "#945F38", ink: "#573B28"},
    寒露: {surface: "#DBE2ED", accent: "#586D8C", ink: "#35445D"},
    霜降: {surface: "#EED9D5", accent: "#91564F", ink: "#543731"},
    立冬: {surface: "#DCE1EB", accent: "#526482", ink: "#303D53"},
    小雪: {surface: "#E3EDF9", accent: "#245F8C", ink: "#183653"},
    大雪: {surface: "#D8EAF4", accent: "#376F91", ink: "#213F56"},
    冬至: {surface: "#E1DFF0", accent: "#685B8C", ink: "#403552"},
    小寒: {surface: "#D6E7E9", accent: "#376D75", ink: "#24464B"},
    大寒: {surface: "#DBE0F0", accent: "#4D6092", ink: "#2C3859"},
} as const;

export interface SolarTerm {
    name: keyof typeof termColors;
    icon: MaterialDesignIconsIconName;
    description: string;
    poem: {lines: string[]; author: string; title: string};
}

const terms = {
    lesserSnow: {
        name: "小雪",
        icon: "snowflake",
        description: "小雪，冬季第二个节气。此时气温下降，北方渐有降雪，南方也日益寒冷，万物趋于收敛，天气愈发清寒。",
        poem: {
            lines: ["霜露既降，木叶尽脱。", "人影在地，仰见明月。"],
            author: "苏轼",
            title: "后赤壁赋",
        },
    },
    greaterSnow: {
        name: "大雪",
        icon: "snowflake",
        description:
            "大雪，冬季第三个节气。此时气温显著下降、降水量比秋天与初冬时增多。华南一般不会下雪，但寒潮南下时气温也会大幅下降。",
        poem: {lines: ["采薇采薇，薇亦刚止，", "曰归曰归，岁亦阳止。"], author: "", title: "诗经·小雅·采薇"},
    },
} satisfies Record<string, SolarTerm>;

export const solarCalendar: Partial<Record<string, SolarTerm>> = {
    "2026-11-22": terms.lesserSnow,
    "2026-12-7": terms.greaterSnow,
};

export function beijingDate(now = Date.now()) {
    return new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
}
