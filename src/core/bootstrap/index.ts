import {hydrateAuth} from "@/core/auth/authLogin/hydrate.ts";
import {openAppEvent} from "@/features/feedback/api/event.ts";
import {checkOTA, cleanStaleOTA} from "@/core/ota.ts";
import {initDB} from "@/core/db.ts";
import {ensureStartDay} from "@/features/courseSchedule/repo/startDay.ts";
import {migrateTemplates} from "@/features/evaluation/store/defaultTemplate.ts";
import {syncInfo} from "@/core/repo/userProfileServer.ts";
import {runStartup} from "@/core/auth/authLogin/runStartup.ts";

function safe<T>(p: Promise<T>, label: string) {
    return p.catch(e => console.warn(`${label}:`, e));
}

let started: boolean = false;

/**
 * 这是APP冷启动的总装配入口，协调DB、开学日、OTA、自动登录和同步信息等等
 */
export const bootstrapApp = () => {
    hydrateAuth();

    if (started) return;
    started = true;

    // 非 DB、不阻塞首屏：与 DB 初始化并行，各自失败不影响别处
    safe(openAppEvent(), "openAppEvent");
    safe(
        cleanStaleOTA().then(() => checkOTA()),
        "checkOTA",
    );

    // ── 有先后顺序的核心启动链 ──
    const dbReady = safe(initDB(), "initDB");
    safe(ensureStartDay(), "ensureStartDay");

    // 依赖 DB 的本地迁移
    dbReady.then(() => safe(migrateTemplates(), "migrateTemplates"));

    // 认证编排（与开学日并行，不无谓等待；Phase 1 教务 → Phase 2 考勤 ∥ 统一认证）
    const authReady = safe(runStartup(), "autoLogin");

    // 现在等 DB 和教务认证都就绪后再同步档案！
    Promise.all([dbReady, authReady]).then(([, report]) => {
        const jwUsername = report?.username;
        if (jwUsername && report?.results.jw.status === "authenticated") {
            safe(syncInfo(jwUsername), "syncInfo");
        }
    });
};
