import {useCallback, useState} from "react";
import {AppState, Pressable, Text} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {Icon} from "@/components/un-ui/Icon";
import {mmkv} from "@/store/mmkv";
import {beijingDate, getCachedSolarTerm, loadSolarTerm, type SolarTerm,isSolarTerm} from "./solarTerms";
import {SolarTermsModal} from "./SolarTermsModal";

const lastShown = "solarTerms.lastShownDate";

export function SolarTermBadge() {
    const [term, setTerm] = useState<SolarTerm | null>(() => getCachedSolarTerm(beijingDate()));
    const [visible, setVisible] = useState(false);

    useFocusEffect(
        useCallback(() => {
            let cancelled = false;
            let isForeground = AppState.currentState === "active";

            function applyTerm(today: string, value: SolarTerm | null) {
                setTerm(value);
                if (value && isForeground && mmkv.getString(lastShown) !== today) {
                    setVisible(true);
                }
            }

            async function refresh() {
                const today = beijingDate();

                const cached = getCachedSolarTerm(today);
                if (cached) {
                    applyTerm(today, cached);
                }

                const loaded = await loadSolarTerm(today);
                if (cancelled) return;
                applyTerm(today, loaded);
            }

            refresh();
            const subscription = AppState.addEventListener("change", state => {
                isForeground = state === "active";
                if (isForeground) {
                    refresh();
                } else {
                    setVisible(false);
                }
            });
            return () => {
                cancelled = true;
                subscription.remove();
                setVisible(false);
            };
        }, []),
    );

    if (!term) return null;
    const colors = term.colors;
    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={isSolarTerm(term.name) ? `查看${term.name}节气介绍` : `查看${term.name}介绍`}
                hitSlop={{top: 10, bottom: 10, left: 3, right: 3}}
                onPress={() => setVisible(true)}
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
                visible={visible}
                onShow={() => mmkv.set(lastShown, beijingDate())}
                onClose={() => setVisible(false)}
            />
        </>
    );
}
