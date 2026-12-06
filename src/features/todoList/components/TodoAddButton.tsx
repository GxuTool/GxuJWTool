import {StyleSheet} from "react-native";
import {Icon, UnPressable} from "@/components/un-ui";
import type {TodoDetailSurface} from "../theme/todoDetailPalette";
import {TODO_RADIUS, TODO_SIZE, TODO_SPACE} from "../theme/useTodoSurface";

type Props = {surface: TodoDetailSurface; disabled: boolean; onPress: () => void};

export function TodoAddButton({surface, disabled, onPress}: Props) {
    return (
        <UnPressable
            accessibilityRole="button"
            accessibilityLabel="添加事项"
            accessibilityState={{disabled}}
            disabled={disabled}
            style={[styles.button, {backgroundColor: surface.barBg}]}
            onPress={onPress}>
            <Icon size={36} name="plus" color={surface.buttonInk} />
        </UnPressable>
    );
}

const styles = StyleSheet.create({
    button: {
        position: "absolute",
        bottom: TODO_SPACE.xl,
        right: TODO_SPACE.xl,
        width: TODO_SIZE.choice,
        height: TODO_SIZE.choice,
        borderRadius: TODO_RADIUS.pill,
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
    },
});
