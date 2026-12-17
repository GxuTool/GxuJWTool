import CookieManager from "@preeternal/react-native-cookie-manager";
import type {AttendanceSession} from "@/core/auth/provider/attendance/attendance.type.ts";
import {createAccountStore} from "@/core/auth/engine/createAccountStore.ts";

export const jwAuthStore = createAccountStore<{
    studentId: string;
    session: string;
    route: string;
}>({
    accountKey: "auth:jw:account",
    sessionKey: "auth:jw:session",
    onClearSession: () => CookieManager.clearAll(),
    onAccountSwitch: () => attendanceAuthStore.clearSession(),
});

export const unifiedAuthStore = createAccountStore<{
    cookie: string;
    studentId?: string;
}>({
    accountKey: "auth:unified:account",
    sessionKey: "auth:unified:session",
});

export const attendanceAuthStore = createAccountStore<AttendanceSession>({
    accountKey: "auth:attendance:account",
    sessionKey: "auth:attendance:session",
});
