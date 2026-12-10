import React from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {useSeatWorkspace, WORKSPACE_VIEW_TABS} from "../hooks/useSeatWorkspace.ts";
import {LibraryStateView} from "./LibraryStateView.tsx";
import {SeatReserveModal} from "./SeatReserveModal.tsx";
import {SeatFilterCard} from "./workspace/SeatFilterCard.tsx";
import {SeatListCard} from "./workspace/SeatListCard.tsx";
import {SeatMapCard} from "./workspace/SeatMapCard.tsx";
import {SeatOptionChip} from "./workspace/SeatOptionChip.tsx";
import {SeatRecordListCard} from "./workspace/SeatRecordListCard.tsx";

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
            <UnCard style={styles.sessionBar}>
                <View style={styles.sessionLeft}>
                    <Icon name="shield-check-outline" size={17} color={theme.colors.success} />
                    <Text style={[styles.sessionText, {color: theme.colors.black}]}>已连接馆方系统</Text>
                </View>
                <View style={styles.sessionActions}>
                    <UnPressable
                        disabled={ws.loading || ws.working}
                        style={styles.smallBtn}
                        onPress={ws.refreshView}>
                        <Icon name="refresh" size={16} color={theme.colors.primary} />
                        <Text style={{fontSize: 12.5, fontWeight: "600", color: theme.colors.primary}}>
                            刷新
                        </Text>
                    </UnPressable>
                    <UnPressable
                        disabled={ws.loading || ws.working}
                        style={styles.smallBtn}
                        onPress={ws.logout}>
                        <Text style={{fontSize: 12.5, fontWeight: "600", color: theme.colors.error}}>
                            退出
                        </Text>
                    </UnPressable>
                </View>
            </UnCard>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.viewTabRow}>
                {WORKSPACE_VIEW_TABS.map(tab => (
                    <SeatOptionChip
                        key={tab.value}
                        label={tab.label}
                        size="md"
                        active={ws.view === tab.value}
                        onPress={() => ws.setView(tab.value)}
                    />
                ))}
            </ScrollView>

            {ws.notice ? (
                <UnCard
                    style={[
                        styles.bannerCard,
                        {
                            backgroundColor: Color(
                                ws.noticeConfirmed ? theme.colors.success : theme.colors.primary,
                            ).setAlpha(0.12).rgbaString,
                        },
                    ]}>
                    <Text
                        style={[
                            styles.bannerText,
                            {color: ws.noticeConfirmed ? theme.colors.success : theme.colors.black},
                        ]}>
                        {ws.notice}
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
                    {!ws.isRecords && ws.filterKeys.length > 0 ? (
                        <SeatFilterCard
                            view={ws.view}
                            filterKeys={ws.filterKeys}
                            filtersConfig={ws.filtersConfig}
                            values={ws.values}
                            seatNumber={ws.seatNumber}
                            working={ws.working}
                            onSelectFilter={ws.selectFilter}
                            onChangeSeatNumber={ws.setSeatNumber}
                            onSearch={byNumber => ws.searchSeats(byNumber, false)}
                            onFindRooms={ws.findRooms}
                        />
                    ) : null}

                    {ws.view === "map" && ws.queried ? (
                        <SeatMapCard
                            roomChoices={ws.roomChoices}
                            selectedRoom={ws.selectedRoom}
                            layout={ws.layout}
                            working={ws.working}
                            onOpenLayout={ws.openLayout}
                            onSelectSeat={ws.openSeat}
                        />
                    ) : null}

                    {(ws.view === "self" && ws.queried) || ws.view === "favorites" ? (
                        <SeatListCard
                            title={ws.view === "favorites" ? "常用座位" : "查询结果"}
                            emptyText={
                                ws.view === "favorites" ? "暂无常用座位" : "没有符合条件的座位"
                            }
                            seats={ws.seats}
                            onlyFree={ws.onlyFree}
                            hasMore={ws.view === "self" && Boolean(ws.next)}
                            working={ws.working}
                            onToggleOnlyFree={ws.toggleOnlyFree}
                            onSelectSeat={ws.openSeat}
                            onLoadMore={() => ws.searchSeats(false, true)}
                        />
                    ) : null}

                    {ws.isRecords ? (
                        <SeatRecordListCard
                            title={ws.view === "reservations" ? "我的预约" : "违约记录"}
                            records={ws.records}
                            hasMore={Boolean(ws.next)}
                            working={ws.working}
                            onLoadMore={ws.loadMoreRecords}
                        />
                    ) : null}
                </>
            )}

            <SeatReserveModal
                session={session}
                target={ws.reserveTarget}
                onClose={ws.closeReserve}
                onReserved={ws.handleReserved}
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
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    sessionLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    sessionText: {
        fontSize: 13,
        fontWeight: "600",
    },
    sessionActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
    },
    smallBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
    },
    viewTabRow: {
        gap: 8,
        paddingHorizontal: 2,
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
