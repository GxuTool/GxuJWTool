import {StyleSheet, View} from "react-native";
import {Icon, UnPressable, UnText} from "@/components/un-ui";
import {TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";
import type {TodoItem} from "../type/todo";
import {formatTodoDue, todoDayKey} from "../utils/todoDates";
import {TodoAction} from "./TodoAction";

type Props = {
    item: TodoItem;
    surface: TodoSurface;
    now: Date;
    showList: boolean;
    disabled: boolean;
    onEdit: () => void;
    onCompleted: () => void;
    onImportant: () => void;
};

export function TodoItemRow({item, surface, now, showList, disabled, onEdit, onCompleted, onImportant}: Props) {
    const {isCompleted, isImportant, dueAt, title} = item;
    const overdue = !isCompleted && dueAt !== null && dueAt.getTime() < now.getTime();
    const today = item.myDayDate === todoDayKey(now);
    const listName = showList ? item.listName : null;
    const metadata = [today ? "我的一天" : null, listName].filter(Boolean).join(" · ");
    const star = surface.badge(surface.accents.important).foreground;
    const dueLabel = dueAt ? `${overdue ? "已逾期 · " : ""}${formatTodoDue(dueAt, now)}` : "";

    return (
        <View style={styles.row}>
            <TodoAction
                label={isCompleted ? `撤回完成：${title}` : `完成：${title}`}
                surface={surface}
                icon={isCompleted ? "check-circle" : "circle-outline"}
                accessibilityRole="checkbox"
                accessibilityState={{checked: isCompleted}}
                disabled={disabled}
                onPress={onCompleted}
            />
            <UnPressable style={styles.body} accessibilityRole="button" disabled={disabled} onPress={onEdit}>
                <UnText
                    size={TODO_TEXT.title}
                    weight="500"
                    numberOfLines={2}
                    color={isCompleted ? surface.completed : surface.textPrimary}
                    style={{textDecorationLine: isCompleted ? "line-through" : "none"}}>
                    {title}
                </UnText>
                {(dueLabel || metadata) && (
                    <View style={{flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: TODO_SPACE.xs}}>
                        {dueLabel && (
                            <Icon
                                name="calendar-outline"
                                color={overdue ? surface.overdue : surface.textSecondary}
                                size={TODO_SIZE.smallIcon}
                            />
                        )}
                        {dueLabel && (
                            <UnText size={TODO_TEXT.caption} color={overdue ? surface.overdue : surface.textSecondary}>
                                {dueLabel}
                            </UnText>
                        )}
                        {metadata && (
                            <UnText size={TODO_TEXT.caption} color={surface.textSecondary}>
                                {dueLabel ? `· ${metadata}` : metadata}
                            </UnText>
                        )}
                    </View>
                )}
            </UnPressable>
            <TodoAction
                label={isImportant ? `取消星标：${title}` : `标为重要：${title}`}
                surface={surface}
                icon={isImportant ? "star" : "star-outline"}
                color={isImportant ? star : surface.textSecondary}
                accessibilityState={{selected: isImportant}}
                disabled={disabled}
                onPress={onImportant}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {flexDirection: "row", alignItems: "center", paddingHorizontal: TODO_SPACE.xs, minHeight: TODO_SIZE.row},
    body: {
        flex: 1,
        minHeight: TODO_SIZE.choice,
        justifyContent: "center",
        paddingVertical: TODO_SPACE.sm,
        gap: TODO_SPACE.xs,
    },
});
