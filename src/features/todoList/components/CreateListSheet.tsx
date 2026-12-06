import {useEffect, useRef, useState} from "react";
import {StyleSheet, TextInput, View} from "react-native";
import {UnBottomSheet, UnText} from "@/components/un-ui";
import {TODO_RADIUS, TODO_SHEET, TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";
import {
    createTodoListSchema,
    DEFAULT_TODO_ICON,
    type CreateTodoListInput,
    type TodoListIcon,
    type TodoListInfo,
} from "../type/todo";
import {CreateListOptions} from "./CreateListOptions";
import {TodoAction} from "./TodoAction";

type Props = {
    visible: boolean;
    saving: boolean;
    surface: TodoSurface;
    initialValues?: TodoListInfo;
    onClose: () => void;
    onSubmit: (input: CreateTodoListInput) => Promise<boolean>;
};

/** 创建或编辑清单。每次打开时载入初始值，保存失败时保留输入。 */
export function CreateListSheet({visible, saving, surface, initialValues, onClose, onSubmit}: Props) {
    const input = useRef<TextInput>(null);
    const submitting = useRef(false);
    const [name, setName] = useState<string | null>(null);
    const [icon, setIcon] = useState<TodoListIcon>(DEFAULT_TODO_ICON);
    const [color, setColor] = useState<string | null>(null);
    const [saveError, setSaveError] = useState(false);
    const result = createTodoListSchema.safeParse({name: name ?? "", icon, color});
    const validationError = name !== null && !result.success ? result.error.issues[0].message : null;
    const canSubmit = result.success && !saving;
    const submitLabel = initialValues ? "保存" : "创建";

    useEffect(() => {
        if (!visible) return;
        setName(initialValues?.name ?? null);
        setIcon(initialValues?.icon ?? DEFAULT_TODO_ICON);
        setColor(initialValues?.color ?? null);
        setSaveError(false);
    }, [visible, initialValues]);

    function dismiss() {
        if (!submitting.current) onClose();
    }

    async function submit() {
        if (submitting.current) return;
        if (!result.success) {
            setName(name ?? "");
            return;
        }
        submitting.current = true;
        setSaveError(false);
        try {
            if (await onSubmit(result.data)) onClose();
            else setSaveError(true);
        } finally {
            submitting.current = false;
        }
    }

    return (
        <UnBottomSheet
            isVisible={visible}
            useDefaultContainer={false}
            onBackdropPress={dismiss}
            modalProps={{onShow: () => input.current?.focus()}}
            scrollViewProps={{keyboardShouldPersistTaps: "handled"}}
            containerStyle={[TODO_SHEET, {gap: TODO_SPACE.sm, backgroundColor: surface.sheetBg}]}>
            <UnText accessibilityRole="header" size={TODO_TEXT.title} weight="600" color={surface.textPrimary}>
                {initialValues ? "编辑清单" : "新增列表"}
            </UnText>
            <TextInput
                ref={input}
                accessibilityLabel="列表名称"
                placeholder="列表名称"
                placeholderTextColor={surface.textSecondary}
                selectionColor={surface.primary}
                editable={!saving}
                returnKeyType="done"
                submitBehavior="submit"
                value={name ?? ""}
                onChangeText={value => {
                    setName(value);
                    setSaveError(false);
                }}
                onSubmitEditing={submit}
                style={[
                    styles.input,
                    {
                        backgroundColor: surface.fieldBg,
                        color: surface.textPrimary,
                        borderColor: validationError ? surface.danger : surface.divider,
                    },
                ]}
            />
            {(validationError || saveError) && (
                <UnText accessibilityLiveRegion="polite" size={TODO_TEXT.meta} color={surface.danger}>
                    {validationError ?? "保存失败，请重试"}
                </UnText>
            )}
            <CreateListOptions
                icon={icon}
                color={color}
                disabled={saving}
                surface={surface}
                onSelectIcon={setIcon}
                onSelectColor={setColor}
            />
            <View style={{flexDirection: "row", justifyContent: "flex-end", gap: TODO_SPACE.sm}}>
                <TodoAction label="取消" surface={surface} disabled={saving} onPress={dismiss}>
                    取消
                </TodoAction>
                <TodoAction
                    label={submitLabel}
                    surface={surface}
                    selected
                    accessibilityState={{disabled: !canSubmit, busy: saving}}
                    disabled={!canSubmit}
                    onPress={submit}>
                    {saving ? "保存中…" : submitLabel}
                </TodoAction>
            </View>
        </UnBottomSheet>
    );
}

const styles = StyleSheet.create({
    input: {
        minHeight: TODO_SIZE.choice,
        paddingHorizontal: TODO_SPACE.md,
        borderRadius: TODO_RADIUS.md,
        borderWidth: 1,
        fontSize: TODO_TEXT.body,
    },
});
