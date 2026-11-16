import {
    LayoutChangeEvent,
    StyleProp,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    TextStyle,
    View,
    ViewStyle,
} from "react-native";
import {forwardRef, useImperativeHandle, useMemo, useRef, useState} from "react";
import {useTheme} from "@rneui/themed";

export interface GridInputProps extends Omit<TextInputProps, "style"> {
    /** 格子总数，例如学号为 10 */
    length: number;
    /**
     * 分组排版，例如 [2, 2, 6]
     * 不传则为连续排布
     */
    grouping?: number[];
    /** 错误态标红 */
    error?: boolean;
    /** 自定义容器样式 */
    containerStyle?: StyleProp<ViewStyle>;
    /** 单个格子的样式 */
    cellStyle?: StyleProp<ViewStyle>;
    /** 激活（当前光标所在格）的样式 */
    activeCellStyle?: StyleProp<ViewStyle>;
    /** 文字样式 */
    textStyle?: StyleProp<TextStyle>;
    /** 是否禁用输入 */
    disabled?: boolean;
}

const ITEM_GAP = 4; // 同组内格子间距
const GROUP_GAP = 12; // 组与组之间大间距

export const UnGridInput = forwardRef<TextInput, GridInputProps>((props, ref) => {
    const {
        length,
        grouping,
        value = "",
        onChangeText,
        onFocus,
        onBlur,
        error = false,
        disabled = false,
        editable,
        containerStyle,
        cellStyle,
        activeCellStyle,
        textStyle,
        ...restProps
    } = props;

    const {theme} = useTheme();
    const isDisabled = disabled || editable === false;

    const innerRef = useRef<TextInput>(null);
    useImperativeHandle(ref, () => innerRef.current!);

    const [isFocused, setIsFocused] = useState(false);
    const [containerWidth, setContainerWidth] = useState(0);

    // 计算哪些格子索引后面需要留大间距
    const groupEndIndices = useMemo(() => {
        if (!grouping || grouping.length <= 1) return new Set<number>();
        const set = new Set<number>();
        let acc = 0;
        for (let i = 0; i < grouping.length - 1; i++) {
            acc += grouping[i];
            set.add(acc - 1);
        }
        return set;
    }, [grouping]);

    const cellWidth = useMemo(() => {
        if (containerWidth <= 0 || length <= 0) return 0;
        const groupCount = grouping && grouping.length > 1 ? grouping.length - 1 : 0;
        const normalGapCount = length - 1 - groupCount;
        const totalGaps = groupCount * GROUP_GAP + normalGapCount * ITEM_GAP;
        return Math.floor((containerWidth - totalGaps) / length);
    }, [containerWidth, length, grouping]);

    const activeIndex = isFocused ? Math.min(value.length, length - 1) : -1;

    const handleLayout = (e: LayoutChangeEvent) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 0 && w !== containerWidth) {
            setContainerWidth(w);
        }
    };

    return (
        <View style={[styles.container, containerStyle]} onLayout={handleLayout}>
            {/* 顶层透明的真实输入框 */}
            <TextInput
                ref={innerRef}
                value={value}
                onChangeText={onChangeText}
                maxLength={length}
                keyboardType="number-pad"
                editable={!isDisabled}
                onFocus={e => {
                    setIsFocused(true);
                    onFocus?.(e);
                }}
                onBlur={e => {
                    setIsFocused(false);
                    onBlur?.(e);
                }}
                caretHidden
                style={styles.realInput}
                {...restProps}
            />

            {/* 底层纯视觉投射 */}
            <View pointerEvents="none" style={styles.row}>
                {cellWidth > 0 &&
                    Array.from({length}, (_, index) => {
                        const char = value[index] || "";
                        const isCellActive =
                            !isDisabled &&
                            isFocused &&
                            (index === activeIndex || (index === length - 1 && value.length === length));
                        const isLast = index === length - 1;
                        const isGroupEnd = groupEndIndices.has(index);

                        const marginRight = isLast ? 0 : isGroupEnd ? GROUP_GAP : ITEM_GAP;

                        return (
                            <View
                                key={index}
                                style={[
                                    styles.cell,
                                    {
                                        width: cellWidth,
                                        height: Math.round(cellWidth * 1.3),
                                        marginRight,
                                        borderColor: isDisabled
                                            ? theme.colors.grey5
                                            : error
                                              ? theme.colors.error
                                              : isCellActive
                                                ? theme.colors.primary
                                                : theme.colors.grey4,
                                        backgroundColor: isDisabled
                                            ? theme.mode === "dark"
                                                ? "rgba(255,255,255,0.02)"
                                                : "#F3F4F6"
                                            : theme.mode === "dark"
                                              ? "rgba(255,255,255,0.05)"
                                              : "#F9FAFB",
                                    },
                                    cellStyle,
                                    isCellActive && activeCellStyle,
                                ]}>
                                <Text
                                    style={[
                                        styles.cellText,
                                        {
                                            color: isDisabled ? theme.colors.grey3 : theme.colors.black,
                                            fontSize: Math.max(14, Math.floor(cellWidth * 0.55)),
                                        },
                                        textStyle,
                                    ]}>
                                    {char}
                                </Text>
                            </View>
                        );
                    })}
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        width: "100%",
        position: "relative",
        justifyContent: "center",
        marginVertical: 8,
    },
    realInput: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.01,
        zIndex: 2,
    },
    row: {
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
    },
    cell: {
        borderRadius: 6,
        borderWidth: 1.5,
        alignItems: "center",
        justifyContent: "center",
    },
    cellText: {
        fontWeight: "600",
    },
});
