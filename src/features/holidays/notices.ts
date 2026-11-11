export interface HolidayItem {
    name: string;
    range: string;
    detail: string;
    workSchedule?: string;
}

export interface HolidayNotice {
    title: string;
    docNumber?: string;
    recipients: string;
    intro: string;
    holidays: HolidayItem[];
    footer: string;
    issuer: string;
    date: string;
}

export type HolidayTab = "national" | "local";

export const NOTICES: Record<HolidayTab, HolidayNotice> = {
    national: {
        title: "国务院办公厅关于2027年\n部分节假日安排的通知",
        docNumber: "国办发明电〔2026〕10号",
        recipients: "各省、自治区、直辖市人民政府，国务院各部委、各直属机构：",
        intro: " 经国务院批准，现将2027年元旦、春节、清明节、劳动节、端午节、中秋节和国庆节放假调休日期的具体安排通知如下。",
        holidays: [
            {name: "元旦", range: "1月1日至3日", detail: "共3天"},
            {
                name: "春节",
                range: "2月5日至13日",
                detail: "共9天",
                workSchedule: "1月31日（周日）、2月14日（周日）上班",
            },
            {name: "清明节", range: "4月3日至5日", detail: "共3天"},
            {name: "劳动节", range: "5月1日至5日", detail: "共5天", workSchedule: "5月8日（周六）上班"},
            {name: "端午节", range: "6月9日", detail: "共1天"},
            {name: "中秋节", range: "9月15日", detail: "共1天"},
            {
                name: "国庆节",
                range: "10月1日至7日",
                detail: "共7天",
                workSchedule: "9月26日（周日）、10月9日（周六）上班",
            },
        ],
        footer: "    鼓励单位和个人结合落实带薪年休假等制度，实际形成较长假期，推动错峰出行。节假日期间，各地区、各部门要妥善安排好值班和安全、保卫、疫情防控等工作，遇有重大突发事件，要按规定及时报告并妥善处置，确保人民群众祥和平安度过节日假期。",
        issuer: "国务院办公厅",
        date: "2026年11月5日",
    },
    local: {
        title: "广西壮族自治区人民政府办公厅关于\n2026年广西三月三放假的通知",
        recipients: "各市、县人民政府，自治区人民政府各组成部门、各直属机构：",
        intro: "     根据《广西壮族自治区少数民族习惯节日放假办法》（广西壮族自治区人民政府令第98号）精神，经自治区人民政府同意，现将2026年广西三月三放假有关事项通知如下：",
        holidays: [{name: "三月三", range: "4月17日至20日", detail: "共4天"}],
        footer: "   二、节假日期间，各地各部门要妥善安排好值班和安全、保卫等工作，遇有重大突发事件，要按规定妥善处置并及时报告，确保人民群众祥和平安度过节日假期。",
        issuer: "广西壮族自治区人民政府办公厅",
        date: "2026年3月4日",
    },
};
