import {Flex, Icon, UnIconProps, UnText} from "@/components/un-ui";
import {AuthState} from "@/core/auth/engine/auth.type.ts";
import {useTheme} from "@rneui/themed";

export type MaterialIconName = Extract<UnIconProps, {type?: "material"}>["name"];

export interface FeatureItem {
    icon: MaterialIconName;
    title: string;
    desc: string;
}

export const FeatureCards = ({authState, items}: {authState: AuthState; items: FeatureItem[]}) => {
    const {theme} = useTheme();
    return (
        <Flex direction="column" gap={14} style={{marginTop: 28, paddingHorizontal: 4}}>
            {items.map(item => (
                <Flex key={item.title} direction="row" align="flex-start" gap={12}>
                    <Flex
                        inline
                        align="center"
                        justify="center"
                        style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            backgroundColor: "rgba(156,163,175,0.12)",
                        }}>
                        <Icon
                            name={item.icon}
                            size={20}
                            color={authState.status === "authenticated" ? theme.colors.primary : theme.colors.grey2}
                        />
                    </Flex>
                    <Flex direction="column" align="flex-start" gap={2} style={{flex: 1}}>
                        <UnText
                            size={15}
                            bold
                            color={authState.status === "authenticated" ? theme.colors.primary : theme.colors.grey2}>
                            {item.title}
                        </UnText>
                        <UnText size={13} color="#9CA3AF" lineHeight={18}>
                            {item.desc}
                        </UnText>
                    </Flex>
                </Flex>
            ))}
        </Flex>
    );
};
