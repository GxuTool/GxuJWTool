import {mmkv, mmkvStorage} from "@/store/mmkv";
import {DEFAULT_TODO_TONE, TODO_TONES, type TodoTone} from "../theme/todoDetailPalette";
import type {TodoListTarget} from "../type/todo";

/** 每个清单只记录明度档位，详情实际颜色随当前主题色重新推导。 */
export function todoToneKey(target: TodoListTarget): string {
    const id = target.kind === "smart" ? target.key : target.listId;
    return `todo:detail-tone:${target.kind}:${id}`;
}

export function readTodoTone(key: string): TodoTone {
    const value = mmkv.getString(key);
    return TODO_TONES.find(option => option.id === value)?.id ?? DEFAULT_TODO_TONE;
}

export function watchTodoTone(key: string, onChange: () => void): () => void {
    const listener = mmkvStorage.addOnValueChangedListener(changedKey => {
        if (key === changedKey) onChange();
    });
    return () => listener.remove();
}

export function saveTodoTone(key: string, tone: TodoTone) {
    mmkv.set(key, tone);
}
