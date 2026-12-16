# Jenkins OTA 构建与发布

## 启动 Jenkins

在 `~/docker/jenkins` 部署。已有 `docker-compose.yml` 时，将以下服务和卷合并到原文件，保留现有部署配置。首次部署可保存为 `compose.yaml`，并用 `sudo install -d -o 1000 -g 1000 jenkins_home` 创建可写的持久化目录。`dockerfile_inline` 需要 Docker Compose 2.17.0 或更高版本。

```yaml
services:
    jenkins:
        image: jenkins/jenkins:lts-jdk21
        restart: unless-stopped
        ports:
            - "16000:8080"
        volumes:
            - ./jenkins_home:/var/jenkins_home

    ota-node:
        build:
            context: .
            dockerfile_inline: |
                FROM node:22-bookworm-slim AS node
                FROM jenkins/inbound-agent:latest-jdk21
                USER root
                COPY --from=node /usr/local/ /usr/local/
                RUN apt-get update \
                    && apt-get install -y --no-install-recommends git \
                    && rm -rf /var/lib/apt/lists/* \
                    && corepack enable
                USER jenkins
        restart: unless-stopped
        depends_on:
            - jenkins
        environment:
            JENKINS_URL: http://jenkins:8080
            JENKINS_WEB_SOCKET: "true"
            JENKINS_AGENT_NAME: ota-node
            JENKINS_AGENT_WORKDIR: /home/jenkins/agent
            JENKINS_SECRET: "${JENKINS_SECRET:-}"
            COS_BUCKET: "${COS_BUCKET:-}"
            COS_REGION: "${COS_REGION:-}"
        volumes:
            - ota-agent-home:/home/jenkins/agent

volumes:
    ota-agent-home:
```

1. 在此目录运行 `docker compose up -d jenkins`，从服务器的 `16000` 端口打开 Jenkins，完成初始化并安装 Pipeline、Git 和 Credentials Binding 插件。
2. 在 **Manage Jenkins → Nodes** 新建 Permanent Agent。名称和标签均设为 `ota-node`，远程工作目录为 `/home/jenkins/agent`，执行器数量为 `1`，用途选 **仅限标签匹配的作业**，启动方式选 **Launch agent by connecting it to the controller**。
3. 将节点页面上的连接密钥及实际 COS 桶名、地域填到同目录的 `.env`。该文件只保存在部署服务器上。

   ```dotenv
   JENKINS_SECRET=替换为节点连接密钥
   COS_BUCKET=替换为实际桶名
   COS_REGION=ap-guangzhou
   ```

4. 运行 `docker compose up -d --build ota-node`，确认 `ota-node` 在 Jenkins 中显示在线。

## 配置 Pipeline Job

新建一个 **Pipeline** Job。在 **Definition** 选择 **Pipeline script from SCM**，SCM 选择 **Git**，仓库地址填 `https://gitlab.unde.site/gxutool/gxu_tool_app.git`，配置可读仓库的 SCM 凭据。**Branches to build** 填 `*/v2.3`，**Script Path** 填 `Jenkinsfile`。发布源码由这个 SCM 分支配置决定。

保留完整克隆和标签拉取。如果配置了 **Advanced clone behaviours**，取消勾选 **Shallow clone** 和 **No tags**（Do not fetch tags）。使用过关闭标签或浅克隆的工作区时，先用新的完整 checkout 建立工作区。完整历史供底包差异检查使用，OTA 标签参与分配版本号。

| Jenkins 凭据 ID | 类型 | 用途 |
| --- | --- | --- |
| `gxu-npm-token` | Secret text | 准备依赖时绑定为 `GITLAB_NPM_TOKEN`。需能读取 GitLab 项目 86 的 npm 仓库。PAT 用 `read_api`，Deploy Token 用 `read_package_registry`。 |
| `gxu-gitlab-api-token` | Secret text | 发布时绑定为 `GITLAB_API_TOKEN`。需有 `api` scope，以及读取目标项目和创建或更新 Release 与 OTA 标签的权限。 |
| `gxu-cos` | Username with password | 发布时绑定为 `COS_SECRET_ID` 和 `COS_SECRET_KEY`。需有目标桶 `GxuToolApp/*` 的 `cos:PutObject` 权限。 |

构建节点从 Compose 环境取得 `COS_BUCKET`、`COS_REGION`。Job 从 SCM 检出的分支生成 `OTA_BRANCH`，并在可用时将上一次成功构建的提交传为 `OTA_BASE_SHA`。发布脚本使用实际 `HEAD` 对照 GitLab 分支最新提交。

## 运行与切换

- 切换时停用旧 GitLab CI 发布任务和相关触发配置，并确认正在执行的旧发布任务已结束。这个 Jenkins Job 串行运行，两个通道共用同一个 `version.json`。
- 首次点 **Build Now** 默认只构建 `beta`，归档 `dist/ota/index.android.bundle` 和 `dist/ota/build.json`。后续可用 **Build with Parameters** 选择 `beta` 或 `release`。
- 勾选 `PUBLISH` 会启动一次新运行，重新 checkout SCM 和构建，并使用本次产物分发。脚本会检查底包记录、构建信息和发布分支，上传 COS 并创建或更新 GitLab Release。
- 新 OTA 保留日期序号规则。编号取日期候选号、公开 `version.json` 中最大 OTA 编号加一、本地 `ota-beta-*` 和 `ota-release-*` 标签中最大编号加一三者的最大值。

本地已安装依赖时，可用 `node scripts/ci/publish-ota.mjs --channel beta --phase build` 试构建，或用 `pnpm build-ota --channel beta` 生成本地发布计划。发布约定见 [发布流程与发布说明](./release.md)。
