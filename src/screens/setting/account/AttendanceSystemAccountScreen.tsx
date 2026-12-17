import {ActivityIndicator, ScrollView, StyleSheet, View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {Button, Image, Input, Text, useTheme} from "@rneui/themed";
import React, {useEffect, useMemo, useState} from "react";
import {Icon} from "@/components/un-ui/Icon.tsx";
import {UnPressable} from "@/components/un-ui";
import {Account, AuthStateMap} from "@/core/auth/engine/auth.type.ts";
import {AuthState} from "@/core/auth/engine/createAuthCore.ts";
import {useWebView} from "@/hooks/app.ts";
import {useAttendanceAuth} from "@/core/auth/provider/attendance/hooks/useAttendanceAuth.ts";
import {useAttendanceAccount} from "@/core/auth/provider/attendance/hooks/useAttendanceAccount.ts";
import {FeatureCards, FeatureItem} from "@/screens/setting/account/components/FeatureCards.tsx";
import {Color} from "@/shared/color.ts";

function statusMeta(state: AuthState<Account>) {
    switch (state.status) {
        case AuthStateMap.NoAccount:
            return {label: "未配置账号", color: "#9CA3AF"};
        case AuthStateMap.HasAccountNotAuthenticated:
            return {
                label:
                    state.reason === "transport"
                        ? "暂时无法验证登录状态"
                        : state.reason === "captcha"
                          ? "验证码自动识别失败，请手动登录"
                          : "已保存账号（未登录/已失效）",
                color: "#F59E0B",
            };
        case AuthStateMap.Authenticating:
            return {label: "正在登录…", color: "#3B82F6"};
        case AuthStateMap.Authenticated:
            return {label: "已登录", color: "#10B981"};
        default:
            return {label: "未知状态", color: "#EF4444"};
    }
}

const ATT_FEATURES: FeatureItem[] = [
    {
        icon: "shield-account-outline",
        title: "与「酷学途」数据完全同步",
        desc: "对接学校课堂考勤系统，出勤记录、缺卡等状态与小程序实时一致。",
    },
    {
        icon: "shield-check-outline",
        title: "验证码内置 OCR 自动识别",
        desc: "服务端智能解析图形验证码并自动填入，如偶遇误识或OCR服务不稳定，轻触图片即可切换。",
    },
    {
        icon: "calendar-sync-outline",
        title: "首页大课表实时状态联动",
        desc: "考勤状态无缝嵌入日程表课程方块，签到进度与出勤状况一目了然，无需反复切屏。",
    },
    {
        icon: "wifi-check",
        title: "随时随地可查（免校园网）",
        desc: "官方网页限制必须连接校园网，APP 能在校外流量下也能顺畅查询。",
    },
];

export function AttendanceSystemAccountScreen() {
    const {openInWeb} = useWebView();
    const {theme} = useTheme();

    const {username, password, setPassword, hydrating} = useAttendanceAccount();
    const {authState, loading, login, refreshCaptcha, captchaUri, captchaLoading, captchaCode, setCaptchaCode} =
        useAttendanceAuth();

    const [showPwd, setShowPwd] = useState(false);

    const [result, setResult] = useState<{kind: "idle" | "success" | "error"; title: string; message?: string}>({
        kind: "idle",
        title: "",
    });

    const meta = useMemo(() => statusMeta(authState), [authState]);
    const busy = hydrating || loading;

    useEffect(() => {
        (async () => {
            try {
                await refreshCaptcha();
            } catch (e) {
                console.warn(e);
            }
        })();
    }, []);

    async function handleLogin() {
        const u = username.trim();
        const p = password.trim();
        const c = captchaCode.trim();

        if (!u || !p) {
            setResult({
                kind: "error",
                title: "输入无效",
                message: "账号或密码为空",
            });
            return;
        }
        if (c.length !== 4) {
            setResult({
                kind: "error",
                title: "输入无效",
                message: "请输入4位验证码",
            });
            return;
        }
        setResult({kind: "idle", title: ""});

        try {
            await login(u, p, c);
            setResult({
                kind: "success",
                title: "登录成功",
            });
        } catch (error: any) {
            setResult({
                kind: "error",
                title: "登录失败",
                message: error?.response?.data?.message ?? error?.message ?? "请检查密码或验证码",
            });

            await refreshCaptcha();
        }
    }

    return (
        <SafeAreaView style={styles.container} edges={["bottom"]}>
            <ScrollView>
                <View style={styles.card}>
                    {/* ── 状态指示器 ── */}
                    <View style={styles.cardTopRow}>
                        <View style={styles.statusDotWrap}>
                            <View style={[styles.statusDot, {backgroundColor: meta.color}]} />
                        </View>
                        <View style={styles.statusTextWrap}>
                            <Text style={styles.statusLabel}>当前状态</Text>
                            <Text style={[styles.statusValue, {color: meta.color}]}>{meta.label}</Text>
                        </View>
                        {busy && (
                            <View style={styles.spinnerWrap}>
                                <ActivityIndicator size="small" />
                            </View>
                        )}
                    </View>

                    {/* ── 结果反馈 ── */}
                    {result.kind !== "idle" && (
                        <View
                            style={[
                                styles.banner,
                                result.kind === "success" ? styles.bannerSuccess : styles.bannerError,
                            ]}>
                            <Text style={styles.bannerTitle}>{result.title}</Text>
                            {!!result.message && <Text style={styles.bannerMsg}>{result.message}</Text>}
                        </View>
                    )}

                    {/* ── 学号 ── */}
                    <Input
                        value={username}
                        label="学号（来自教务系统）"
                        autoCapitalize="none"
                        autoCorrect={false}
                        disabled={true}
                        inputStyle={styles.inputText}
                        labelStyle={styles.inputLabel}
                        containerStyle={styles.inputContainer}
                        leftIcon={<Icon type="fontawesome" name="user" size={16} style={styles.leftIcon} />}
                    />

                    {/* ── 密码 ── */}
                    <Input
                        value={password}
                        onChangeText={v => setPassword(v)}
                        label="密码"
                        placeholder="默认为身份证后6位"
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry={!showPwd}
                        disabled={busy}
                        inputStyle={styles.inputText}
                        labelStyle={styles.inputLabel}
                        containerStyle={styles.inputContainer}
                        leftIcon={<Icon name="lock" size={16} style={styles.leftIcon} />}
                        rightIcon={
                            <UnPressable
                                onPress={function () {
                                    return setShowPwd(function (s) {
                                        return !s;
                                    });
                                }}
                                disabled={busy}>
                                <Icon
                                    type="fontawesome"
                                    name={showPwd ? "eye-slash" : "eye"}
                                    size={18}
                                    style={styles.rightIcon}
                                />
                            </UnPressable>
                        }
                    />

                    {/* ── 验证码 ── */}
                    <Input
                        value={captchaCode}
                        onChangeText={v => setCaptchaCode(v)}
                        label="验证码"
                        placeholder="请输入验证码"
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={4}
                        disabled={busy}
                        inputStyle={styles.inputText}
                        labelStyle={styles.inputLabel}
                        containerStyle={styles.inputContainer}
                        leftIcon={<Icon name="shield-check-outline" size={16} style={styles.leftIcon} />}
                        rightIcon={
                            <UnPressable onPress={refreshCaptcha} disabled={busy || captchaLoading}>
                                {captchaUri ? (
                                    <Image
                                        style={styles.captchaImage}
                                        source={{uri: captchaUri}}
                                        PlaceholderContent={<ActivityIndicator />}
                                    />
                                ) : (
                                    <ActivityIndicator size="small" />
                                )}
                            </UnPressable>
                        }
                    />

                    {/* ── 按钮区 ── */}
                    <View style={styles.actions}>
                        <Button
                            onPress={handleLogin}
                            disabled={busy}
                            loading={busy}
                            radius={"lg"}
                            buttonStyle={{height: 40, gap: 10}}>
                            登录
                        </Button>
                        <Button
                            onPress={() => openInWeb("考勤系统", {uri: "https://yktuipweb.gxu.edu.cn/#/StudentHome"})}
                            disabled={busy}
                            radius="lg"
                            buttonStyle={{
                                height: 40,
                                gap: 10,
                                backgroundColor: Color(theme.colors.primary).setAlpha(
                                    theme.mode === "light" ? 0.12 : 0.2,
                                ).rgbaString,
                            }}
                            titleStyle={{
                                color: theme.colors.primary,
                                fontSize: 14,
                            }}>
                            在浏览器打开考勤系统（全天需要校园网）
                        </Button>
                    </View>

                    <FeatureCards authState={authState} items={ATT_FEATURES} />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: "5%",
    },
    card: {
        borderRadius: 16,
        padding: 14,
    },
    cardTopRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255,255,255,0.06)",
        marginBottom: 10,
    },
    statusDotWrap: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: "rgba(255,255,255,0.06)",
        alignItems: "center",
        justifyContent: "center",
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    statusTextWrap: {
        flex: 1,
    },
    statusLabel: {
        color: "#9CA3AF",
        fontSize: 12,
    },
    statusValue: {
        marginTop: 2,
        fontSize: 14,
        fontWeight: "700",
    },
    spinnerWrap: {
        width: 22,
        alignItems: "flex-end",
    },
    banner: {
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
        marginBottom: 8,
        borderWidth: 1,
    },
    bannerSuccess: {
        backgroundColor: "rgba(16,185,129,0.12)",
        borderColor: "rgba(16,185,129,0.35)",
    },
    bannerError: {
        backgroundColor: "rgba(239,68,68,0.12)",
        borderColor: "rgba(239,68,68,0.35)",
    },
    bannerTitle: {
        fontSize: 13,
        fontWeight: "800",
    },
    bannerMsg: {
        marginTop: 4,
        color: "#D1D5DB",
        fontSize: 12,
        lineHeight: 16,
    },
    inputContainer: {
        paddingHorizontal: 0,
        marginTop: 6,
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: "600",
    },
    inputText: {
        height: 60,
        fontSize: 18,
    },
    leftIcon: {
        paddingHorizontal: 6,
        color: "#9CA3AF",
    },
    rightIcon: {
        paddingHorizontal: 6,
        color: "#9CA3AF",
    },
    captchaImage: {
        width: 95,
        height: 25,
        borderRadius: 4,
    },
    actions: {
        gap: 10,
    },
    note: {
        marginVertical: 20,
        textAlign: "center",
        color: "gray",
        fontSize: 14,
    },
});
