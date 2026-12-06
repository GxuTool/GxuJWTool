import {useRef, useState} from "react";
import {Keyboard, StyleSheet, TextInput, View} from "react-native";
import {UnBottomSheet, UnText} from "@/components/un-ui";
import {TODO_RADIUS, TODO_SHEET, TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";
import {type CreateTodoItemInput, createTodoItemSchema} from "../type/todo";
import {formatTodoDue} from "../utils/todoDates";
import {DueDateField} from "./DueDateField";
import {TodoAction} from "./TodoAction";

type Props = {
    importantByDefault: boolean;
    now: Date;
    saving: boolean;
    surface: TodoSurface;
    onClose: () => void;
    onSubmit: (input: CreateTodoItemInput) => Promise<boolean>;
};

/** 使用可滚动底部弹层承载输入与日期，保存失败时保留草稿。 */
export function QuickAddBar({importantByDefault, now, saving, surface, onClose, onSubmit}: Props) {
    const input = useRef<TextInput>(null);
    const [title, setTitle] = useState("");
    const [dueAt, setDueAt] = useState<Date | null>(null);
    const [starred, setStarred] = useState(false);
    const [dateOpen, setDateOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const submitting = useRef(false);
    const isImportant = importantByDefault || starred;
    const dateLabel = dueAt ? formatTodoDue(dueAt, now) : "截止日期";

    function close() {
        Keyboard.dismiss();
        onClose();
    }

    async function submit() {
        if (saving || submitting.current) return;
        const result = createTodoItemSchema.safeParse({title, dueAt, isImportant});
        if (!result.success) {
            setError(result.error.issues[0].message);
            return;
        }
        submitting.current = true;
        setError(null);
        try {
            if (await onSubmit(result.data)) close();
            else setError("添加失败，请重试");
        } finally {
            submitting.current = false;
        }
    }

    return (
        <UnBottomSheet
            isVisible
            useDefaultContainer={false}
            containerStyle={[TODO_SHEET, {backgroundColor: surface.sheetBg, gap: TODO_SPACE.xs}]}
            modalProps={{onShow: () => input.current?.focus()}}
            scrollViewProps={{keyboardShouldPersistTaps: "handled"}}
            onBackdropPress={() => {
                if (!submitting.current) close();
            }}>
            {error && (
                <UnText size={TODO_TEXT.meta} color={surface.danger} accessibilityLiveRegion="polite">
                    {error}
                </UnText>
            )}
            <View style={{flexDirection: "row", alignItems: "center", gap: TODO_SPACE.xs}}>
                <TextInput
                    ref={input}
                    accessibilityLabel="事项标题"
                    placeholder="添加事项"
                    placeholderTextColor={surface.textSecondary}
                    selectionColor={surface.primary}
                    style={[styles.input, {backgroundColor: surface.fieldBg, color: surface.textPrimary}]}
                    value={title}
                    editable={!saving}
                    returnKeyType="done"
                    submitBehavior="submit"
                    onChangeText={value => {
                        setTitle(value);
                        setError(null);
                    }}
                    onSubmitEditing={submit}
                />
                <TodoAction
                    label="创建事项"
                    icon="check"
                    selected
                    surface={surface}
                    disabled={saving || !title.trim()}
                    onPress={submit}
                />
            </View>
            <View style={{flexDirection: "row", alignItems: "center", gap: TODO_SPACE.xs}}>
                <TodoAction
                    label={`设置截止日期：${dateLabel}`}
                    icon="calendar-outline"
                    surface={surface}
                    disabled={saving}
                    selected={dateOpen || dueAt !== null}
                    accessibilityState={{expanded: dateOpen}}
                    onPress={() => {
                        if (!dateOpen) Keyboard.dismiss();
                        setDateOpen(!dateOpen);
                    }}>
                    {dateLabel}
                </TodoAction>
                <TodoAction
                    label={isImportant ? "已标为重要" : "标为重要"}
                    icon={isImportant ? "star" : "star-outline"}
                    surface={surface}
                    accessibilityState={{selected: isImportant}}
                    color={isImportant ? surface.badge(surface.accents.important).foreground : surface.textSecondary}
                    disabled={saving || importantByDefault}
                    onPress={() => setStarred(!starred)}
                />
            </View>
            {dateOpen && (
                <DueDateField
                    value={dueAt}
                    now={now}
                    surface={surface}
                    disabled={saving}
                    onChange={value => {
                        setDueAt(value);
                        setDateOpen(false);
                    }}
                />
            )}
        </UnBottomSheet>
    );
}

const styles = StyleSheet.create({
    input: {
        flex: 1,
        minHeight: TODO_SIZE.choice,
        fontSize: TODO_TEXT.body,
        paddingHorizontal: TODO_SPACE.md,
        borderRadius: TODO_RADIUS.md,
    },
});
