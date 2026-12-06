import {useTheme} from "@rneui/themed";
import {useCallback, useMemo, useSyncExternalStore} from "react";
import {readTodoTone, saveTodoTone, todoToneKey, watchTodoTone} from "../repo/todoAppearanceRepo";
import {todoDetailSurface, type TodoTone, todoToneSwatches} from "../theme/todoDetailPalette";
import type {TodoListTarget} from "../type/todo";

/** 订阅当前清单的色调选择，并在 App 主题色变化时重算所有颜色。 */
export function useTodoDetailTheme(target: TodoListTarget) {
    const {theme} = useTheme();
    const {primary} = theme.colors;
    const key = todoToneKey(target);
    const subscribe = useCallback((onChange: () => void) => watchTodoTone(key, onChange), [key]);
    const getTone = useCallback(() => readTodoTone(key), [key]);
    const tone = useSyncExternalStore(subscribe, getTone);
    const swatches = useMemo(() => todoToneSwatches(primary), [primary]);
    const surface = useMemo(() => {
        const selected = swatches.find(option => option.id === tone) ?? swatches[0];
        return todoDetailSurface(primary, selected);
    }, [primary, swatches, tone]);
    return {surface, swatches, tone, selectTone: (next: TodoTone) => saveTodoTone(key, next)};
}
