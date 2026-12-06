import type {PropsWithChildren} from "react";
import {StyleSheet, View} from "react-native";
import {Icon, UnPressable} from "@/components/un-ui";
import {TODO_RADIUS, TODO_SIZE, type TodoSurface} from "../theme/useTodoSurface";
import {type TodoListIcon, todoListIcons} from "../type/todo";
import {TODO_COLOR_OPTIONS, TODO_ICON_LABELS} from "../utils/todoPresets";

type OptionProps = PropsWithChildren<{
    label: string;
    selected: boolean;
    disabled: boolean;
    activeBackground: string;
    onPress: () => void;
}>;

function Option({label, selected, disabled, activeBackground, onPress, children}: OptionProps) {
    return (
        <UnPressable
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{checked: selected, disabled}}
            disabled={disabled}
            onPress={onPress}
            style={[styles.choice, selected && {backgroundColor: activeBackground}]}>
            {children}
        </UnPressable>
    );
}

type Props = {
    icon: TodoListIcon;
    color: string | null;
    disabled: boolean;
    surface: TodoSurface;
    onSelectIcon: (icon: TodoListIcon) => void;
    onSelectColor: (color: string | null) => void;
};

/** 新建表单共享的图标与强调色选择区。 */
export function CreateListOptions({icon, color, disabled, surface, onSelectIcon, onSelectColor}: Props) {
    const activeBackground = surface.badge(surface.primary).background;

    return (
        <>
            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="图标">
                {todoListIcons.map(option => (
                    <Option
                        key={option}
                        label={TODO_ICON_LABELS[option]}
                        selected={icon === option}
                        disabled={disabled}
                        activeBackground={activeBackground}
                        onPress={() => onSelectIcon(option)}>
                        <Icon
                            name={option}
                            size={TODO_SIZE.icon}
                            color={icon === option ? surface.action : surface.textSecondary}
                        />
                    </Option>
                ))}
            </View>
            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="强调色">
                {TODO_COLOR_OPTIONS.map(({label, value}) => (
                    <Option
                        key={label}
                        label={label}
                        selected={color === value}
                        disabled={disabled}
                        activeBackground={activeBackground}
                        onPress={() => onSelectColor(value)}>
                        <View
                            style={[
                                styles.swatch,
                                {
                                    borderColor: color === value ? surface.action : surface.divider,
                                    backgroundColor: value ?? activeBackground,
                                },
                            ]}>
                            {value === null && (
                                <Icon name="theme-light-dark" size={TODO_SIZE.smallIcon} color={surface.action} />
                            )}
                        </View>
                    </Option>
                ))}
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    row: {flexDirection: "row", flexWrap: "wrap"},
    choice: {
        width: TODO_SIZE.choice,
        height: TODO_SIZE.choice,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: TODO_RADIUS.md,
        overflow: "hidden",
    },
    swatch: {
        width: TODO_SIZE.swatch,
        height: TODO_SIZE.swatch,
        borderRadius: TODO_RADIUS.pill,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
    },
});
