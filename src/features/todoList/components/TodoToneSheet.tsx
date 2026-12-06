import {StyleSheet, View} from "react-native";
import {Icon, UnBottomSheet, UnPressable, UnText} from "@/components/un-ui";
import type {TodoTone, TodoToneSwatch} from "../theme/todoDetailPalette";
import {TODO_RADIUS, TODO_SHEET, TODO_SIZE, TODO_SPACE, TODO_TEXT, type TodoSurface} from "../theme/useTodoSurface";
import {TodoAction} from "./TodoAction";

type Props = {
    tone: TodoTone;
    swatches: TodoToneSwatch[];
    surface: TodoSurface;
    onSelect: (tone: TodoTone) => void;
    onClose: () => void;
};

/** 展示当前主题色的明度档位，选择后在详情和弹层内即时预览。 */
export function TodoToneSheet({tone, swatches, surface, onSelect, onClose}: Props) {
    return (
        <UnBottomSheet
            isVisible
            useDefaultContainer={false}
            onBackdropPress={onClose}
            containerStyle={[TODO_SHEET, {gap: TODO_SPACE.lg, backgroundColor: surface.sheetBg}]}>
            <UnText accessibilityRole="header" size={TODO_TEXT.title} weight="600" color={surface.textPrimary}>
                背景色
            </UnText>
            <View style={{flexDirection: "row", flexWrap: "wrap", gap: TODO_SPACE.sm}} accessibilityRole="radiogroup">
                {swatches.map(({id, label, color, ink}) => {
                    const selected = id === tone;
                    return (
                        <UnPressable
                            key={id}
                            accessibilityRole="radio"
                            accessibilityLabel={label}
                            accessibilityState={{checked: selected}}
                            onPress={() => onSelect(id)}
                            style={styles.choice}>
                            <View
                                style={[
                                    styles.swatch,
                                    {
                                        backgroundColor: color,
                                        borderColor: selected ? surface.textPrimary : surface.divider,
                                    },
                                ]}>
                                {selected && <Icon name="check" size={TODO_SIZE.icon} color={ink} />}
                            </View>
                            <UnText
                                size={TODO_TEXT.caption}
                                weight={selected ? "700" : "500"}
                                color={surface.textPrimary}>
                                {label}
                            </UnText>
                        </UnPressable>
                    );
                })}
            </View>
            <View style={{alignSelf: "flex-end"}}>
                <TodoAction label="完成" surface={surface} selected onPress={onClose}>
                    完成
                </TodoAction>
            </View>
        </UnBottomSheet>
    );
}

const styles = StyleSheet.create({
    choice: {minWidth: TODO_SIZE.choice, flex: 1, alignItems: "center", gap: TODO_SPACE.sm},
    swatch: {
        width: "100%",
        height: TODO_SIZE.choice,
        borderWidth: 1,
        borderRadius: TODO_RADIUS.md,
        alignItems: "center",
        justifyContent: "center",
    },
});
