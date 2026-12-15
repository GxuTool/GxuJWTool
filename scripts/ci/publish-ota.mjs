#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {putObject} from "./cos.mjs";
import {gitLabRequest, hasGitLabApi} from "./gitlab.mjs";
import {createOrUpdateOtaRelease} from "./gitlab-release.mjs";
import {git, ROOT, verifyOta} from "./ota-preflight.mjs";

const MAX_DESC_LENGTH = 4000;
const MANIFEST_KEY = "GxuToolApp/version.json";
const BUILD_DIR = path.join(ROOT, "dist", "ota");
const BUNDLE_PATH = path.join(BUILD_DIR, "index.android.bundle");
const BUILD_INFO_PATH = path.join(BUILD_DIR, "build.json");

main().catch(error => {
    console.error(`[OTA] 失败: ${error.message}`);
    process.exitCode = 1;
});

function parseArgs(argv) {
    const result = {channel: process.env.OTA_CHANNEL ?? "release", phase: "dry-run"};

    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        if (arg === "--channel") {
            result.channel = argv[(index += 1)];
        } else if (arg === "--phase") {
            result.phase = argv[(index += 1)];
        } else if (arg === "--desc") {
            result.desc = argv[(index += 1)];
        } else if (arg === "--approve-new-dependencies") {
            // 兼容旧流水线参数；预检不再阻塞发布。
        } else if (arg === "--dry-run") {
            result.phase = "dry-run";
        } else if (arg === "--help" || arg === "-h") {
            printHelp();
            process.exit(0);
        } else {
            throw new Error(`未知参数: ${arg}`);
        }
    }

    if (!["beta", "release"].includes(result.channel)) {
        throw new Error(`不支持的 OTA 通道: ${result.channel}`);
    }
    if (!["verify", "build", "publish", "dry-run"].includes(result.phase)) {
        throw new Error(`不支持的 OTA 阶段: ${result.phase}`);
    }
    const {CI_PIPELINE_SOURCE, CI_MERGE_REQUEST_TARGET_BRANCH_NAME, CI_COMMIT_BRANCH} = process.env;
    const branch =
        CI_PIPELINE_SOURCE === "merge_request_event" ? CI_MERGE_REQUEST_TARGET_BRANCH_NAME : CI_COMMIT_BRANCH;
    const branchChannel = {"beta-ota": "beta", ota: "release"}[branch];
    if (branchChannel && result.channel !== branchChannel) {
        throw new Error(`分支 ${branch} 只允许使用 ${branchChannel} 通道`);
    }
    if (CI_PIPELINE_SOURCE === "merge_request_event" && result.phase === "publish") {
        throw new Error("MR 流水线只执行校验和构建");
    }
    return result;
}

function printHelp() {
    console.log(`用法: node scripts/ci/publish-ota.mjs [选项]

  --channel beta|release   目标通道，默认取 OTA_CHANNEL 或 release
  --phase verify           检查线上 APK 条目和本次发布的兼容性并输出提示
  --phase build            注入通道并构建 bundle 和构建信息
  --phase publish          校验构建产物和 COS 源站清单，上传并创建或更新 Release
  --approve-new-dependencies  兼容旧流水线参数，不再阻塞发布
  --dry-run                校验并构建，只生成本地发布计划（默认）
  --desc <text>            覆盖版本说明，默认取 MR 描述
  -h, --help               查看帮助`);
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const {channel, phase} = args;
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const commit = git(["rev-parse", "HEAD"]).trim();

    if (phase === "build") {
        buildBundle(pkg, channel, commit);
        return;
    }

    if (phase === "publish" && !hasGitLabApi()) {
        throw new Error("缺少 GitLab API 配置，无法创建 Release");
    }
    const {manifest, entry, appVersionCode, apkCommit, base, addedDependencies, issues} = await verifyOta(
        pkg,
        channel,
        () => fetchJson(pkg.versionJsonUrl),
    );
    for (const issue of issues) console.warn(`[OTA] 预检提示：${issue}`);
    const checkScope = apkCommit
        ? `底包累计检查，比较基线 ${base}`
        : base
          ? `本次变更检查，比较基线 ${base}`
          : "未执行变更比较";
    const checkResult = issues.length ? `${issues.length} 项提示，继续发布流程` : "无提示";
    console.log(`[OTA] ${channel}/${appVersionCode} 预检完成（${checkResult}），${checkScope}`);
    if (addedDependencies.length) {
        console.log(`[OTA] 检测到新增 npm 依赖：${addedDependencies.join("、")}`);
    }
    if (phase === "verify") {
        if (process.env.CI_PIPELINE_SOURCE === "push") writePublishPipeline();
        return;
    }
    if (!manifest || !entry || typeof entry.ori?.official !== "string" || !entry.ori.official.trim()) {
        throw new Error(`线上 version.json 无法读取或不包含可发布的 ${channel}/${appVersionCode} APK 条目`);
    }

    if (phase === "dry-run") buildBundle(pkg, channel, commit);
    const bundle = fs.readFileSync(BUNDLE_PATH);
    const sha256 = hashBundle(bundle);
    const buildInfo = JSON.parse(fs.readFileSync(BUILD_INFO_PATH, "utf8"));
    if (
        buildInfo.channel !== channel ||
        buildInfo.commit !== commit ||
        buildInfo.appVersionCode !== appVersionCode ||
        buildInfo.sha256 !== sha256
    ) {
        throw new Error("构建产物的提交、通道、APK 版本或 SHA-256 与本次发布不匹配");
    }

    const otaList = Array.isArray(entry.ota) ? entry.ota : [];
    const latest = otaList.reduce((max, item) => (!max || item.versionCode > max.versionCode ? item : max), null);
    // 重跑已上传的提交时补 Release。最新包同内容时也复用；回滚到更早内容则发新编号。
    const duplicate =
        otaList.find(item => item.commit === commit && item.sha256 === sha256) ??
        (latest?.sha256 === sha256 ? latest : null);
    const isBranchPublish = ["push", "parent_pipeline"].includes(process.env.CI_PIPELINE_SOURCE);
    if (phase === "publish" && !duplicate && isBranchPublish) {
        const branch = process.env.CI_COMMIT_BRANCH;
        const remote = git(["ls-remote", "--exit-code", "origin", `refs/heads/${branch}`]).trim();
        if (remote.split("\t")[0] !== commit) {
            console.log(`[OTA] ${branch} 已有更新提交，跳过过期构建 ${commit}`);
            return;
        }
    }

    let item = duplicate;
    if (!item) {
        const plan = buildNewPlan(pkg, channel, appVersionCode, otaList, latestOtaVersionCode(manifest));
        const description = sanitizeDescription(
            args.desc ??
                process.env.CI_MERGE_REQUEST_DESCRIPTION ??
                (await fetchMergeRequestDescription()) ??
                process.env.CI_COMMIT_MESSAGE ??
                "",
        );
        item = {...plan, desc: description || `OTA ${plan.versionName}`, sha256, commit};
        entry.ota = [...otaList, item].sort((left, right) => right.versionCode - left.versionCode);
    }

    const manifestJson = `${JSON.stringify(manifest, null, 4)}\n`;
    console.log(
        `[OTA] ${duplicate ? "复用" : "计划发布"} ${item.versionName} (${item.versionCode}) -> ${item.bundleUrl}`,
    );
    if (phase === "dry-run") {
        fs.writeFileSync(path.join(BUILD_DIR, "version.json"), manifestJson, "utf8");
        return;
    }

    if (!duplicate) {
        await putObject({
            key: bundleKey(channel, appVersionCode, item.versionCode),
            body: bundle,
            contentType: "application/octet-stream",
            cacheControl: "public, max-age=31536000, immutable",
        });
        await putObject({
            key: MANIFEST_KEY,
            body: Buffer.from(manifestJson, "utf8"),
            contentType: "application/json; charset=utf-8",
            cacheControl: "no-cache, no-store, must-revalidate",
        });
        console.log("[OTA] COS 上传完成");
    }
    const result = await createOrUpdateOtaRelease({
        channel,
        appVersion: pkg.version,
        appVersionCode,
        ota: item,
        commit: item.commit ?? commit,
        releaseNotes: item.desc,
        versionJsonUrl: pkg.versionJsonUrl,
        apkUrl: entry.ori.official,
    });
    console.log(`[Release] ${result.webUrl ?? result.tagName}`);
}

// 根据预检结果生成自动发布子流水线。
function writePublishPipeline() {
    const command = 'node scripts/ci/publish-ota.mjs --channel "$OTA_CHANNEL" --phase publish';
    const pipeline = {
        include: [{local: "/.gitlab/ci/ota-jobs.yml"}],
        stages: ["build", "publish"],
        build_ota: {extends: ".ota_build"},
        publish_ota: {
            extends: ".ota_publish",
            when: "on_success",
            allow_failure: false,
            script: [command],
        },
    };
    const output = path.join(ROOT, "dist", "ota-publish-pipeline.yml");
    fs.mkdirSync(path.dirname(output), {recursive: true});
    fs.writeFileSync(output, `${JSON.stringify(pipeline, null, 4)}\n`, "utf8");
}

function hashBundle(bundle) {
    return crypto.createHash("sha256").update(bundle).digest("hex");
}

async function fetchJson(url) {
    const manifestUrl = new URL(url);
    manifestUrl.searchParams.set("_", String(Date.now()));
    const response = await fetch(manifestUrl, {
        headers: {"Cache-Control": "no-cache"},
        signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
        throw new Error(`GET ${url} 失败: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

function buildBundle(pkg, channel, commit) {
    const cli = path.join(ROOT, "node_modules", "react-native", "cli.js");
    if (!fs.existsSync(cli)) {
        throw new Error("找不到 node_modules/react-native/cli.js，先执行 pnpm install");
    }

    fs.mkdirSync(BUILD_DIR, {recursive: true});
    if (fs.existsSync(BUILD_INFO_PATH)) fs.unlinkSync(BUILD_INFO_PATH);
    if (fs.existsSync(BUNDLE_PATH)) fs.unlinkSync(BUNDLE_PATH);
    const entryPath = path.join(BUILD_DIR, "ota-entry.js");
    fs.writeFileSync(
        entryPath,
        `globalThis.__GXU_OTA_CHANNEL__ = ${JSON.stringify(channel)};\nrequire("../../index.js");\n`,
    );
    console.log(`[OTA] 构建 ${channel} bundle -> ${path.relative(ROOT, BUNDLE_PATH)}`);
    try {
        const env = {...process.env};
        if (env.OTA_METRO_CACHE_DIR) {
            // Metro 0.83 的文件索引默认存到系统临时目录，为这次构建指定可缓存的位置。
            const fileMapCache = path.resolve(ROOT, env.OTA_METRO_CACHE_DIR, "files");
            fs.mkdirSync(fileMapCache, {recursive: true});
            Object.assign(env, {TMPDIR: fileMapCache, TEMP: fileMapCache, TMP: fileMapCache});
        }
        execFileSync(
            process.execPath,
            [
                cli,
                "bundle",
                "--platform",
                "android",
                "--dev",
                "false",
                "--entry-file",
                path.relative(ROOT, entryPath),
                "--bundle-output",
                BUNDLE_PATH,
            ],
            {cwd: ROOT, env, stdio: "inherit"},
        );
    } finally {
        fs.unlinkSync(entryPath);
    }
    const bundle = fs.readFileSync(BUNDLE_PATH);
    if (!bundle.length) throw new Error("Metro 生成了空的 bundle");
    const sha256 = hashBundle(bundle);
    fs.writeFileSync(
        BUILD_INFO_PATH,
        `${JSON.stringify(
            {
                channel,
                commit,
                appVersionCode: Number(pkg.versionCode),
                sha256,
            },
            null,
            4,
        )}\n`,
        "utf8",
    );
}

/**
 * 读取所有通道已发布的最大 OTA 编号，保证新补丁 id 全局顺延。
 * @param manifest 线上 version.json
 * @returns 当前最大 OTA versionCode；没有记录时返回 0
 */
function latestOtaVersionCode(manifest) {
    return Object.values(manifest).reduce((max, versions) => {
        if (!Array.isArray(versions)) return max;
        return versions.reduce((channelMax, version) => {
            const items = Array.isArray(version?.ota) ? version.ota : [];
            return items.reduce((otaMax, item) => Math.max(otaMax, item.versionCode ?? 0), channelMax);
        }, max);
    }, 0);
}

function buildNewPlan(pkg, channel, appVersionCode, otaList, latestVersionCode) {
    const dateSeq = todaySeq();
    const usedSequences = otaList
        .map(item => {
            const match = /-(\d{4})(\d{2})$/.exec(item.versionName ?? "");
            return match && match[1] === dateSeq ? Number(match[2]) : null;
        })
        .filter(value => value !== null);
    const sequence = String((usedSequences.length ? Math.max(...usedSequences) : 0) + 1).padStart(2, "0");
    const dateVersionCode = Number(`${appVersionCode}${dateSeq}${sequence}`);
    const versionCode = Math.max(latestVersionCode + 1, dateVersionCode);
    if (!Number.isSafeInteger(versionCode)) {
        throw new Error(`生成的 OTA versionCode 超出安全整数范围: ${versionCode}`);
    }
    const patchSuffix = String(versionCode).slice(String(appVersionCode).length);
    return {
        versionName: `${pkg.version}${channel === "beta" ? "-beta" : ""}-${patchSuffix}`,
        versionCode,
        bundleUrl: new URL(`/${bundleKey(appVersionCode, versionCode)}`, pkg.versionJsonUrl).toString(),
    };
}

function bundleKey(appVersionCode, versionCode) {
    return `GxuToolApp/ota/${appVersionCode}/${versionCode}.index.android.bundle`;
}

function todaySeq() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Shanghai",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());
    const month = parts.find(part => part.type === "month").value;
    const day = parts.find(part => part.type === "day").value;
    return `${month}${day}`;
}

async function fetchMergeRequestDescription() {
    const {CI_COMMIT_SHA, CI_COMMIT_BRANCH} = process.env;
    if (!CI_COMMIT_SHA || !hasGitLabApi()) {
        return null;
    }

    let mergeRequests;
    try {
        mergeRequests = await gitLabRequest(
            "GET",
            `/repository/commits/${encodeURIComponent(CI_COMMIT_SHA)}/merge_requests`,
        );

        if (Array.isArray(mergeRequests) && CI_COMMIT_BRANCH) {
            const candidates = mergedMergeRequests(mergeRequests, CI_COMMIT_BRANCH);
            if (candidates.length === 0) {
                const query = new URLSearchParams({
                    state: "merged",
                    target_branch: CI_COMMIT_BRANCH,
                    order_by: "updated_at",
                    sort: "desc",
                    per_page: "20",
                });
                const branchMergeRequests = await gitLabRequest("GET", `/merge_requests?${query}`);
                mergeRequests = Array.isArray(branchMergeRequests)
                    ? branchMergeRequests.filter(mergeRequest => matchesCommit(mergeRequest, CI_COMMIT_SHA))
                    : [];
            }
        }
    } catch (error) {
        console.warn(`[OTA] 获取 MR 描述失败: ${error.message}`);
        return null;
    }

    if (!Array.isArray(mergeRequests)) return null;
    const candidates = mergedMergeRequests(mergeRequests, CI_COMMIT_BRANCH);
    candidates.sort(
        (left, right) => new Date(right.merged_at ?? 0).getTime() - new Date(left.merged_at ?? 0).getTime(),
    );
    const mergeRequest = candidates[0] ?? (CI_COMMIT_BRANCH ? null : mergeRequests[0]);
    return mergeRequest?.description || mergeRequest?.title || null;
}

function mergedMergeRequests(mergeRequests, branch) {
    return mergeRequests.filter(
        mergeRequest => mergeRequest.state === "merged" && (!branch || mergeRequest.target_branch === branch),
    );
}

function matchesCommit(mergeRequest, commit) {
    return [mergeRequest.sha, mergeRequest.merge_commit_sha, mergeRequest.squash_commit_sha].includes(commit);
}

function sanitizeDescription(value) {
    let text = String(value ?? "");
    const marker = text.match(/<!--\s*release-notes:start\s*-->([\s\S]*?)<!--\s*release-notes:end\s*-->/i);

    if (marker) {
        text = marker[1];
    } else {
        text = text.replace(/<!--[\s\S]*?-->/g, "");
        const section = text.match(/^##\s*(?:更新内容|Release Notes?)\s*$/im);
        if (section) {
            const start = section.index + section[0].length;
            const rest = text.slice(start);
            const next = rest.search(/^##\s+/m);
            text = next >= 0 ? rest.slice(0, next) : rest;
        }
    }

    text = text
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/^\s*[-*]\s*\[[ xX]\]\s*/gm, "- ")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/__([^_]+)__/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/^```.*$/gm, "")
        .replace(/[ \t]+$/gm, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

    return text.slice(0, MAX_DESC_LENGTH);
}
