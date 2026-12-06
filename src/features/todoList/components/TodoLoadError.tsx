import {View} from "react-native";
import {UnText} from "@/components/un-ui";
import {TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";
import {TodoAction} from "./TodoAction";

type Props = {message: string; surface: TodoSurface; onRetry: () => void};

export function TodoLoadError({message, surface, onRetry}: Props) {
    return (
        <View style={{paddingHorizontal: TODO_SPACE.lg, paddingTop: TODO_SPACE.sm, alignItems: "flex-start"}}>
            <UnText size={TODO_TEXT.body} color={surface.danger} accessibilityLiveRegion="polite">
                {message}
            </UnText>
            <TodoAction label="重试" surface={surface} onPress={onRetry}>
                重试
            </TodoAction>
        </View>
    );
}
