import {useCallback, useState} from "react";
import {AppState, Pressable, Text} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {Icon} from "@/components/un-ui/Icon";
import {mmkv} from "@/store/mmkv";
import {beijingDate, solarCalendar, termColors} from "./solarTerms";
import {SolarTermsModal} from "./SolarTermsModal";

const lastShown = "solarTerms.lastShownDate";

export function SolarTermBadge() {
    const [day, setDay] = useState(() => beijingDate());
    const [openDay, setOpenDay] = useState<string>();
    const term = solarCalendar[day];

    useFocusEffect(
        useCallback(() => {
            let midnight: ReturnType<typeof setTimeout>;
            function refresh(allowPopup: boolean) {
                clearTimeout(midnight);
                const now = Date.now();
                const today = beijingDate(now);
                setDay(today);
                if (allowPopup && solarCalendar[today] && mmkv.getString(lastShown) !== today) {
                    setOpenDay(today);
                }
                const nextMidnight = Date.parse(today + "T00:00:00+08:00") + 86_400_000;
                midnight = setTimeout(() => refresh(false), nextMidnight - now);
            }
            refresh(AppState.currentState === "active");
            const subscription = AppState.addEventListener("change", state => {
                if (state === "active") refresh(true);
                else {
                    clearTimeout(midnight);
                    setOpenDay(undefined);
                }
            });
            return () => {
                subscription.remove();
                clearTimeout(midnight);
                setOpenDay(undefined);
            };
        }, []),
    );

    if (!term) return null;
    const colors = termColors[term.name];
    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`查看${term.name}节气介绍`}
                hitSlop={{top: 10, bottom: 10, left: 3, right: 3}}
                onPress={() => setOpenDay(day)}
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 2,
                    paddingHorizontal: 5,
                    paddingVertical: 1,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.accent + "88",
                    backgroundColor: colors.surface,
                }}>
                <Icon name={term.icon} size={14} color={colors.accent} />
                <Text style={{fontSize: 12, color: colors.ink}}>{term.name}</Text>
            </Pressable>
            <SolarTermsModal
                term={term}
                visible={openDay === day}
                onShow={() => mmkv.set(lastShown, day)}
                onClose={() => setOpenDay(undefined)}
            />
        </>
    );
}
