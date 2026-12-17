import {ScrollView} from "react-native";
import React, {useState} from "react";
import {Button, useTheme} from "@rneui/themed";
import type {PhysicsExperiment} from "gxu-tool-adapters/physicsExperiment";
import moment from "moment";
import "moment/locale/zh-cn";
import Flex from "@/components/un-ui/Flex.tsx";
import {useWebView} from "@/hooks/app.ts";
import {Icon, UnJsonEditor, UnPressable, UnText} from "@/components/un-ui";
import {useUserConfig} from "@/hooks/useUserConfig.ts";
import {Color} from "@/shared/color.ts";
import {usePhysicalExperiment} from "@/features/courseSchedule/hooks/detail/usePhysicalExperiment.ts";
import {useJwAccount} from "@/core/auth/provider/Jw/hooks/useJwAccount.ts";
import {ScheduleScope} from "@/features/courseSchedule/repo/personalSchedule.ts";
import {useStartDay} from "@/features/courseSchedule/hooks/detail/useStartDay.ts";
import {PhyExpCard} from "@/features/physicsExperiment/component/PhyExpCard.tsx";

export function PhyExpScreen() {
    const {store} = useUserConfig();
    const devMode = store(s => s.devMode);

    const {account} = useJwAccount();
    const {year, term} = useStartDay();
    const scope: ScheduleScope | null =
        account?.username && year > 0 && term ? {username: account.username, year, term} : null;

    const {data, status} = usePhysicalExperiment(scope);
    const experiments = Array.isArray(data) ? sortExperiments(data, moment().startOf("day").valueOf()) : [];
    let emptyMessage = "本学期暂无物理实验安排";
    if (!account?.username) {
        emptyMessage = "登录教务账号后可查看物理实验课表";
    } else if (!scope) {
        emptyMessage = "暂未获取到学期信息";
    } else if (status === "loading") {
        emptyMessage = "正在加载物理实验课表…";
    } else if (status === "error" || !Array.isArray(data)) {
        emptyMessage = "暂时无法加载课表，可在物理实验中心查看";
    }

    const {openInWeb} = useWebView();
    function openWeb() {
        openInWeb("物理实验教学中心", {
            uri: "https://pec.gxu.edu.cn/Customer/MasterPage/UserCenterPage.html",
        });
    }

    return (
        <ScrollView contentContainerStyle={{padding: "5%"}}>
            <Flex inline direction="column" align="stretch" gap={10}>
                {experiments.length > 0 ? (
                    experiments.map(({item, isEnded}, index) => (
                        <PhyExpCard
                            key={`${item.date}-${item.experiment}-${item.room}-${index}`}
                            item={item}
                            isEnded={isEnded}
                        />
                    ))
                ) : (
                    <UnText size={14} align="center" style={{paddingVertical: 20}}>
                        {emptyMessage}
                    </UnText>
                )}

                <Button containerStyle={{width: "100%"}} onPress={openWeb}>
                    在物理实验中心查看
                </Button>
                {devMode && <ScheduleDataDebugCard label="查看物理实验课数据" data={data} />}
            </Flex>
        </ScrollView>
    );
}

/** 今天及以后从近到远，过去的标为已结束并按日期倒序，日期待定排在最后。 */
function sortExperiments(experiments: PhysicsExperiment, today: number) {
    return experiments
        .map(item => {
            const date = moment(item.date.trim(), ["YYYY-MM-DD", "YYYYMMDD"], true).valueOf();
            if (Number.isNaN(date)) return {item, group: 2, order: 0};
            if (date < today) return {item, group: 1, order: -date};
            return {item, group: 0, order: date};
        })
        .sort((a, b) => a.group - b.group || a.order - b.order)
        .map(({item, group}) => ({item, isEnded: group === 1}));
}

function ScheduleDataDebugCard({label, data}: {label: string; data: PhysicsExperiment | null}) {
    const {theme} = useTheme();
    const [modalOpen, setModalOpen] = useState(false);

    const backgroundColor = Color(theme.colors.error).setAlpha(theme.mode === "light" ? 0.5 : 0.3).rgbaString;
    return (
        <Flex>
            <UnPressable onPress={() => setModalOpen(true)}>
                <Flex inline style={{padding: 6, borderRadius: 4, backgroundColor}} justify="flex-start" gap={4}>
                    <Icon name="console" size={16} />
                    <UnText weight="bold" size={16}>
                        {label}
                    </UnText>
                </Flex>
            </UnPressable>
            <UnJsonEditor.Modal readOnly visible={modalOpen} onClose={() => setModalOpen(false)} value={data} />
        </Flex>
    );
}
