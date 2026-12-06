import {View} from "react-native";
import {Icon, UnPressable, UnText} from "@/components/un-ui";
import {TODO_RADIUS, TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";

type Props = {
    title: string;
    icon: Extract<React.ComponentProps<typeof Icon>, {type?: "material"}>["name"];
    accent: string;
    count: number;
    surface: TodoSurface;
    onPress: () => void;
};

export function TodoListRow({title, icon, accent, count, surface, onPress}: Props) {
    const badge = surface.badge(accent);

    return (
        <UnPressable
            accessibilityRole="button"
            accessibilityLabel={count > 0 ? `${title}，${count} 项未完成` : title}
            onPress={onPress}
            style={{
                flexDirection: "row",
                alignItems: "center",
                gap: TODO_SPACE.md,
                minHeight: TODO_SIZE.row,
                paddingHorizontal: TODO_SPACE.lg,
                paddingVertical: TODO_SPACE.md,
            }}>
            <View
                style={{
                    width: TODO_SIZE.badge,
                    height: TODO_SIZE.badge,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: TODO_RADIUS.sm,
                    backgroundColor: badge.background,
                }}>
                <Icon name={icon} size={TODO_SIZE.icon} color={badge.foreground} />
            </View>
            <UnText size={TODO_TEXT.title} color={surface.textPrimary} numberOfLines={1} style={{flex: 1}}>
                {title}
            </UnText>
            {count > 0 && (
                <UnText size={TODO_TEXT.meta} color={surface.textSecondary} style={{fontVariant: ["tabular-nums"]}}>
                    {count}
                </UnText>
            )}
            <Icon name="chevron-right" size={TODO_SIZE.smallIcon} color={surface.textSecondary} />
        </UnPressable>
    );
}
