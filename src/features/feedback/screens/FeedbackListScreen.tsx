import {useCallback, useEffect, useLayoutEffect, useRef, useState} from "react";
import {ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View} from "react-native";
import {useNavigation, useRoute} from "@react-navigation/native";
import {feedbackApi} from "@/features/backend/api/feedback.ts";
import {MyFeedbackItemVM, PublicFeedbackItemVM} from "@/features/backend/api/feedbackSchema.ts";
import {jwAuthStore} from "@/core/auth/store.ts";
import dayjs from "dayjs";
import {useTheme} from "@rneui/themed";

const PAGE_SIZE = 10;

type ListItem = PublicFeedbackItemVM | MyFeedbackItemVM;

export function FeedbackListScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const mine: boolean = route.params?.mine === true;
    const [needLogin, setNeedLogin] = useState(false);
    const [list, setList] = useState<ListItem[]>([]); // 列表数据
    const [loading, setLoading] = useState(true); // 首次加载中
    const [refreshing, setRefreshing] = useState(false); // 下拉刷新中
    const [loadingMore, setLoadingMore] = useState(false); // 上拉加载中
    const {theme} = useTheme();

    // 页码和"是否还有下一页"用 ref：它们只参与逻辑判断，不需要触发渲染
    const pageRef = useRef(1);
    const hasMoreRef = useRef(true);
    const loadingMoreRef = useRef(false);

    useLayoutEffect(() => {
        if (mine) return;
        navigation.setOptions({
            headerRight: () => (
                <Text
                    onPress={() => navigation.navigate("myFeedbackList")}
                    style={{color: "#1677ff", fontSize: 15, marginRight: 4}}>
                    我的反馈
                </Text>
            ),
        });
    }, [navigation, mine]);

    const fetchPage = useCallback(
        async (page: number): Promise<{list: ListItem[]; hasMore: boolean}> => {
            if (!mine) return feedbackApi.getPublicList(page, PAGE_SIZE);
            const account = jwAuthStore.getAccount();
            if (!account?.username) {
                setNeedLogin(true);
                return {list: [], hasMore: false};
            }
            setNeedLogin(false);
            return feedbackApi.getMinePage(account.username, page, PAGE_SIZE);
        },
        [mine],
    );

    // 拉取第一页；下拉刷新也走这里，顺便把页码和 hasMore 复位
    const loadList = useCallback(async () => {
        try {
            const res = await fetchPage(1);
            pageRef.current = 1;
            hasMoreRef.current = res.hasMore;
            setList(res.list);
        } catch (e: any) {
            console.warn("获取反馈列表失败:", e?.message);
        }
    }, [fetchPage]);

    // 上拉加载下一页
    const loadMore = useCallback(async () => {
        if (loadingMoreRef.current || refreshing || !hasMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        try {
            const next = pageRef.current + 1;
            const res = await fetchPage(next);
            pageRef.current = next;
            hasMoreRef.current = res.hasMore;
            setList(prev => [...prev, ...res.list]);
        } catch (e: any) {
            console.warn("加载更多反馈失败:", e?.message);
        } finally {
            loadingMoreRef.current = false;
            setLoadingMore(false);
        }
    }, [refreshing, fetchPage]);

    // 页面首次出现时拉一次
    useEffect(() => {
        loadList().finally(() => setLoading(false));
    }, [loadList]);

    // 下拉刷新
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadList();
        setRefreshing(false);
    }, [loadList]);

    // 首次加载中：显示转圈
    if (loading) {
        return (
            <View style={{flex: 1, justifyContent: "center", alignItems: "center"}}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (
        <FlatList
            data={list}
            keyExtractor={item => String(item.id)}
            contentContainerStyle={{padding: 16}}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            onEndReached={loadMore}
            onEndReachedThreshold={0.3}
            ListFooterComponent={loadingMore ? <ActivityIndicator style={{marginVertical: 12}} /> : null}
            ListEmptyComponent={
                <Text style={{textAlign: "center", color: "#999", marginTop: 40}}>
                    {needLogin ? "请先前往设置登录教务账号" : mine ? "暂无提交的反馈" : "暂无反馈"}
                </Text>
            }
            renderItem={({item}) => (
                <Pressable
                    onPress={() => navigation.navigate("feedbackDetail", {item, mine})}
                    style={{backgroundColor: theme.colors.background, borderRadius: 12, padding: 16, marginBottom: 12}}>
                    {/* 状态标签 */}
                    <Text
                        style={{
                            alignSelf: "flex-start",
                            color: "#fff",
                            fontSize: 12,
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                            borderRadius: 4,
                            backgroundColor: item.adminNote ? "#52c41a" : "#ff7875",
                        }}>
                        {item.adminNote ? "已回复" : "待回复"}
                    </Text>
                    {/* 反馈内容预览（最多 2 行） */}
                    <Text numberOfLines={2} style={{fontSize: 18, color: theme.colors.black, marginTop: 8}}>
                        {item.content}
                    </Text>
                    {/* 时间 */}
                    <Text style={{fontSize: 14, color: "#999", marginTop: 8}}>
                        {dayjs(item.createdAt).format("YYYY-MM-DD HH:mm")}
                    </Text>
                </Pressable>
            )}
        />
    );
}
