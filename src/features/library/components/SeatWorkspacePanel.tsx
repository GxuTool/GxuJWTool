import React from "react";
import {ScrollView, StyleSheet, TextInput, View} from "react-native";
import {Button, Text, useTheme} from "@rneui/themed";
import {Icon, UnCard, UnPressable} from "@/components/un-ui";
import {Color} from "@/shared/color.ts";
import {useSeatWorkspace} from "../hooks/useSeatWorkspace.ts";
import {WORKSPACE_VIEW_TABS} from "../utils/libraryHelpers.ts";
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
                    {!ws.isRecords && ws.filter.keys.length > 0 ? (
                        <SeatFilterCard
                            filterKeys={ws.filter.keys}
                            filtersConfig={ws.filter.config}
                            values={ws.filter.values}
                            onSelectFilter={ws.filter.select}>
                            {ws.view === "self" ? (
                                <View style={styles.selfActions}>
                                    <View
                                        style={[
                                            styles.seatInputWrap,
                                            {
                                                borderColor: Color(theme.colors.grey3)
                                                    .setAlpha(0.5)
                                                    .rgbaString,
                                                backgroundColor: Color(theme.colors.background)
                                                    .setAlpha(0.7)
                                                    .rgbaString,
                                            },
                                        ]}>
                                        <TextInput
                                            value={ws.filter.seatNumber}
                                            onChangeText={ws.filter.setSeatNumber}
                                            placeholder="按座位号查找（可选）"
                                            placeholderTextColor={theme.colors.grey3}
                                            maxLength={24}
                                            returnKeyType="search"
                                            onSubmitEditing={() => ws.seats.search(true)}
                                            style={[styles.seatInput, {color: theme.colors.black}]}
                                        />
                                    </View>
                                    <View style={styles.btnRow}>
                                        <Button
                                            title="按条件查询"
                                            radius="md"
                                            size="sm"
                                            loading={ws.working}
                                            onPress={() => ws.seats.search(false)}
                                            containerStyle={styles.flexBtn}
                                        />
                                        <Button
                                            title="按座位号找"
                                            type="outline"
                                            radius="md"
                                            size="sm"
                                            disabled={!ws.filter.seatNumber.trim() || ws.working}
                                            onPress={() => ws.seats.search(true)}
                                            containerStyle={styles.flexBtn}
                                        />
                                    </View>
                                </View>
                            ) : null}

                            {ws.view === "map" ? (
                                <Button
                                    title="查看该楼层房间"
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
    selfActions: {
        gap: 10,
        marginTop: 2,
    },
    seatInputWrap: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        height: 40,
        justifyContent: "center",
    },
    seatInput: {
        fontSize: 14,
        paddingVertical: 0,
    },
    btnRow: {
        flexDirection: "row",
        gap: 8,
    },
    flexBtn: {
        flex: 1,
    },
});
