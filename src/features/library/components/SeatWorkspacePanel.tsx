import React from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {useSeatWorkspace} from "../hooks/useSeatWorkspace.ts";
import {LIBRARY_COLORS, WORKSPACE_VIEW_TABS} from "../utils/libraryHelpers.ts";
import {LibraryStateView} from "./LibraryStateView.tsx";
import {SeatReserveModal} from "./SeatReserveModal.tsx";
import {SeatFilterCard} from "./workspace/SeatFilterCard.tsx";
import {SeatListCard} from "./workspace/SeatListCard.tsx";
import {SeatMapCard} from "./workspace/SeatMapCard.tsx";
import {SeatRecordListCard} from "./workspace/SeatRecordListCard.tsx";
import {SeatSelfFilterForm} from "./workspace/SeatSelfFilterForm.tsx";

interface SeatWorkspacePanelProps {
    session: string;
    onSessionExpired: () => void;
    onSignedOut: () => void;
}

export function SeatWorkspacePanel({
    session,
    onSessionExpired,
    onSignedOut,
}: SeatWorkspacePanelProps) {
    const {theme} = useTheme();
    const ws = useSeatWorkspace({session, onSessionExpired, onSignedOut});

    return (
        <View style={styles.root}>
            <View style={styles.sessionBar}>
                <View style={styles.sessionLeft}>
                    <View
                        style={[styles.connectionDot, {backgroundColor: theme.colors.success}]}
                    />
                    <Text style={[styles.sessionText, {color: theme.colors.grey2}]}>已连接</Text>
                </View>
                <View style={styles.sessionActions}>
                    <UnPressable
                        accessibilityRole="button"
                        accessibilityLabel="刷新"
                        disabled={ws.loading || ws.working}
                        style={styles.iconBtn}
                        onPress={ws.refreshView}>
                        <Icon name="refresh" size={18} color={theme.colors.grey2} />
                    </UnPressable>
                    <UnPressable
                        accessibilityRole="button"
                        accessibilityLabel="退出"
                        disabled={ws.loading || ws.working}
                        style={styles.iconBtn}
                        onPress={ws.logout}>
                        <Icon name="logout" size={18} color={theme.colors.grey2} />
                    </UnPressable>
                </View>
            </View>

            <View style={styles.viewTabsWrap}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.viewTabRow}>
                    {WORKSPACE_VIEW_TABS.map(tab => {
                        const active = ws.view === tab.value;
                        return (
                            <UnPressable
                                key={tab.value}
                                accessibilityRole="tab"
                                accessibilityState={{selected: active}}
                                style={styles.viewTab}
                                onPress={() => ws.setView(tab.value)}>
                                <Text
                                    style={[
                                        styles.viewTabLabel,
                                        {
                                            color: active
                                                ? LIBRARY_COLORS.accentText
                                                : theme.colors.grey2,
                                            fontWeight: active ? "700" : "500",
                                        },
                                    ]}>
                                    {tab.label}
                                </Text>
                                <View
                                    style={[
                                        styles.viewTabIndicator,
                                        {
                                            backgroundColor: active
                                                ? LIBRARY_COLORS.accentText
                                                : "transparent",
                                        },
                                    ]}
                                />
                            </UnPressable>
                        );
                    })}
                </ScrollView>
            </View>

            {ws.notice.text ? (
                <UnCard
                    style={[
                        styles.bannerCard,
                        {
                            backgroundColor: Color(
                                ws.notice.confirmed ? theme.colors.success : theme.colors.primary,
                            ).setAlpha(0.12).rgbaString,
                        },
                    ]}>
                    <Text
                        style={[
                            styles.bannerText,
                            {color: ws.notice.confirmed ? theme.colors.success : theme.colors.black},
                        ]}>
                        {ws.notice.text}
                    </Text>
                    {!ws.isRecords ? (
                        <UnPressable onPress={() => ws.setView("reservations")}>
                            <Text style={{fontSize: 12.5, fontWeight: "700", color: theme.colors.primary}}>
                                去我的预约核对
                            </Text>
                        </UnPressable>
                    ) : null}
                </UnCard>
            ) : null}

            {ws.error ? (
                <UnCard
                    style={[
                        styles.bannerCard,
                        {backgroundColor: Color(theme.colors.error).setAlpha(0.12).rgbaString},
                    ]}>
                    <Text style={[styles.bannerText, {color: theme.colors.error}]}>{ws.error}</Text>
                </UnCard>
            ) : null}

            {ws.loading ? (
                <LibraryStateView mode="loading" title="正在读取馆方工作台…" />
            ) : (
                <>
                    {ws.view === "self" ? (
                        <SeatSelfFilterForm
                            filtersConfig={ws.filter.config}
                            values={ws.filter.values}
                            seatNumber={ws.filter.seatNumber}
                            working={ws.working}
                            onSelectFilter={ws.filter.select}
                            onSeatNumberChange={ws.filter.setSeatNumber}
                            onSearch={() => ws.seats.search(Boolean(ws.filter.seatNumber.trim()))}
                        />
                    ) : null}

                    {!ws.isRecords && ws.view !== "self" && ws.filter.keys.length > 0 ? (
                        <SeatFilterCard
                            filterKeys={ws.filter.keys}
                            filtersConfig={ws.filter.config}
                            values={ws.filter.values}
                            onSelectFilter={ws.filter.select}>
                            {ws.view === "map" ? (
                                <Button
                                    title="查看该楼层房间"
                                    type="outline"
                                    radius="md"
                                    size="sm"
                                    loading={ws.working}
                                    onPress={ws.map.findRooms}
                                />
                            ) : null}
                        </SeatFilterCard>
                    ) : null}

                    {ws.view === "map" && ws.map.queried ? (
                        <SeatMapCard
                            roomChoices={ws.map.roomChoices}
                            selectedRoom={ws.map.selectedRoom}
                            layout={ws.map.layout}
                            working={ws.working}
                            onOpenLayout={ws.map.openLayout}
                            onSelectSeat={ws.reserve.open}
                        />
                    ) : null}

                    {(ws.view === "self" && ws.seats.queried) || ws.view === "favorites" ? (
                        <SeatListCard
                            key={ws.view}
                            title={ws.view === "favorites" ? "常用座位" : "查询结果"}
                            emptyText={
                                ws.view === "favorites" ? "暂无常用座位" : "没有符合条件的座位"
                            }
                            seats={ws.seats.items}
                            hasMore={ws.seats.hasMore}
                            working={ws.working}
                            onSelectSeat={ws.reserve.open}
                            onLoadMore={ws.seats.loadMore}
                        />
                    ) : null}

                    {ws.isRecords ? (
                        <SeatRecordListCard
                            title={ws.view === "reservations" ? "我的预约" : "违约记录"}
                            records={ws.records.items}
                            cancelIds={ws.view === "reservations" ? ws.records.cancelIds : undefined}
                            cancellingId={ws.records.cancellingId}
                            hasMore={ws.records.hasMore}
                            working={ws.working}
                            onLoadMore={ws.records.loadMore}
                            onCancel={ws.view === "reservations" ? ws.records.cancel : undefined}
                        />
                    ) : null}
                </>
            )}

            <SeatReserveModal
                session={session}
                target={ws.reserve.target}
                onClose={ws.reserve.close}
                onReserved={ws.reserve.onReserved}
                onSessionExpired={onSessionExpired}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        gap: 12,
    },
    sessionBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 28,
        paddingHorizontal: 4,
    },
    sessionLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    connectionDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    sessionText: {
        fontSize: 12.5,
        fontWeight: "600",
    },
    sessionActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    iconBtn: {
        width: 28,
        height: 28,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
    },
    viewTabsWrap: {
        borderBottomWidth: 1,
        borderBottomColor: LIBRARY_COLORS.divider,
    },
    viewTabRow: {
        gap: 18,
        paddingHorizontal: 2,
    },
    viewTab: {
        minWidth: 40,
        alignItems: "center",
        gap: 5,
        paddingTop: 6,
    },
    viewTabLabel: {
        fontSize: 13.5,
        fontWeight: "600",
    },
    viewTabIndicator: {
        width: 20,
        height: 2,
        borderRadius: 2,
    },
    bannerCard: {
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 6,
    },
    bannerText: {
        fontSize: 13,
        lineHeight: 19,
    },
});
