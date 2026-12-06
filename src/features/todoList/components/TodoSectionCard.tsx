import type {PropsWithChildren} from "react";
import {View} from "react-native";
import {TODO_SPACE, type TodoSurface} from "../theme/useTodoSurface";

type Props = PropsWithChildren<{surface: TodoSurface}>;

export function TodoSectionCard({surface, children}: Props) {
    return (
        <View
            style={{
                backgroundColor: surface.cardBg,
                overflow: "hidden",
                paddingVertical: TODO_SPACE.xs,
            }}>
            {children}
        </View>
    );
}
