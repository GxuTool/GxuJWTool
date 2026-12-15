# CI/CD 说明

## 当前状态

- 当前代码面向正式版 `2.2.0 / 20200`，`package.json` 和 Android 版本名统一为 `2.2.0`。
- `beta-ota` 注入 Beta 通道，`ota` 注入正式通道。
- 合并到受保护的发布分支后默认自动发布。新增直接 npm 依赖会写入预检日志，但不再暂停发布。

## 分支模型

```text
main ──切出──> vX.X ──<── feature/fix
                  ├── 快进 ──> ota / beta-ota             → 发布 OTA
                  ├── 快进 ──> main / beta                → 更新通道基线（不发布）
                  └── main/beta ──快进──> apk / beta-apk  → 发布 APK
```

- 唯一代码线是 `vX.X`，feature 只进这里。
- `main` / `beta` 是通道基线，只接收 `vX.X` 快进。
- `ota` / `beta-ota` / `apk` / `beta-apk` 是发布指针，不允许有独有提交。
- `main` 同时是下个版本的切出点。

## 流水线

| Job                                          | 触发                             | 行为                                                        |
|----------------------------------------------|--------------------------------|-----------------------------------------------------------|
| `verify_ota`、`build_ota`                     | MR → `beta-ota` / `ota`        | 检查并试打包，在日志列出预检提示和新增依赖                                          |
| `prepare_ota_publish`、`ota_publish_pipeline` | push → 受保护的 `beta-ota` / `ota` | 输出预检提示后启动自动发布子流水线                                 |
| `build_ota`、`publish_ota`                    | 发布子流水线                         | 生成 bundle，记录预检提示并上传 COS，更新 `version.json` 和 GitLab Release |

预检提示包括：

- `package.json.version` 使用纯版本号，由 CI 注入目标通道。
- `version.json` 中应存在同 `versionCode` 的 APK 条目，且 `ori.official` 非空；真正生成发布记录时仍要求该数据完整。
- 有可读的 `apkCommit` 时检查累计差异。旧 APK 未登记该字段时检查 MR 或 push 的差异。
- 缺少可用的比较基线时只输出提示，不阻止发布。
- 原生文件、图片、字体和原生构建配置变更只输出兼容风险提示。Gradle 仅移除 `versionName` 的 `beta` 后缀时不再单独提示。
- npm 依赖、下载地址、锁文件和新增直接依赖的变化只输出提示，不再阻止或暂停发布。优先与同通道、同 APK 版本的上一份已发布 OTA
  比较依赖声明。
- 新 OTA 的 `versionCode` 必须大于同版本下已有 OTA。
- bundle 内容相同（`sha256`）时复用已有 OTA 条目，不重复追加。

## GitLab Release

- 只有 COS 上传成功后才创建或更新 Release；MR 校验和 `--dry-run` 都不会创建。
- 标签格式：`ota-beta-<OTA versionCode>` / `ota-release-<OTA versionCode>`，例如 `ota-beta-20200103002`。
- Release 名称：`<OTA versionName> · <channel> OTA`。
- 发布说明复用 `version.json` 的 `desc`，并附带通道、App/OTA 版本、commit、OTA bundle、`version.json` 和 APK 链接。
- 同一标签重跑只更新发布说明，不移动已有 tag。需要修订已发布内容时，应发一个更高 `versionCode` 的新 OTA。
- 默认使用 `CI_JOB_TOKEN` 调 GitLab API；如果项目禁用了 job token 或接口返回 403，再配置 `GITLAB_API_TOKEN`。

## 变量

| 变量               | 敏感 | 说明                                                                                       |
| ------------------ | ---- | ------------------------------------------------------------------------------------------ |
| `COS_BUCKET`       | 否   | 桶名，格式 `xxx-1250000000`                                                                |
| `COS_REGION`       | 否   | 如 `ap-guangzhou`                                                                          |
| `COS_SECRET_ID`    | 是   | COS 写入凭证                                                                               |
| `COS_SECRET_KEY`   | 是   | COS 写入凭证                                                                               |
| `GITLAB_NPM_TOKEN` | 是   | 拉取私有 `@gxutool` npm 包；PAT 需要 `read_api`，Deploy Token 需要 `read_package_registry` |
| `GITLAB_API_TOKEN` | 是   | 可选；创建 Release、反查 MR 描述。默认用 `CI_JOB_TOKEN`，改用 PAT 时需要 `api` 权限        |

设置位置：项目 → Settings → CI/CD → Variables。敏感项勾选 Masked 和 Protected；`beta-ota` / `ota` 必须是 Protected 分支，否则变量不会注入。

`GITLAB_NPM_TOKEN` 是必需项。pnpm 10 会忽略项目 `.npmrc` 里的 `${GITLAB_NPM_TOKEN}` 展开，流水线会在 `before_script` 中把它写到临时 userconfig（`.ci-npmrc`），请不要把这个文件提交。

权限建议：单独 CAM 子账号，只给 `cos:PutObject` 到 `GxuToolApp/*`，不要给 Delete，也不要给整个桶的权限。有条件用 STS 临时密钥。

## 分支保护

- `beta-ota` / `ota`：Allowed to push = No one，Allowed to merge = Maintainers。
- 只允许 MR 合并，禁止直接 push；否则 `CI_COMMIT_BEFORE_SHA` 的 diff 基线不可靠。
- 发布 job 使用 `resource_group: gxu-cos-publish`，四条通道串行，避免并发改 `version.json`。

## 本地测试

```bash
pnpm i --frozen-lockfile

# 手动生成 bundle
node scripts/ci/publish-ota.mjs --channel release --phase build

# 用本地分支模拟正式版 MR 预检，生成发布计划
CI_PIPELINE_SOURCE=merge_request_event \
CI_MERGE_REQUEST_DIFF_BASE_SHA="$(git merge-base HEAD origin/ota)" \
pnpm build-ota --channel release
```

## 常见问题

- **通道不匹配**：核对目标分支和 `--channel`。
- **找不到 APK 条目**：先发整包。OTA 不能先于对应 `versionCode` 的 APK 发布，否则没有客户端能收到。
- **预检提示**：查看 `prepare_ota_publish` 或 Jenkins 日志中的原生与依赖变化提示；预检提示不会阻塞发布。
- **CDN 缓存**：脚本会给 `version.json` 设置 `Cache-Control: no-cache`，但仍建议在腾讯云控制台刷新该路径。
- **重复发布**：相同 bundle 会按 `sha256` 复用；如果只是想重试上传，直接重跑流水线即可。
- **Release 401/403**：确认 job token 未被禁用；否则配置 `GITLAB_API_TOKEN`，并给 `api` 权限。发布者至少需要 Developer 角色。
- **Release 已存在**：脚本会先查再更新；如果两个人同时发布，重跑一次即可。已有 tag 不会移动到新 commit。
- **pnpm install 401/404**：检查 `GITLAB_NPM_TOKEN` 是否已配置、是否对项目 86 的 Package Registry 有读取权限；不要依赖项目 `.npmrc` 里的环境变量展开。
