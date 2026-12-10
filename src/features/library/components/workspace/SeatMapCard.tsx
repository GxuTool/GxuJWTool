import React from "react";
import {ActivityIndicator, StyleSheet, View} from "react-native";
import {Text, useTheme} from "@rneui/themed";
import {UnCard} from "@/components/un-ui";
import type {SeatChoice, SeatItem} from "../../api/types.ts";
import {SeatLayoutBoard} from "../SeatLayoutBoard.tsx";
import {SeatOptionChip} from "./SeatOptionChip.tsx";

interface SeatMapCardProps {
    roomChoices: SeatChoice[];
    selectedRoom: string;
    layout: (SeatItem | null)[][];
    working: boolean;
    onOpenLayout: (room: SeatChoice) => void;
    onSelectSeat: (seat: SeatItem) => void;
}

export function SeatMapCard({
    roomChoices,
    selectedRoom,
    layout,
    working,
    onOpenLayout,
    onSelectSeat,
}: SeatMapCardProps) {
    const {theme} = useTheme();

    return (
        <UnCard style={styles.card}>
            <Text style={[styles.sectionTitle, {color: theme.colors.black}]}>
                选择房间（{roomChoices.length}）
            </Text>

            {roomChoices.length === 0 ? (
                <Text style={[styles.emptyText, {color: theme.colors.grey2}]}>
                    当前条件下没有可选房间
                </Text>
            ) : (
                <View style={styles.roomChipWrap}>
                    {roomChoices.map(room => (
                        <SeatOptionChip
                            key={room.value}
                            label={room.label}
                            active={selectedRoom === room.label}
                            onPress={() => onOpenLayout(room)}
                        />
                    ))}
                </View>
            )}

            {working && layout.length === 0 && selectedRoom ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : layout.length > 0 ? (
                <SeatLayoutBoard
                    roomName={selectedRoom}
                    layout={layout}
                    onSelectSeat={onSelectSeat}
                />
            ) : null}
        </UnCard>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "600",
    },
    emptyText: {
        fontSize: 13,
        paddingVertical: 8,
    },
    roomChipWrap: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
});
