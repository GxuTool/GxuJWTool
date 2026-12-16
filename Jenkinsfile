pipeline {
    agent { label 'ota-node' }

    options {
        disableConcurrentBuilds()
    }

    parameters {
        choice(name: 'OTA_CHANNEL', choices: ['beta', 'release'], description: 'OTA 发布通道')
        booleanParam(name: 'PUBLISH', defaultValue: false, description: '构建完成后分发 OTA')
    }

    environment {
        GITLAB_API_URL = 'https://gitlab.unde.site/api/v4'
        GITLAB_PROJECT_ID = 'gxutool/gxu_tool_app'
    }

    stages {
        stage('准备依赖') {
            steps {
                script {
                    env.OTA_CHANNEL = params.OTA_CHANNEL
                    def branch = env.GIT_BRANCH?.replaceFirst('^origin/', '')?.trim()
                    if (!branch) {
                        error('SCM 未提供 GIT_BRANCH，请检查 Job 的分支配置')
                    }
                    env.OTA_BRANCH = branch
                    if (env.GIT_PREVIOUS_SUCCESSFUL_COMMIT) {
                        env.OTA_BASE_SHA = env.GIT_PREVIOUS_SUCCESSFUL_COMMIT
                    }
                }
                withCredentials([string(credentialsId: 'gxu-npm-token', variable: 'GITLAB_NPM_TOKEN')]) {
                    sh 'node scripts/ci/prepare-ota-deps.mjs'
                }
            }
        }

        stage('构建 OTA') {
            steps {
                sh 'node scripts/ci/publish-ota.mjs --phase build --channel "$OTA_CHANNEL"'
                archiveArtifacts artifacts: 'dist/ota/index.android.bundle,dist/ota/build.json'
            }
        }

        stage('分发 OTA') {
            when {
                expression { params.PUBLISH }
            }
            steps {
                withCredentials([
                    string(credentialsId: 'gxu-gitlab-api-token', variable: 'GITLAB_API_TOKEN'),
                    usernamePassword(credentialsId: 'gxu-cos', usernameVariable: 'COS_SECRET_ID', passwordVariable: 'COS_SECRET_KEY')
                ]) {
                    sh 'node scripts/ci/publish-ota.mjs --phase publish --channel "$OTA_CHANNEL"'
                }
            }
        }
    }
}
