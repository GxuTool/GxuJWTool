import {useState} from "react";
import {SectionList, StyleSheet, View} from "react-native";
import {TODO_SIZE, TODO_SPACE, type TodoSurface} from "../theme/useTodoSurface";
import type {TodoItem} from "../type/todo";
import {TodoAction} from "./TodoAction";
import {TodoItemRow} from "./TodoItemRow";

type Props = {
    items: TodoItem[];
    now: Date;
    surface: TodoSurface;
    showList: boolean;
    disabled: boolean;
    onEdit: (item: TodoItem) => void;
    onCompleted: (item: TodoItem) => void;
    onImportant: (item: TodoItem) => void;
};

/** 详情中已完成组默认折叠，展开后可撤回完成状态。 */
export function TodoDetailItems({items, now, surface, showList, disabled, onEdit, onCompleted, onImportant}: Props) {
    const [expanded, setExpanded] = useState(false);
    const active = items.filter(item => !item.isCompleted);
    const completed = items.filter(item => item.isCompleted);
    const sections = [
        {key: "active", data: active},
        {key: "completed", data: expanded ? completed : []},
    ];
    const completedLabel = `已完成 (${completed.length})`;

    return (
        <SectionList
            style={{flex: 1}}
            contentContainerStyle={{padding: TODO_SPACE.lg, paddingBottom: TODO_SIZE.choice + TODO_SPACE.xl * 2}}
            sections={sections}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled={false}
            keyExtractor={item => String(item.id)}
            ItemSeparatorComponent={
                <View style={{height: StyleSheet.hairlineWidth, backgroundColor: surface.divider}} />
            }
            renderSectionHeader={({section}) => {
                if (section.key !== "completed" || completed.length === 0) return null;
                return (
                    <View
                        style={{
                            alignItems: "flex-start",
                            marginTop: TODO_SPACE.sm,
                            borderTopColor: surface.divider,
                            borderTopWidth: active.length ? StyleSheet.hairlineWidth : 0,
                        }}>
                        <TodoAction
                            label={completedLabel}
                            surface={surface}
                            accessibilityState={{expanded}}
                            icon={expanded ? "chevron-down" : "chevron-right"}
                            onPress={() => setExpanded(!expanded)}>
                            {completedLabel}
                        </TodoAction>
                    </View>
                );
            }}
            renderItem={({item}) => (
                <View style={{backgroundColor: surface.cardBg}}>
                    <TodoItemRow
                        item={item}
                        now={now}
                        showList={showList}
                        surface={surface}
                        disabled={disabled}
                        onEdit={() => onEdit(item)}
                        onCompleted={() => onCompleted(item)}
                        onImportant={() => onImportant(item)}
                    />
                </View>
            )}
        />
    );
}
