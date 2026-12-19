import React, {useCallback, useEffect, useState} from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {useRoute} from "@react-navigation/native";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {SeatAreasPanel} from "../components/SeatAreasPanel.tsx";
import {SeatLoginPanel} from "../components/SeatLoginPanel.tsx";
import {SeatWorkspacePanel} from "../components/SeatWorkspacePanel.tsx";
import {useSeatSessionStore} from "../store/useSeatSessionStore.ts";
import {LIBRARY_COLORS} from "../utils/libraryHelpers.ts";

type SeatTab = "areas" | "booking";

const SEAT_TABS = [
    {value: "areas", label: "分区余位", icon: "floor-plan"},
    {value: "booking", label: "座位预约", icon: "calendar-check-outline"},
] as const;

export function LibrarySeatsScreen() {
    const route = useRoute<any>();
    const {theme} = useTheme();
    const session = useSeatSessionStore(s => s.session);
    const clearSession = useSeatSessionStore(s => s.clearSession);

    const [activeTab, setActiveTab] = useState<SeatTab>(
        route.params?.tab === "booking" ? "booking" : "areas",
    );
    const [expiredNotice, setExpiredNotice] = useState("");
    const [loginRequested, setLoginRequested] = useState(route.params?.showLogin === true);

    useEffect(() => {
        if (route.params?.tab === "areas") {
            setActiveTab("areas");
        } else if (route.params?.tab === "booking" || route.params?.showLogin === true) {
            setActiveTab("booking");
        }
        setLoginRequested(route.params?.showLogin === true);
    }, [route.params?.showLogin, route.params?.tab]);

    const handleSessionExpired = useCallback(() => {
        clearSession();
        setExpiredNotice("馆方座位登录已过期，请重新登录。");
    }, [clearSession]);

    const handleSignedOut = useCallback(() => {
        clearSession();
        setExpiredNotice("");
    }, [clearSession]);

    /** 登录成功后收起强制登录表单，恢复显示馆方座位工作台。 */
    const handleSignedIn = useCallback(() => {
        setExpiredNotice("");
        setLoginRequested(false);
    }, []);

    return (
        <View style={styles.root}>
            <View style={styles.tabWrap}>
                <UnCard style={styles.tabCard}>
                    <View style={styles.tabRow}>
                        {SEAT_TABS.map(tab => {
                            const active = activeTab === tab.value;
                            const tint = active ? theme.colors.primary : theme.colors.grey2;
                            return (
                                <UnPressable
                                    key={tab.value}
                                    style={[
                                        styles.tabItem,
                                        active && {
                                            backgroundColor: Color(theme.colors.primary)
                                                .setAlpha(0.14)
                                                .rgbaString,
                                        },
                                    ]}
                                    onPress={() => setActiveTab(tab.value)}>
                                    <Icon name={tab.icon} size={17} color={tint} />
                                    <Text style={[styles.tabLabel, {color: tint}]}>{tab.label}</Text>
                                </UnPressable>
                            );
                        })}
                    </View>
                </UnCard>
            </View>

            {activeTab === "areas" ? (
                <SeatAreasPanel onQuickBook={() => setActiveTab("booking")} />
            ) : (
                <ScrollView contentContainerStyle={styles.bookingContainer}>
                    {session && !loginRequested ? (
                        <SeatWorkspacePanel
                            session={session}
                            onSessionExpired={handleSessionExpired}
                            onSignedOut={handleSignedOut}
                        />
                    ) : (
                        <SeatLoginPanel notice={expiredNotice} onSignedIn={handleSignedIn} />
                    )}
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: LIBRARY_COLORS.pageBackground,
    },
    tabWrap: {
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 12,
    },
    tabCard: {
        borderRadius: 14,
        padding: 6,
    },
    tabRow: {
        flexDirection: "row",
        gap: 6,
    },
    tabItem: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        height: 40,
        borderRadius: 10,
    },
    tabLabel: {
        fontSize: 14,
        fontWeight: "600",
    },
    bookingContainer: {
        paddingHorizontal: 14,
        paddingBottom: 20,
    },
});
