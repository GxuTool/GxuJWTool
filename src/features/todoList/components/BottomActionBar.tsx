import {StyleSheet} from "react-native";
import {Icon, UnPressable, UnText} from "@/components/un-ui";
import {
    TODO_SIZE,
    TODO_SPACE,
    TODO_TEXT,
    type TodoSurface,
} from "../theme/useTodoSurface";

type Props = {surface: TodoSurface; disabled: boolean; onPress: () => void};

/** 底栏由主 Tab 的安全区托底，放在总览滚动容器外。 */
export function BottomActionBar({surface, disabled, onPress}: Props) {
    const color = disabled ? surface.textSecondary : surface.action;

    return (
        <UnPressable
            accessibilityRole="button"
            accessibilityState={{disabled}}
            disabled={disabled}
            onPress={onPress}
            style={{
                flexDirection: "row",
                alignItems: "center",
                gap: TODO_SPACE.sm,
                minHeight: TODO_SIZE.row,
                paddingHorizontal: TODO_SPACE.xl,
                paddingVertical: TODO_SPACE.sm,
                backgroundColor: surface.barBg,
                borderTopColor: surface.divider,
                borderTopWidth: StyleSheet.hairlineWidth,
            }}>
            <Icon name="plus" size={TODO_SIZE.icon} color={color} />
            <UnText size={TODO_TEXT.title} color={color} weight="600">
                新增列表
            </UnText>
        </UnPressable>
    );
}
