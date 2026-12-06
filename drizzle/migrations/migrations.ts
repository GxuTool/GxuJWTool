import journal from "./meta/_journal.json";
import m0000 from "./0000_zippy_bulldozer.sql";
import m0001 from "./0001_dizzy_callisto.sql";
import m0002 from "./0002_magenta_warstar.sql";
import m0003 from "./0003_ambitious_mojo.sql";
import m0004 from "./0004_custom_events.sql";
import m0005 from "./0005_simplify_custom_events.sql";
import m0006 from "./0006_todo.sql";
import m0007 from "./0007_todo_list_cascade.sql";

export default {
    journal,
    migrations: {
        m0000,
        m0001,
        m0002,
        m0003,
        m0004,
        m0005,
        m0006,
        m0007,
    },
};
