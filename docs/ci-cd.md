# OTA 脚本用法

## 命令

在仓库根目录使用 Node.js 22、Git 和 Corepack 执行。依赖脚本默认使用 pnpm 10.33.0，锁定的 `gxu-tool-adapters` 包可匿名下载。

```sh
node scripts/ci/prepare-ota-deps.mjs
node scripts/ci/publish-ota.mjs --channel beta --phase verify
node scripts/ci/publish-ota.mjs --channel beta --phase build
node scripts/ci/publish-ota.mjs --channel beta --phase publish
```

`verify` 检查底包并输出兼容性提示。`build` 生成 `dist/ota/index.android.bundle` 和 `dist/ota/build.json`。`publish` 校验同一提交和通道的产物，上传 COS，确认公开地址可下载后再写清单和 GitLab Release。已安装依赖时，可用 `pnpm build-ota --channel beta` 生成本地发布计划。

## 环境变量与权限

| 环境变量 | 用途 |
| --- | --- |
| `OTA_CHANNEL` | `beta` 或 `release`，默认 `release`。`--channel` 可覆盖。 |
| `OTA_BRANCH` | 发布必填。填检出的分支短名；提供时必须与通道匹配：`beta → beta`、`release → main`，不匹配会直接退出。脚本会把本地 `HEAD` 与该分支的远端头部比较。 |
| `OTA_BASE_SHA` | 可选。APK 无可用 `apkCommit` 时，用作兼容性检查的比较基线。 |
| `GITLAB_API_URL`、`GITLAB_PROJECT_ID`、`GITLAB_API_TOKEN` | 发布必填。分别填 GitLab API v4 URL、项目 ID 或完整路径、具有 `api` scope 的令牌。令牌需能读取目标项目并创建或更新 Release，以及创建 OTA 标签。 |
| `COS_BUCKET`、`COS_REGION`、`COS_SECRET_ID`、`COS_SECRET_KEY` | 发布必填。填写 COS 桶、地域和凭据，凭据需有目标桶 `GxuToolApp/*` 的 `cos:PutObject` 权限。 |

## 运行约定

- 调用方负责检出源码并拉取完整 Git 历史和标签。构建和分发使用同一次检出的提交、同一通道和对应产物。
- 两个通道共用 `version.json`，调用方需将分发串行执行。
- 新发布的 bundle 使用包含完整 SHA-256 的对象路径 `GxuToolApp/ota/<APK versionCode>/<OTA versionCode>-<sha256>.index.android.bundle`，上传、公开校验和清单写入同一个地址，失败后同版本号重试不会复用旧内容的 `immutable` 缓存。复用已有条目时继续使用并校验原 `bundleUrl`。
- 发布和复用已有条目时，均从 `bundleUrl` 原地址检查 HTTP 200、非空、字节数和 SHA-256。下载校验失败会在有限重试后退出，阻止更新清单和 Release。
- OTA 编号取日期候选号、公开清单中的最大 OTA 编号加一、本地两个通道的最大 OTA 标签编号加一这三者的最大值。
- APK 条目、版本和发布说明约定见 [发布流程与发布说明](./release.md)。
