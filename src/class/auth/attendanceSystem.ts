import {BaseClass} from "@/class/class.ts";
import {AttendanceSystemType as AST} from "@/type/api/auth/attendanceSystem.ts";

export interface TermAttendanceData {
    recordList: AST.AttendanceData[];
    calenderData: AST.Calendar;
}
export class AttendanceDataClass extends BaseClass<TermAttendanceData> implements TermAttendanceData {
    recordList!: AST.AttendanceData[];
    calenderData!: AST.Calendar;

    constructor(list: AST.AttendanceData[], calenderData: AST.Calendar) {
        super({
            recordList: list,
            calenderData,
        });
    }
}

export class AttendanceCourseClass extends BaseClass<AST.CourseItem> {
    constructor(ori: AST.CourseItem) {
        super(ori);
    }
}
