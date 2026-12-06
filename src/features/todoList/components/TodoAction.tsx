import type {ComponentProps, PropsWithChildren} from "react";
import {type PressableProps, StyleSheet} from "react-native";
import {Icon, UnPressable, UnText} from "@/components/un-ui";
import {TODO_RADIUS, TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";

type IconName = Extract<ComponentProps<typeof Icon>, {type?: "material"}>["name"];
type Props = PropsWithChildren<
    Pick<PressableProps, "onPress" | "disabled" | "accessibilityRole" | "accessibilityState"> & {
        label: string;
        surface: TodoSurface;
        icon?: IconName;
        color?: string;
        selected?: boolean;
    }
>;

/** 共用任务行、底栏和表单的按压区，图标按钮保留完整的触控面积。 */
export function TodoAction({label, surface, icon, color, selected, children, ...props}: Props) {
    const selection = selected && !props.disabled ? surface.selectedAction : undefined;
    const ink = color ?? selection?.foreground ?? (props.disabled ? surface.completed : surface.action);
    return (
        <UnPressable
            accessibilityRole="button"
            {...props}
            accessibilityLabel={label}
            accessibilityState={{...props.accessibilityState, disabled: props.disabled ?? undefined}}
            style={[
                styles.button,
                children != null && {paddingHorizontal: TODO_SPACE.sm},
                selected && {backgroundColor: selection?.background ?? surface.badge(surface.primary).background},
            ]}>
            {icon && <Icon name={icon} size={TODO_SIZE.icon} color={ink} />}
            {children != null && (
                <UnText size={TODO_TEXT.meta} weight="600" color={ink}>
                    {children}
                </UnText>
            )}
        </UnPressable>
    );
}

const styles = StyleSheet.create({
    button: {
        minHeight: TODO_SIZE.choice,
        minWidth: TODO_SIZE.choice,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: TODO_SPACE.xs,
        borderRadius: TODO_RADIUS.sm,
    },
});
