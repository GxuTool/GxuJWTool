import {useState} from "react";
import {ActivityIndicator, ScrollView, StyleSheet, View} from "react-native";
import {type NavigationProp, useNavigation} from "@react-navigation/native";
import {UnText} from "@/components/un-ui";
import {BottomActionBar} from "../components/BottomActionBar";
import {CreateListSheet} from "../components/CreateListSheet";
import {TodoListRow} from "../components/TodoListRow";
import {TodoLoadError} from "../components/TodoLoadError";
import {TodoSectionCard} from "../components/TodoSectionCard";
import {useTodoLists} from "../hooks/useTodoLists";
import {TODO_SPACE, TODO_TEXT, useTodoSurface} from "../theme/useTodoSurface";
import type {TodoListTarget, TodoStackParams} from "../type/todo";
import {SMART_LISTS} from "../utils/todoPresets";

export function TodoHomeScreen() {
    const surface = useTodoSurface();
    const navigation = useNavigation<NavigationProp<TodoStackParams>>();
    const {overview, loading, error, saving, reload, createList} = useTodoLists();
    const [sheetVisible, setSheetVisible] = useState(false);

    const handleSelectList = (target: TodoListTarget) => navigation.navigate("TodoListDetail", target);

    return (
        <View style={{flex: 1}}>
            {loading && !overview ? (
                <View style={{flex: 1, justifyContent: "center"}}>
                    <ActivityIndicator accessibilityLabel="正在读取待办列表" color={surface.primary} />
                </View>
            ) : (
                <ScrollView
                    style={{flex: 1}}
                    contentContainerStyle={{
                        paddingBottom: TODO_SPACE.xl,
                    }}>
                    <TodoSectionCard surface={surface}>
                        {error && <TodoLoadError message={error} surface={surface} onRetry={reload} />}
                        {overview && (
                            <>
                                {SMART_LISTS.map(({key, title, icon}) => (
                                    <TodoListRow
                                        key={key}
                                        title={title}
                                        icon={icon}
                                        accent={surface.accents[key]}
                                        count={overview.smartCounts[key]}
                                        surface={surface}
                                        onPress={() => handleSelectList({kind: "smart", key})}
                                    />
                                ))}
                                <View
                                    style={{
                                        height: StyleSheet.hairlineWidth,
                                        backgroundColor: surface.divider,
                                        marginHorizontal: TODO_SPACE.lg,
                                        marginVertical: TODO_SPACE.xs,
                                    }}
                                />
                                {overview.lists.map(list => (
                                    <TodoListRow
                                        key={list.id}
                                        title={list.name}
                                        icon={list.icon}
                                        accent={list.color ?? surface.primary}
                                        count={list.activeCount}
                                        surface={surface}
                                        onPress={() => handleSelectList({kind: "custom", listId: list.id})}
                                    />
                                ))}
                                {overview.lists.length === 0 && (
                                    <UnText
                                        size={TODO_TEXT.meta}
                                        color={surface.textSecondary}
                                        style={{padding: TODO_SPACE.lg}}>
                                        还没有自定义列表，点击下方新增
                                    </UnText>
                                )}
                            </>
                        )}
                    </TodoSectionCard>
                </ScrollView>
            )}
            <BottomActionBar surface={surface} disabled={!overview} onPress={() => setSheetVisible(true)} />
            <CreateListSheet
                visible={sheetVisible}
                saving={saving}
                surface={surface}
                onClose={() => setSheetVisible(false)}
                onSubmit={createList}
            />
        </View>
    );
}
