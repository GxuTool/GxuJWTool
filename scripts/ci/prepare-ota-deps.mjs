import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {ROOT} from "./ota-preflight.mjs";

try {
    prepareDependencies();
} catch (error) {
    console.error(`[依赖] ${error.message}`);
    process.exitCode = 1;
}

// 只有同一安装输入下生成且能解析直接依赖的 node_modules 才跳过安装。
function prepareDependencies() {
    const pnpmVersion = process.env.OTA_PNPM_VERSION ?? "10.33.0";
    const store = process.env.PNPM_STORE_DIR ?? path.join(ROOT, ".pnpm-store");
    const modules = path.join(ROOT, "node_modules");
    const stamp = path.join(modules, ".ota-install-fingerprint");
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const hash = createHash("sha256");
    hash.update(JSON.stringify([pnpmVersion, process.version, process.platform, process.arch, store]));
    for (const file of ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc"]) {
        hash.update(file)
            .update("\0")
            .update(fs.readFileSync(path.join(ROOT, file)))
            .update("\0");
    }
    const fingerprint = hash.digest("hex");
    const complete = () =>
        fs.existsSync(path.join(modules, ".modules.yaml")) &&
        fs.existsSync(path.join(modules, ".pnpm", "lock.yaml")) &&
        Object.keys({...pkg.dependencies, ...pkg.devDependencies}).every(name =>
            fs.existsSync(path.join(modules, name, "package.json")),
        );

    if (fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8") === fingerprint && complete()) {
        console.log("[依赖] node_modules 缓存命中，跳过 pnpm install");
        return;
    }

    if (fs.existsSync(stamp)) fs.unlinkSync(stamp);

    execFileSync(
        "corepack",
        [`pnpm@${pnpmVersion}`, "install", "--frozen-lockfile", "--prefer-offline", "--store-dir", store],
        {cwd: ROOT, stdio: "inherit"},
    );
    if (!complete()) throw new Error("pnpm install 完成，但 node_modules 不完整");
    fs.writeFileSync(stamp, fingerprint);
}
