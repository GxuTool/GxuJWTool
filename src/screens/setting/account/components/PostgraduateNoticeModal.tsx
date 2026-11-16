import {Modal, ScrollView, StyleSheet, TouchableOpacity, View} from "react-native";
import {useTheme} from "@rneui/themed";
import {UnText} from "@/components/un-ui";

export const PostgraduateNoticeModal = ({visible, onClose}: {visible: boolean; onClose: () => void}) => {
    const {theme} = useTheme();

    return (
        <Modal visible={visible} animationType="fade" transparent>
            <View style={styles.overlay}>
                <View style={[styles.modalCard, {backgroundColor: theme.colors.white}]}>
                    <UnText size={20} bold style={styles.modalTitle}>
                        注意
                    </UnText>
                    <ScrollView>
                        <UnText size={15} style={styles.modalContent}>
                            根据学号的规则，你可能是研究生。研究生与本科生的教务系统彼此分离，
                            无法登陆本科生教务系统。但你仍可以通过APP登录统一认证系统，
                            以体验我们接入的考勤系统和文件系统等功能。如果我们的判断错误， 请通过任意渠道向开发者反馈。
                        </UnText>
                    </ScrollView>
                    <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
                        <UnText size={16} bold color={theme.colors.primary} style={styles.modalCloseButton}>
                            我知道了
                        </UnText>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center",
        padding: 16,
    },
    modalCard: {
        width: "88%",
        maxWidth: "90%",
        borderRadius: 14,
        paddingVertical: 18,
        paddingHorizontal: 16,
        elevation: 6,
        maxHeight: "80%",
    },
    modalTitle: {
        marginBottom: 12,
        textAlign: "center",
    },
    modalContent: {
        lineHeight: 22,
        marginBottom: 16,
    },
    modalCloseButton: {
        textAlign: "center",
        marginTop: 8,
        paddingVertical: 8,
    },
});
