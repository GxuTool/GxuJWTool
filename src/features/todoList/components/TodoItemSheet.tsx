import {useRef, useState} from "react";
import {StyleSheet, TextInput, View} from "react-native";
import {UnBottomSheet, UnText} from "@/components/un-ui";
import {TODO_RADIUS, TODO_SHEET, TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";
import {updateTodoItemSchema, type TodoItem, type UpdateTodoItemInput} from "../type/todo";
import {todoDayKey} from "../utils/todoDates";
import {DueDateField} from "./DueDateField";
import {TodoAction} from "./TodoAction";
import {confirmTodoDeletion} from "./confirmTodoDeletion";

type Props = {
    item: TodoItem;
    now: Date;
    saving: boolean;
    surface: TodoSurface;
    onClose: () => void;
    onSave: (input: UpdateTodoItemInput) => Promise<boolean>;
    onDelete: () => Promise<boolean>;
};

/** 编辑单个事项的标题、备注、截止日期和我的一天归属。失败时保留输入。 */
export function TodoItemSheet({item, now, saving, surface, onClose, onSave, onDelete}: Props) {
    const [title, setTitle] = useState(item.title);
    const [note, setNote] = useState(item.note);
    const [dueAt, setDueAt] = useState(item.dueAt);
    const [myDayOverride, setMyDay] = useState<boolean>();
    const [error, setError] = useState<string | null>(null);
    const pending = useRef(false);
    const inMyDay = myDayOverride ?? item.myDayDate === todoDayKey(now);
    const result = updateTodoItemSchema.safeParse({
        title,
        note,
        inMyDay: myDayOverride,
        dueAt: item.dueAt?.getTime() === dueAt?.getTime() ? undefined : dueAt,
    });
    const inputProps = {
        editable: !saving,
        placeholderTextColor: surface.textSecondary,
        selectionColor: surface.primary,
        style: [styles.input, {backgroundColor: surface.fieldBg, color: surface.textPrimary}],
    };
    const feedback = result.success ? error : result.error.issues[0].message;
    const actionProps = {surface, disabled: saving};

    function close() {
        if (!pending.current) onClose();
    }

    async function submit(operation: () => Promise<boolean>) {
        if (saving || pending.current) return;
        pending.current = true;
        setError(null);
        try {
            if (await operation()) onClose();
            else setError("操作失败，请重试");
        } finally {
            pending.current = false;
        }
    }

    function confirmDelete() {
        confirmTodoDeletion({
            title: "删除事项？",
            message: `「${item.title}」将被永久删除。`,
            actionLabel: "删除",
            onConfirm: () => submit(onDelete),
        });
    }

    return (
        <UnBottomSheet
            isVisible
            useDefaultContainer={false}
            onBackdropPress={close}
            scrollViewProps={{keyboardShouldPersistTaps: "handled"}}
            containerStyle={[TODO_SHEET, {gap: TODO_SPACE.sm, backgroundColor: surface.sheetBg}]}>
            <UnText accessibilityRole="header" size={TODO_TEXT.title} weight="600" color={surface.textPrimary}>
                编辑事项
            </UnText>
            <TextInput
                {...inputProps}
                accessibilityLabel="标题"
                placeholder="标题"
                value={title}
                onChangeText={setTitle}
            />
            <TextInput
                {...inputProps}
                accessibilityLabel="备注"
                placeholder="备注（可选）"
                value={note}
                onChangeText={setNote}
                multiline
                style={[inputProps.style, {textAlignVertical: "top"}]}
            />
            <DueDateField {...actionProps} value={dueAt} now={now} onChange={setDueAt} />
            <TodoAction
                {...actionProps}
                label="加入我的一天"
                accessibilityRole="switch"
                accessibilityState={{checked: inMyDay}}
                icon={inMyDay ? "weather-sunny" : "weather-sunny-off"}
                selected={inMyDay}
                onPress={() => setMyDay(!inMyDay)}>
                {inMyDay ? "已加入我的一天" : "加入我的一天"}
            </TodoAction>
            {feedback && (
                <UnText size={TODO_TEXT.meta} color={surface.danger} accessibilityLiveRegion="polite">
                    {feedback}
                </UnText>
            )}
            <View style={{flexDirection: "row", justifyContent: "space-between", alignItems: "center"}}>
                <TodoAction
                    {...actionProps}
                    label="删除事项"
                    icon="trash-can-outline"
                    color={surface.danger}
                    onPress={confirmDelete}
                />
                <View style={{flexDirection: "row", gap: TODO_SPACE.xs}}>
                    <TodoAction {...actionProps} label="取消" onPress={close}>
                        取消
                    </TodoAction>
                    <TodoAction
                        label="保存事项"
                        surface={surface}
                        selected
                        disabled={!result.success || saving}
                        onPress={() => {
                            if (result.success) submit(() => onSave(result.data));
                        }}>
                        保存
                    </TodoAction>
                </View>
            </View>
        </UnBottomSheet>
    );
}

const styles = StyleSheet.create({
    input: {
        minHeight: TODO_SIZE.choice,
        padding: TODO_SPACE.md,
        borderRadius: TODO_RADIUS.md,
        fontSize: TODO_TEXT.body,
    },
});
