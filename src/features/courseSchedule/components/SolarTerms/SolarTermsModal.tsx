import {Modal, Pressable, ScrollView, Text, View} from "react-native";
import Svg, {Defs, LinearGradient, Path, Stop} from "react-native-svg";
import {type SolarTerm,isSolarTerm} from "./solarTerms";

export const SolarTermsModal = ({
    term,
    visible,
    onShow,
    onClose,
}: {
    term: SolarTerm;
    visible: boolean;
    onShow: () => void;
    onClose: () => void;
}) => {
    const colors = term.colors;
    return (
        <Modal onShow={onShow} visible={visible} animationType="fade" transparent onRequestClose={onClose}>
            <View
                style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: colors.ink + "5C",
                }}>
                <View
                    style={{
                        width: "82%",
                        maxWidth: 420,
                        maxHeight: "88%",
                        borderRadius: 20,
                        overflow: "hidden",
                        backgroundColor: "#FAFCFE",
                        elevation: 6,
                    }}>
                    <View style={{backgroundColor: colors.surface, paddingTop: 25, paddingHorizontal: 44}}>
                        <Text
                            accessibilityRole="header"
                            style={{fontSize: 23, fontWeight: "700", textAlign: "center", color: colors.ink}}>
                            今日 · {term.name}
                        </Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="关闭节气弹窗"
                            onPress={onClose}
                            style={{
                                position: "absolute",
                                top: 2,
                                right: 2,
                                width: 44,
                                height: 44,
                                alignItems: "center",
                                justifyContent: "center",
                            }}>
                            <Text allowFontScaling={false} style={{fontSize: 25, color: colors.accent}}>
                                ×
                            </Text>
                        </Pressable>
                    </View>
                    <View
                        accessible={false}
                        importantForAccessibility="no-hide-descendants"
                        style={{height: 28, backgroundColor: colors.surface}}>
                        <Svg width="100%" height="100%" viewBox="0 0 340 28" preserveAspectRatio="none">
                            <Defs>
                                <LinearGradient id="snow" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <Stop offset="0" stopColor={colors.accent} stopOpacity={0.24} />
                                    <Stop offset="1" stopColor="#FAFCFE" />
                                </LinearGradient>
                            </Defs>
                            <Path
                                d="M0 20 Q20 8 45 16 T100 22 Q135 20 162 24 T236 19 Q280 7 310 16 T340 21 V28 H0 Z"
                                fill="url(#snow)"
                            />
                        </Svg>
                    </View>
                    <ScrollView
                        bounces={false}
                        style={{flexGrow: 0}}
                        contentContainerStyle={{paddingHorizontal: 20, paddingTop: 14, paddingBottom: 22}}>
                        <Text style={{textAlign: "center", fontSize: 15, lineHeight: 23, color: colors.ink}}>
                            {isSolarTerm(term.name) ? "今天是二十四节气中的" : "今天是"}{" "}
                            <Text style={{fontWeight: "700", color: colors.accent}}>{term.name}</Text>。
                        </Text>
                        <Text
                            style={{
                                marginTop: 14,
                                marginHorizontal: 8,
                                fontSize: 14,
                                lineHeight: 22,
                                color: colors.ink,
                            }}>
                            {term.description}
                        </Text>
                        <View
                            style={{
                                marginTop: 18,
                                paddingHorizontal: 22,
                                paddingVertical: 15,
                                borderRadius: 8,
                                backgroundColor: colors.surface,
                            }}>
                            <Text
                                accessible={false}
                                importantForAccessibility="no"
                                style={{
                                    position: "absolute",
                                    top: 5,
                                    left: 12,
                                    fontFamily: "serif",
                                    fontSize: 32,
                                    color: colors.accent + "29",
                                }}>
                                “
                            </Text>
                            <Text
                                style={{
                                    textAlign: "center",
                                    fontFamily: "serif",
                                    fontSize: 17,
                                    lineHeight: 27,
                                    color: colors.ink,
                                }}>
                                {term.poem.lines.join("\n")}
                            </Text>
                            <Text
                                accessible={false}
                                importantForAccessibility="no"
                                style={{
                                    position: "absolute",
                                    bottom: 21,
                                    right: 12,
                                    fontFamily: "serif",
                                    fontSize: 32,
                                    color: colors.accent + "29",
                                }}>
                                ”
                            </Text>
                            <Text
                                style={{
                                    marginTop: 10,
                                    textAlign: "right",
                                    fontSize: 12,
                                    lineHeight: 18,
                                    color: colors.accent,
                                }}>
                                {term.poem.author
                                    ? `——${term.poem.author}${term.poem.title}`
                                    : `——${term.poem.title}`}
                            </Text>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};
