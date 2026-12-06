import {StyleSheet, View} from "react-native";
import Flex from "./Flex.tsx";
import {Dialog, Text, useTheme} from "@rneui/themed";
import {BaseColor, Color} from "@/shared/color.ts";
import {useCallback, useEffect, useRef, useState} from "react";
import type {ComponentType} from "react";
import {UnPressable} from "@/components/un-ui";
import WheelColorPickerModule from "react-native-wheel-color-picker";

interface Props {
    size: number;
    color: string;
    onColorChange: (color: string) => void;
}

/**
 * 上游 types.d.ts 仍继承 React 19 已移除的 React.Props，这里只声明实际用到的属性，
 * 避免依赖 skipLibCheck 掩盖类型问题。
 */
const WheelColorPicker = WheelColorPickerModule as unknown as ComponentType<{
    color?: string;
    onColorChange?: (color: string) => void;
    thumbSize?: number;
    sliderSize?: number;
    gapSize?: number;
    swatches?: boolean;
}>;

/**
 * 将任意合法颜色归一化为大写 6 位 HEX；非法值回退黑色，避免脏数据中断渲染。
 */
function toHex(color: string | undefined): string {
    try {
        return Color(color ?? BaseColor.black).hexString().toUpperCase();
    } catch {
        return BaseColor.black;
    }
}

/**
 * 作用：颜色选择入口。触发器展示色块 + HEX 文本，点击后在 Dialog 中打开色轮。
 * 入参：size 触发器高度；color 当前颜色；onColorChange 关闭时回传大写 HEX。
 * 修改注意：色轮颜色与预览色分开维护，避免 onColorChange 回灌触发重复动画；
 * 回传前与上次已提交值比较，重复颜色不回调。
 */
export function ColorPicker(props: Partial<Props>) {
    const {theme} = useTheme();
    const [visible, setVisible] = useState(false);
    const [hex, setHex] = useState(() => toHex(props.color));
    const [wheelColor, setWheelColor] = useState(hex);
    const lastEmitted = useRef(hex);

    useEffect(() => {
        const next = toHex(props.color);
        setHex(next);
        setWheelColor(next);
        lastEmitted.current = next;
    }, [props.color]);

    const handleOpen = useCallback(() => {
        const next = toHex(props.color);
        setHex(next);
        setWheelColor(next);
        lastEmitted.current = next;
        setVisible(true);
    }, [props.color]);

    const handleWheelChange = useCallback((next: string) => {
        setHex(next.toUpperCase());
    }, []);

    const handleConfirm = useCallback(() => {
        setVisible(false);
        if (hex !== lastEmitted.current) {
            lastEmitted.current = hex;
            props.onColorChange?.(hex);
        }
    }, [hex, props.onColorChange]);

    const size = props.size ?? 30;

    const style = StyleSheet.create({
        labelContainer: {
            borderColor: theme.colors.grey4,
            borderWidth: 1,
            borderRadius: 5,
            padding: 5,
            height: size,
        },
        colorLabel: {
            width: size * (2 / 3),
            height: size * (2 / 3),
            borderRadius: 3,
            backgroundColor: hex,
        },
        dialog: {
            width: "90%",
            maxWidth: 360,
            paddingHorizontal: 16,
            paddingVertical: 20,
        },
        wheelContainer: {
            height: 300,
            width: "100%",
            maxWidth: 260,
            alignSelf: "center",
        },
    });

    return (
        <>
            <UnPressable onPress={handleOpen}>
                <Flex style={style.labelContainer} gap={10} inline>
                    <View style={style.colorLabel} />
                    <Text>{hex.toUpperCase()}</Text>
                </Flex>
            </UnPressable>
            <Dialog
                isVisible={visible}
                onBackdropPress={handleConfirm}
                overlayStyle={[style.dialog, {backgroundColor: theme.colors.grey5}]}>
                <Dialog.Title title="选择颜色" titleStyle={{color: theme.colors.black}} />
                <View style={style.wheelContainer}>
                    <WheelColorPicker
                        color={wheelColor}
                        onColorChange={handleWheelChange}
                        thumbSize={32}
                        sliderSize={24}
                        gapSize={16}
                        swatches={false}
                    />
                </View>
                <Dialog.Actions>
                    <Dialog.Button title={`确定 ${hex.toUpperCase()}`} onPress={handleConfirm} />
                </Dialog.Actions>
            </Dialog>
        </>
    );
}
