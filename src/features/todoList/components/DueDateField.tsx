import {useState} from "react";
import {Keyboard, View} from "react-native";
import DateTimePicker, {type DateType, useDefaultStyles} from "react-native-ui-datepicker";
import "dayjs/locale/zh-cn";
import {TODO_SPACE, type TodoSurface} from "../theme/useTodoSurface";
import {endOfTodoDay, quickDueDates, todoDayKey} from "../utils/todoDates";
import {TodoAction} from "./TodoAction";

type Props = {
    value: Date | null;
    now: Date;
    surface: TodoSurface;
    disabled: boolean;
    onChange: (value: Date | null) => void;
};

/** 选择单个本地日期。快捷日期与日历共用日末归一化逻辑。 */
export function DueDateField({value, now, surface, disabled, onChange}: Props) {
    const [showCalendar, setShowCalendar] = useState(false);
    const calendarStyles = useDefaultStyles(surface.isLight ? "light" : "dark");
    const selectedDay = value && todoDayKey(value);
    const selectedBackground = surface.badge(surface.primary).background;

    function select(date: Date | null) {
        setShowCalendar(false);
        onChange(date);
    }

    function selectCalendarDay({date}: {date: DateType}) {
        if (disabled || date == null) return;
        const end = endOfTodoDay(date);
        if (Number.isFinite(end.getTime())) select(end);
    }

    return (
        <View style={{gap: TODO_SPACE.xs}}>
            <View style={{flexDirection: "row", flexWrap: "wrap", gap: TODO_SPACE.xs}}>
                {quickDueDates(now).map(({label, date}) => {
                    const selected = !showCalendar && selectedDay === todoDayKey(date);
                    return (
                        <TodoAction
                            key={label}
                            label={label}
                            surface={surface}
                            selected={selected}
                            accessibilityState={{selected}}
                            disabled={disabled}
                            onPress={() => select(date)}>
                            {label}
                        </TodoAction>
                    );
                })}
                <TodoAction
                    label="选择日期"
                    surface={surface}
                    selected={showCalendar}
                    disabled={disabled}
                    accessibilityState={{expanded: showCalendar}}
                    onPress={() => {
                        Keyboard.dismiss();
                        setShowCalendar(!showCalendar);
                    }}>
                    选择日期…
                </TodoAction>
                {value && (
                    <TodoAction label="清除截止日期" surface={surface} disabled={disabled} onPress={() => select(null)}>
                        清除
                    </TodoAction>
                )}
            </View>
            {showCalendar && (
                <DateTimePicker
                    mode="single"
                    locale="zh-cn"
                    firstDayOfWeek={1}
                    date={value ?? undefined}
                    onChange={selectCalendarDay}
                    styles={{
                        ...calendarStyles,
                        day_label: {color: surface.textPrimary},
                        today_label: {color: surface.action, fontWeight: "700"},
                        selected: {backgroundColor: selectedBackground},
                        selected_label: {color: surface.action, fontWeight: "700"},
                        month_selector_label: {color: surface.textPrimary},
                        year_selector_label: {color: surface.textPrimary},
                        button_prev_image: {tintColor: surface.action},
                        button_next_image: {tintColor: surface.action},
                    }}
                />
            )}
        </View>
    );
}
