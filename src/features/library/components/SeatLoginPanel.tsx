import React, {useCallback, useEffect, useRef, useState} from "react";
import {ActivityIndicator, Image, StyleSheet, TextInput, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import axios from "axios";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {useUnToast} from "@/components/un-ui/UnToast.tsx";
import {Color} from "@/shared/color.ts";
import {librarySeatApi} from "../api/seatWorkspaceApi.ts";
import type {SeatChallenge} from "../api/types.ts";
import {useSeatSessionStore} from "../store/useSeatSessionStore.ts";

interface SeatLoginPanelProps {
    notice?: string;
}

export function SeatLoginPanel({notice}: SeatLoginPanelProps) {
    const {theme} = useTheme();
    const {createToast} = useUnToast();
    const savedAccount = useSeatSessionStore(s => s.savedAccount);
    const savedPassword = useSeatSessionStore(s => s.savedPassword);
    const setSession = useSeatSessionStore(s => s.setSession);
    const saveCredentials = useSeatSessionStore(s => s.saveCredentials);

    const [account, setAccount] = useState(savedAccount);
    const [password, setPassword] = useState(savedPassword);
    const [showPassword, setShowPassword] = useState(false);
    const [answer, setAnswer] = useState("");
    const [challenge, setChallenge] = useState<SeatChallenge | null>(null);
    const [captchaLoading, setCaptchaLoading] = useState(false);
    const [signingIn, setSigningIn] = useState(false);
    const [error, setError] = useState(notice ?? "");

    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (notice) setError(notice);
    }, [notice]);

    const loadCaptcha = useCallback(async (clearError = false) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        if (clearError) setError("");
        setCaptchaLoading(true);
        setChallenge(null);
        setAnswer("");
        try {
            const data = await librarySeatApi.getChallenge(controller.signal);
            if (!controller.signal.aborted) setChallenge(data);
        } catch (err) {
            if (axios.isCancel(err)) return;
            setError(err instanceof Error ? err.message : "获取馆方验证码失败");
        } finally {
            if (!controller.signal.aborted) setCaptchaLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCaptcha();
        return () => abortRef.current?.abort();
    }, [loadCaptcha]);

    const handleSignIn = async () => {
        if (signingIn || !challenge || !account.trim() || !password || !answer.trim()) return;
        setSigningIn(true);
        setError("");
        let ok = false;
        try {
            const trimmedAccount = account.trim();
            const res = await librarySeatApi.signIn({
                challenge: challenge.challenge,
                account: trimmedAccount,
                password,
                answer: answer.trim(),
            });
            ok = true;
            saveCredentials(trimmedAccount, password);
            setSession(res.session);
            const toast = createToast("馆方座位系统登录成功", undefined, "success");
            toast.close(2000);
        } catch (err) {
            if (!axios.isCancel(err)) {
                setError(err instanceof Error ? err.message : "登录馆方座位系统失败");
            }
        } finally {
            setSigningIn(false);
            setChallenge(null);
            setAnswer("");
            if (!ok) loadCaptcha();
        }
    };

    const inputBoxStyle = [
        styles.inputWrap,
        {
            borderColor: Color(theme.colors.grey3).setAlpha(0.5).rgbaString,
            backgroundColor: Color(theme.colors.background).setAlpha(0.7).rgbaString,
        },
    ];

    const canSubmit = Boolean(
        !signingIn && challenge && account.trim() && password && answer.trim(),
    );

    return (
        <UnCard style={styles.card}>
            <View style={styles.header}>
                <Icon name="shield-account-outline" size={20} color={theme.colors.primary} />
                <View style={styles.headerText}>
                    <Text style={[styles.title, {color: theme.colors.black}]}>登录馆方座位系统</Text>
                    <Text style={[styles.subtitle, {color: theme.colors.grey2}]}>
                        账号为身份证号，密码默认为身份证后六位
                    </Text>
                    <Text style={[styles.subtitle, {color: theme.colors.grey2}]}>
                        登录成功后自动保存在本地。
                    </Text>
                </View>
            </View>

            {error ? (
                <View
                    style={[
                        styles.errorBanner,
                        {backgroundColor: Color(theme.colors.error).setAlpha(0.12).rgbaString},
                    ]}>
                    <Icon name="alert-circle-outline" size={16} color={theme.colors.error} />
                    <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
                </View>
            ) : null}

            <View style={styles.fieldGroup}>
                <Text style={[styles.label, {color: theme.colors.grey1}]}>账号（身份证号）</Text>
                <View style={inputBoxStyle}>
                    <Icon name="card-account-details-outline" size={18} color={theme.colors.grey2} />
                    <TextInput
                        value={account}
                        onChangeText={setAccount}
                        placeholder="请输入图书馆座位系统账号"
                        placeholderTextColor={theme.colors.grey3}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={128}
                        style={[styles.input, {color: theme.colors.black}]}
                    />
                </View>
            </View>

            <View style={styles.fieldGroup}>
                <Text style={[styles.label, {color: theme.colors.grey1}]}>密码</Text>
                <View style={inputBoxStyle}>
                    <Icon name="lock-outline" size={18} color={theme.colors.grey2} />
                    <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="请输入密码"
                        placeholderTextColor={theme.colors.grey3}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={128}
                        style={[styles.input, {color: theme.colors.black}]}
                    />
                    <UnPressable onPress={() => setShowPassword(v => !v)}>
                        <Icon
                            name={showPassword ? "eye-off-outline" : "eye-outline"}
                            size={18}
                            color={theme.colors.grey2}
                        />
                    </UnPressable>
                </View>
            </View>

            <View style={styles.fieldGroup}>
                <Text style={[styles.label, {color: theme.colors.grey1}]}>验证码</Text>
                <View style={styles.captchaRow}>
                    <View style={[...inputBoxStyle, styles.captchaInputWrap]}>
                        <TextInput
                            value={answer}
                            onChangeText={setAnswer}
                            placeholder="输入验证码"
                            placeholderTextColor={theme.colors.grey3}
                            autoCapitalize="none"
                            autoCorrect={false}
                            maxLength={16}
                            returnKeyType="done"
                            onSubmitEditing={handleSignIn}
                            style={[styles.input, {color: theme.colors.black}]}
                        />
                    </View>
                    <UnPressable
                        style={[
                            styles.captchaBox,
                            {
                                borderColor: Color(theme.colors.grey3).setAlpha(0.5).rgbaString,
                                backgroundColor: Color(theme.colors.background).setAlpha(0.8).rgbaString,
                            },
                        ]}
                        disabled={captchaLoading || signingIn}
                        onPress={() => loadCaptcha(true)}>
                        {captchaLoading ? (
                            <ActivityIndicator size="small" color={theme.colors.primary} />
                        ) : challenge?.image ? (
                            <Image
                                source={{uri: challenge.image}}
                                style={styles.captchaImg}
                                resizeMode="contain"
                            />
                        ) : (
                            <Text style={{fontSize: 12, color: theme.colors.primary}}>点击刷新</Text>
                        )}
                    </UnPressable>
                </View>
            </View>

            <Button
                title={signingIn ? "正在登录馆方系统…" : "登录座位系统"}
                radius="md"
                loading={signingIn}
                disabled={!canSubmit}
                onPress={handleSignIn}
            />
        </UnCard>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 14,
        padding: 16,
        gap: 12,
    },
    header: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
    },
    headerText: {
        flex: 1,
        gap: 2,
    },
    title: {
        fontSize: 16,
        fontWeight: "700",
    },
    subtitle: {
        fontSize: 12,
        lineHeight: 18,
    },
    errorBanner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
    },
    errorText: {
        flex: 1,
        fontSize: 12.5,
        lineHeight: 18,
    },
    fieldGroup: {
        gap: 6,
    },
    label: {
        fontSize: 12.5,
        fontWeight: "600",
    },
    inputWrap: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        height: 42,
        gap: 8,
    },
    input: {
        flex: 1,
        fontSize: 14,
        paddingVertical: 0,
    },
    captchaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    captchaInputWrap: {
        flex: 1,
    },
    captchaBox: {
        width: 112,
        height: 42,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    captchaImg: {
        width: "100%",
        height: "100%",
    },
});
