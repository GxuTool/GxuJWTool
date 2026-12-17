import {useCallback, useRef, useState, useSyncExternalStore} from "react";
import {AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {attendanceAuthApi, attendanceMachine} from "@/core/auth/provider/attendance/attendanceMachine.ts";
import {attendanceAuthStore} from "@/core/auth/store.ts";
import {authBreaker} from "@/core/auth/engine/circuitBreaker.ts";

export function useAttendanceAuth() {
    const authState = useSyncExternalStore(attendanceMachine.subscribe, attendanceMachine.getState);
    const [loading, setLoading] = useState(false);
    const inFlightRef = useRef(false);
    const [captchaUri, setCaptchaUri] = useState<string>("");
    const [captchaCode, setCaptchaCode] = useState<string>("");
    const [captchaLoading, setCaptchaLoading] = useState<boolean>(false);
    const [challengeToken, setChallengeToken] = useState<string | null>(null);

    const refreshCaptcha = useCallback(async () => {
        // 图片与 token 是同一次 challenge，刷新开始后旧组合立即失效。
        setCaptchaUri("");
        setCaptchaCode("");
        setChallengeToken(null);
        setCaptchaLoading(true);
        try {
            const captcha = await attendanceAuthApi.getCaptcha();

            if (!captcha.challengeToken) {
                throw new Error("验证码会话创建失败，请重试");
            }

            setCaptchaUri(captcha.imageUrl);
            setCaptchaCode(captcha.text ?? "");
            setChallengeToken(captcha.challengeToken);

            return captcha;
        } finally {
            setCaptchaLoading(false);
        }
    }, []);

    const refreshState = useCallback(async () => {
        return attendanceMachine.refreshToken();
    }, []);

    const login = useCallback(
        async (username: string, password: string, code: string) => {
            if (inFlightRef.current) return;

            if (!challengeToken) {
                throw new Error("验证码已失效，请刷新验证码");
            }

            inFlightRef.current = true;
            setLoading(true);

            const account = {username: username.trim(), password: password.trim()};

            try {
                const session = await attendanceAuthApi.login({
                    username: account.username,
                    password: account.password,
                    captchaCode: code,
                    ticket: challengeToken,
                });

                await attendanceMachine.saveAccount(account);
                attendanceAuthStore.setSession({...session, studentId: account.username});
                setChallengeToken(null);
                authBreaker.reset("attendance");

                const state = attendanceMachine.setState({
                    status: AuthStateMap.Authenticated,
                    account,
                });
                return {state, session};
            } catch (error) {
                // 验证码 challenge 在登录尝试后不再复用。
                setChallengeToken(null);
                attendanceMachine.setState({
                    status: AuthStateMap.HasAccountNotAuthenticated,
                    account,
                });
                throw error;
            } finally {
                inFlightRef.current = false;
                setLoading(false);
            }
        },
        [challengeToken],
    );

    return {
        authState,
        loading,
        login,
        refreshState,
        refreshCaptcha,
        captchaLoading,
        captchaUri,
        captchaCode,
        setCaptchaCode,
    };
}
