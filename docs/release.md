# 发布流程与发布说明

## 版本号

- App 版本：`package.json.versionCode` 和 `android/app/build.gradle` 的 `versionCode` 必须一致。
- App 版本名由 `package.json.version` 提供，例如 `2.2.0`；`android/app/build.gradle` 的 `versionName` 必须与之保持一致。
- 客户端以**已安装 APK 的 `versionName`** 判断 OTA 渠道：含 `beta`（忽略大小写）走 beta 渠道，否则走 release 渠道。
  因此 beta 整包的 `versionName` 必须带 `beta`（如 `2.2.0 beta`），正式包不得带。
- OTA 版本号在所有通道和 APK 版本之间全局递增。
- OTA 版本名示例为 `2.2.0-beta-103002` 和 `2.2.0-103002`。

## OTA 发布

1. 由外部 OTA Job 检出目标分支，选择 `beta` 或 `release`。通道与分支固定对应：`beta → beta`、`release → main`；提供 `OTA_BRANCH` 时脚本会校验，不匹配直接退出。
2. 保持 `PUBLISH` 未勾选，先构建并检查归档的 bundle 和 `build.json`。
3. 确认后勾选 `PUBLISH` 运行。脚本在分发阶段预检并校验产物，上传 bundle 和 `version.json`，然后创建或更新 GitLab Release。
4. 客户端下载后计算一次 SHA-256 并校验，写入 bundle、完整性文件和四段标记。后续原生冷启动只校验完整性文件格式和精确字节数，已安装版本复用时再核对清单提供的期望摘要，均不再重复计算整文件 SHA-256。

命令、环境变量和编号规则见 [OTA 脚本用法](./ci-cd.md)。

要求：

- Beta 与正式版都执行底包兼容性检查。
- `version.json` 里必须已有对应通道和 `versionCode` 的 APK 条目并填有 `ori.official`。新 APK 条目应记录实际构建时的完整 `apkCommit`。
- 旧 APK 条目缺少 `apkCommit` 时，预检回退到 `OTA_BASE_SHA` 并在日志说明比较范围。没有可用的基线时，预检提示无法比较。
- OTA 不能先于 APK；新版本先发整包，再发 OTA。

## GitLab Release

- 每次 OTA 发布成功后自动创建或更新 GitLab Release。
- 标签：`ota-beta-<OTA versionCode>` / `ota-release-<OTA versionCode>`。
- 名称：`<OTA versionName> · <channel> OTA`。
- 说明：复用本次 OTA 的发布说明，并附通道、App/OTA 版本、commit。
- 附件以链接形式提供 OTA bundle、`version.json` 和对应 APK，文件仍由 COS 托管，不占 GitLab 仓库空间。
- 重跑同一 OTA 只更新 Release 说明；已有 tag 不移动。要修订已发布内容，必须发新的 OTA `versionCode`。
- 新发布的 bundle 对象路径包含 OTA versionCode 与完整 SHA-256，避免发布失败后同版本号重试覆盖带 `immutable` 缓存的旧对象；历史条目保留原 `bundleUrl` 并继续按原地址复用和校验。

## APK 发布（规划）

1. `vX.X` → `main` / `beta`，更新通道基线，不发布。
2. `main` / `beta` → `apk` / `beta-apk`，发布整包。
3. 版本号变更在 `vX.X` 上完成，`package.json` 和 `android/app/build.gradle` 同时改。
4. 整包构建校验签名、`versionCode` 单调性和通道字符串，再上传并用 PR 描述更新 `version.json`。
5. 整包发布同样创建独立 Release（建议标签 `apk-beta-<versionCode>` / `apk-release-<versionCode>`，规划中）。

## 发布说明

OTA 发布说明按构建提交和 `OTA_BRANCH` 指定的分支查找已合并的 MR。找到 MR 时按以下优先级取文本：

1. `<!-- release-notes:start -->...<!-- release-notes:end -->` 之间的内容。
2. `## 更新内容` / `## Release Notes` 这一节。
3. 整段描述，描述为空时取 MR 标题。

没有可用的 MR 说明时，使用构建提交的说明。

脚本会去掉 Markdown 标记、图片、链接和 HTML 注释，截断到 4000 字符，然后写入 `version.json` 的 `desc`；同一份文本也会作为 GitLab Release 的更新内容。

模板见 `.gitlab/merge_request_templates/Release.md`。

## version.json

```json
{
    "beta": [
        {
            "versionName": "2.2.0 beta",
            "versionCode": 20200,
            "apkCommit": "<APK 构建记录中的完整 Git SHA>",
            "desc": "...",
            "dependency": "",
            "ori": {"official": "https://file.unde.site/GxuToolApp/beta/gxu_tool_app-v2.2.0%20beta.apk"},
            "ota": [
                {
                    "versionName": "2.2.0-beta-103002",
                    "versionCode": 20200103002,
                    "desc": "...",
                    "bundleUrl": "https://file.unde.site/GxuToolApp/ota/20200/20200103002-0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.index.android.bundle",
                    "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
                    "commit": "..."
                }
            ]
        }
    ],
    "release": []
}
```

- 通道数组按 `versionCode` 降序；客户端用 `find(v => v.versionCode > 当前)` 取第一条。
- `ota` 数组也按 `versionCode` 降序。
- `sha256` 用于发布端校验、客户端下载时计算并核对摘要，以及已安装版本复用前与完整性文件中的摘要比对；原生冷启动不计算整文件 SHA-256。`commit` 客户端不读取，用于发布追踪和幂等。
- 历史清单条目缺少 `sha256` 时，客户端下载仍做 Metro 文件头检查并计算实际摘要写入完整性文件；已安装版本复用信任完整性文件中记录的摘要。

## 回滚

- 客户端一旦下载并写入 OTA 标记，删除 `version.json` 条目不会自动回滚。
- 回滚方式：基于上一个版本代码重新打一个更高 `versionCode` 的 OTA，发到同一通道；客户端会覆盖。
- 客户端只在下载校验阶段计算 bundle 的 SHA-256，并在完整性文件中记录摘要与精确字节数；原生冷启动只校验标记、完整性文件格式和精确大小，不再重复计算整文件哈希。文件缺失、完整性文件异常或大小不符会删除 `ota_version` 并回退到 APK 内置 bundle。应用运行期间的 JS 崩溃仍没有热回退，发布前务必在真机测试包上验证。

## 渠道修正

- 客户端会记录已应用 OTA 的渠道；若记录渠道与 APK 渠道不一致（例如 release 包装了 beta OTA），启动时会直接下载目标渠道的最新 OTA 覆盖，允许 `versionCode` 比当前 OTA 低。
- 原生层加载 OTA 时会再次校验 `ota_version` 里的渠道，并校验同目录完整性文件格式和精确字节数，不匹配则删除标记并回退到 APK 内置代码；已安装版本复用时核对清单提供的期望摘要，不再重复计算整文件 SHA-256。
- `ota_version` 保持四段格式 `otaVersionCode|appVersionCode|channel|versionName`。同编号目录还包含 `index.android.bundle.integrity`，内容为 ASCII 单行 `v1|<sha256>|<size>`，由客户端在下载校验通过后生成并随 bundle 一起提交；`ota_version` 是最后生效的开关。
- 新原生层要求四段标记对应的完整性文件有效。旧原生层会忽略该伴随文件，仍可加载新客户端写出的四段标记，但需要安装包含新原生代码的整包后才具备启动校验能力。缺少完整性文件的旧 OTA 在新原生层首次启动时会回退内置 bundle，随后由客户端重新下载。
- 设置页「代码版本」显示原生实际加载的 OTA（内置时显示「内置」），已下载待重启的版本会单独提示。
- 渠道判断依赖 APK 内的 `react-native-device-info`；没有该模块的旧 APK 无法自我修正，需要安装新整包。

## 排查

- `[OTA] 检查失败`：看网络、`version.json` 是否可访问、通道是否匹配。
- `[OTA] 下载或应用失败`：看 bundle URL、COS 权限、文件大小。
- 首次启动只下载，第二次启动才加载；验证时至少启动两次。
- Release 创建失败时，先看 job 日志里的 GitLab API 状态码；OTA 已上传成功的情况下，直接重跑发布 job 会复用 OTA 并补建 Release。
