import {Alert, Keyboard} from "react-native";

type Options = {title: string; message: string; actionLabel: string; onConfirm: () => void};

/** 统一单项和清单的删除确认。取消或点按遮罩时不发起写入。 */
export function confirmTodoDeletion({title, message, actionLabel, onConfirm}: Options) {
    Keyboard.dismiss();
    Alert.alert(
        title,
        message,
        [
            {text: "取消", style: "cancel"},
            {text: actionLabel, style: "destructive", onPress: onConfirm},
        ],
        {cancelable: true},
    );
}
