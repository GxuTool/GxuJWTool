import {useFocusEffect} from "@react-navigation/native";
import {useCallback} from "react";
import {AppState} from "react-native";

/** 聚焦、回前台和跨本地自然日时刷新。离开页面时取消定时器和未完成的读操作。 */
export function useTodoRefresh(reload: () => void, invalidate: () => void) {
    useFocusEffect(
        useCallback(() => {
            let timer: ReturnType<typeof setTimeout>;
            function refresh() {
                clearTimeout(timer);
                reload();
                const tomorrow = new Date();
                tomorrow.setHours(24, 0, 0, 0);
                timer = setTimeout(refresh, Math.max(1, tomorrow.getTime() - Date.now()));
            }
            refresh();
            const subscription = AppState.addEventListener("change", state => {
                if (state === "active") refresh();
            });
            return () => {
                subscription.remove();
                clearTimeout(timer);
                invalidate();
            };
        }, [reload, invalidate]),
    );
}
