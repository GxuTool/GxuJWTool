import {Animated, Easing, StyleSheet, View} from "react-native";
import {UnPressable} from "@/components/un-ui";
import {useJwAuth} from "@/core/auth/provider/Jw/hooks/useJwAuth.ts";
import {useUnifiedAuth} from "@/core/auth/provider/unified/hook/useUnifiedAuth.ts";
import {useAttendanceAuth} from "@/core/auth/provider/attendance/hooks/useAttendanceAuth.ts";
import {AuthState, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import React, {useEffect, useRef} from "react";
import {StatusToneKey} from "@/core/theme/buildAppTheme.ts";
import {useAppTheme} from "@/core/theme/ThemeContext.tsx";

export function getAuthStatusTone(state: AuthState | undefined): {
    tone: StatusToneKey;
    pulsing?: boolean;
} {
    switch (state?.status) {
        case AuthStateMap.Authenticated:
            return {tone: "positive"};
        case AuthStateMap.Authenticating:
            return {tone: "info", pulsing: true};
        case AuthStateMap.HasAccountNotAuthenticated:
            // 弱网/验证码/刚启动用温和的琥珀黄；明确凭证失效才用红
            if (state.reason === "credentials") return {tone: "danger"};
            return {tone: "warning"};
        case AuthStateMap.NoAccount:
        default:
            return {tone: "neutral"};
    }
}

const StatusDot = ({state}: {state: AuthState}) => {
    const {tokens} = useAppTheme();
    const {tone, pulsing} = getAuthStatusTone(state);
    const palette = tokens.status[tone];
    const opacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (!pulsing) {
            opacity.setValue(1);
            return;
        }
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, {
                    toValue: 0.3,
                    duration: 500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ]),
        );
        opacity.setValue(1);
        loop.start();
        return () => loop.stop();
    }, [pulsing, opacity]);

    return (
        <Animated.View style={[styles.dotHalo, {backgroundColor: palette.bg, opacity: pulsing ? opacity : 1}]}>
            <View style={[styles.dotCore, {backgroundColor: palette.dot}]} />
        </Animated.View>
    );
};

export const AuthStatePoints = ({onPress}: {onPress: () => void}) => {
    const {tokens} = useAppTheme();

    const {authState: JWAuthState} = useJwAuth();
    const {authState: unifiedAuthState} = useUnifiedAuth();
    const {authState: attendanceAuthState} = useAttendanceAuth();

    return (
        <UnPressable onPress={onPress} hitSlop={8}>
            <View
                style={[
                    styles.pill,
                    {
                        backgroundColor: tokens.surface.pill,
                        borderColor: tokens.border.subtle,
                        borderRadius: tokens.radius.pill,
                    },
                ]}>
                <StatusDot state={JWAuthState} />
                <StatusDot state={unifiedAuthState} />
                <StatusDot state={attendanceAuthState} />
            </View>
        </UnPressable>
    );
};

const styles = StyleSheet.create({
    pill: {
        height: 24,
        paddingHorizontal: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderWidth: StyleSheet.hairlineWidth,
    },
    dotHalo: {
        width: 12,
        height: 12,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
    },
    dotCore: {
        width: 6,
        height: 6,
        borderRadius: 999,
    },
});
