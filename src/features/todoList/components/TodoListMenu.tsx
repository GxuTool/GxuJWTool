import {UnBottomSheet} from "@/components/un-ui";
import {TODO_SHEET, type TodoSurface} from "../theme/useTodoSurface";
import {TodoAction} from "./TodoAction";

type Props = {
    surface: TodoSurface;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
};

export function TodoListMenu({surface, onClose, onEdit, onDelete}: Props) {
    return (
        <UnBottomSheet
            isVisible
            useDefaultContainer={false}
            onBackdropPress={onClose}
            containerStyle={[TODO_SHEET, {alignItems: "flex-start", backgroundColor: surface.sheetBg}]}>
            <TodoAction label="编辑清单" icon="pencil-outline" surface={surface} onPress={onEdit}>
                编辑清单
            </TodoAction>
            <TodoAction
                label="删除清单"
                icon="trash-can-outline"
                surface={surface}
                color={surface.danger}
                onPress={onDelete}>
                删除清单
            </TodoAction>
        </UnBottomSheet>
    );
}
