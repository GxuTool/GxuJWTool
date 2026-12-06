import {useCallback, useLayoutEffect, useState} from "react";
import {ActivityIndicator, StatusBar, View} from "react-native";
import {type RouteProp, useIsFocused, useNavigation, useRoute} from "@react-navigation/native";
import type {NativeStackNavigationProp} from "@react-navigation/native-stack";
import {UnText} from "@/components/un-ui";
import {CreateListSheet} from "../components/CreateListSheet";
import {QuickAddBar} from "../components/QuickAddBar";
import {TodoAddButton} from "../components/TodoAddButton";
import {TodoDetailHeaderActions} from "../components/TodoDetailHeaderActions";
import {TodoDetailItems} from "../components/TodoDetailItems";
import {TodoItemSheet} from "../components/TodoItemSheet";
import {TodoListMenu} from "../components/TodoListMenu";
import {TodoLoadError} from "../components/TodoLoadError";
import {TodoSectionCard} from "../components/TodoSectionCard";
import {TodoToneSheet} from "../components/TodoToneSheet";
import {confirmTodoDeletion} from "../components/confirmTodoDeletion";
import {useTodoDetail} from "../hooks/useTodoDetail";
import {useTodoDetailTheme} from "../hooks/useTodoDetailTheme";
import {TODO_SPACE, TODO_TEXT} from "../theme/useTodoSurface";
import type {TodoItem, TodoListInfo, TodoStackParams} from "../type/todo";
import {SMART_LISTS} from "../utils/todoPresets";

type DetailSheet =
    | {type: "add" | "menu" | "tone"}
    | {type: "list"; list: TodoListInfo}
    | {type: "item"; item: TodoItem};

export function TodoDetailScreen() {
    const {params: target} = useRoute<RouteProp<TodoStackParams, "TodoListDetail">>();
    const navigation = useNavigation<NativeStackNavigationProp<TodoStackParams>>();
    const focused = useIsFocused();
    const {surface, swatches, tone, selectTone} = useTodoDetailTheme(target);
    const detail = useTodoDetail(target);
    const {data, now, loading, saving, error, reload} = detail;
    const [sheet, setSheet] = useState<DetailSheet | null>(null);
    const list = data?.list;
    const canManage = Boolean(list);
    const title = target.kind === "smart" ? SMART_LISTS.find(preset => preset.key === target.key)?.title : list?.name;
    const closeSheet = () => setSheet(null);

    const renderHeaderActions = useCallback(
        () => (
            <TodoDetailHeaderActions
                surface={surface}
                saving={saving}
                onAppearance={() => setSheet({type: "tone"})}
                onManage={canManage ? () => setSheet({type: "menu"}) : undefined}
            />
        ),
        [surface, saving, canManage],
    );
    useLayoutEffect(() => {
        navigation.setOptions({
            title: title ?? "待办事项",
            headerStyle: {backgroundColor: surface.headerBg},
            headerTintColor: surface.textPrimary,
            contentStyle: {backgroundColor: surface.pageBg},
            headerRight: renderHeaderActions,
        });
    }, [navigation, title, surface, renderHeaderActions]);

    function confirmDelete(listToDelete: TodoListInfo) {
        closeSheet();
        confirmTodoDeletion({
            title: "删除清单？",
            message: `「${listToDelete.name}」及其中全部事项将永久删除。`,
            actionLabel: "删除清单",
            onConfirm: async () => {
                if ((await detail.removeList(listToDelete.id)) && navigation.isFocused()) navigation.goBack();
            },
        });
    }

    return (
        <View style={{flex: 1, backgroundColor: surface.pageBg}}>
            {focused && <StatusBar barStyle={surface.isLight ? "dark-content" : "light-content"} />}
            {loading && !data && (
                <ActivityIndicator style={{flex: 1}} accessibilityLabel="正在读取事项" color={surface.action} />
            )}
            {error && (
                <View style={{margin: TODO_SPACE.lg}}>
                    <TodoSectionCard surface={surface}>
                        <TodoLoadError message={error} surface={surface} onRetry={reload} />
                    </TodoSectionCard>
                </View>
            )}
            {!data && !loading && !error && (
                <UnText size={TODO_TEXT.body} color={surface.textSecondary} style={{margin: TODO_SPACE.lg}}>
                    该清单已删除
                </UnText>
            )}
            {data && (
                <>
                    <TodoDetailItems
                        items={data.items}
                        now={now}
                        surface={surface}
                        disabled={saving}
                        showList={target.kind === "smart"}
                        onCompleted={detail.toggleCompleted}
                        onImportant={detail.toggleImportant}
                        onEdit={item => setSheet({type: "item", item})}
                    />
                    <TodoAddButton surface={surface} disabled={saving} onPress={() => setSheet({type: "add"})} />
                </>
            )}
            {sheet?.type === "tone" && (
                <TodoToneSheet
                    tone={tone}
                    swatches={swatches}
                    surface={surface}
                    onSelect={selectTone}
                    onClose={closeSheet}
                />
            )}
            {sheet?.type === "add" && data && (
                <QuickAddBar
                    surface={surface}
                    now={now}
                    saving={saving}
                    importantByDefault={target.kind === "smart" && target.key === "important"}
                    onClose={closeSheet}
                    onSubmit={detail.createItem}
                />
            )}
            {sheet?.type === "menu" && list && (
                <TodoListMenu
                    surface={surface}
                    onClose={closeSheet}
                    onEdit={() => setSheet({type: "list", list})}
                    onDelete={() => confirmDelete(list)}
                />
            )}
            {sheet?.type === "list" && (
                <CreateListSheet
                    visible
                    surface={surface}
                    saving={saving}
                    initialValues={sheet.list}
                    onClose={closeSheet}
                    onSubmit={input => detail.updateList(sheet.list.id, input)}
                />
            )}
            {sheet?.type === "item" && (
                <TodoItemSheet
                    item={sheet.item}
                    now={now}
                    surface={surface}
                    saving={saving}
                    onClose={closeSheet}
                    onSave={input => detail.updateItem(sheet.item.id, input)}
                    onDelete={() => detail.removeItem(sheet.item.id)}
                />
            )}
        </View>
    );
}
