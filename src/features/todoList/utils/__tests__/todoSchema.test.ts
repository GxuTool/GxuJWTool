import {createTodoListSchema, DEFAULT_TODO_ICON} from "../../type/todo";
import {SEEDED_LISTS, TODO_COLOR_OPTIONS} from "../todoPresets";

describe("createTodoListSchema", () => {
    it("裁掉名称两端的空白并补齐默认图标和颜色", () => {
        expect(createTodoListSchema.parse({name: "  每周清单  "})).toEqual({
            name: "每周清单",
            icon: DEFAULT_TODO_ICON,
            color: null,
        });
    });

    it.each(["", " \t\n", "作".repeat(25)])("拒绝无效名称 %j", name => {
        expect(createTodoListSchema.safeParse({name}).success).toBe(false);
    });

    it.each(["作", "作".repeat(24)])("接受长度边界名称 %j", name => {
        expect(createTodoListSchema.parse({name: `  ${name}  `}).name).toBe(
            name,
        );
    });

    it("拒绝白名单外的图标", () => {
        expect(
            createTodoListSchema.safeParse({name: "清单", icon: "unknown"})
                .success,
        ).toBe(false);
    });

    it.each(["red", "#abc", "#12345678", "#12345g"])(
        "拒绝无效强调色 %j",
        color => {
            expect(
                createTodoListSchema.safeParse({name: "清单", color}).success,
            ).toBe(false);
        },
    );

    it("接受所有预置列表和可选颜色", () => {
        for (const list of SEEDED_LISTS) {
            for (const {value: color} of TODO_COLOR_OPTIONS) {
                expect(createTodoListSchema.parse({...list, color}).color).toBe(
                    color,
                );
            }
        }
    });
});
