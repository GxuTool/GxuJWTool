import {useCallback, useState} from "react";
import {attendanceMachine} from "@/core/auth/provider/attendance/attendanceMachine.ts";
import {attendanceAuthStore} from "@/core/auth/store.ts";
import {useJwAccount} from "@/core/auth/provider/Jw/hooks/useJwAccount.ts";

/**
 * 考勤账号 Hook：学号直接复用教务学号，密码首帧 0ms 同步从 attendanceAuthStore 读取。
 */
export function useAttendanceAccount() {
    const {username} = useJwAccount();
    const initial = attendanceAuthStore.getAccount();
    const [password, setPassword] = useState(initial?.password ?? "");

    const saveAccount = useCallback(
        async (u?: string, p?: string) => {
            const nextUsername = (u ?? username).trim();
            const nextPassword = (p ?? password).trim();
            await attendanceMachine.saveAccount({username: nextUsername, password: nextPassword});
            setPassword(nextPassword);
        },
        [username, password],
    );

    return {username, password, setPassword, hydrating: false, saveAccount};
}
