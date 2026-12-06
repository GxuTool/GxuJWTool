import {View} from "react-native";
import type {TodoSurface} from "../theme/useTodoSurface";
import {TodoAction} from "./TodoAction";

type Props = {
    surface: TodoSurface;
    saving: boolean;
    onAppearance: () => void;
    onManage?: () => void;
};

export function TodoDetailHeaderActions({surface, saving, onAppearance, onManage}: Props) {
    return (
        <View style={{flexDirection: "row"}}>
            <TodoAction label="背景色" icon="palette-outline" surface={surface} onPress={onAppearance} />
            {onManage && (
                <TodoAction
                    label="清单管理"
                    icon="dots-vertical"
                    surface={surface}
                    disabled={saving}
                    onPress={onManage}
                />
            )}
        </View>
    );
}
