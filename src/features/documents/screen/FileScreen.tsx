import {ActivityIndicator, View} from "react-native";
import {useEffect, useMemo, useState} from "react";
import WebView from "react-native-webview";
import CookieManager from "@preeternal/react-native-cookie-manager";
import {useTheme} from "@rneui/themed";
import {userMgr} from "@/js/mgr/user.ts";
import {UnText} from "@/components/un-ui";

/**
 * 直接加载新 OA 的文件查看页面，让页面用自己的模板和样式渲染正文，
 * 不从接口里取正文再自行排版。
 *
 * 登录态来自 cookie(token) 与 localStorage["admin.net:access-token"]（JSON 字符串）。
 *
 * @param route 参数为文件 id
 * @constructor
 **/

const OA_ORIGIN = "https://oa.gxu.edu.cn";
const OA_TOKEN_STORAGE_KEY = "admin.net:access-token";
const CONTENT_ONLY_CSS = `
    .layout-header,
    .layout-aside,
    .layout-aside-mobile,
    .layout-aside-mobile-mode,
    .layout-columns-aside,
    .layout-navbars-tagsview,
    .layout-navbars-breadcrumb-index,
    .layout-breadcrumb-seting,
    .layout-backtop-header-fixed,
    .wenjian-detail-container .action-bar {
        display: none !important;
    }

    html, body, #app, .layout-container, .layout-columns-warp, .layout-main,
    .layout-main-scroll, .layout-main-scroll .el-scrollbar__wrap,
    .layout-main-scroll .el-scrollbar__view, .layout-parent {
        height: auto !important;
        min-height: 100vh !important;
        overflow: visible !important;
        background: #fff !important;
    }

    .layout-padding, .layout-padding-view, .layout-padding-auto {
        position: static !important;
        height: auto !important;
        padding: 0 !important;
        margin: 0 !important;
        overflow: visible !important;
        border: none !important;
        border-radius: 0 !important;
    }

    .layout-container .layout-main .layout-main-scroll .layout-parent {
        padding: 0 !important;
    }

    .wenjian-detail-page, .wenjian-detail-container {
        width: 100% !important;
        max-width: none !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
        background: #fff !important;
    }

    .file-body-content, .html-content-wrapper {
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
    }

    .html-content-wrapper .html-content-inner {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        margin: 0 auto !important;
    }
    `;

const buildViewUrl = (fileId: number | string) : string => {
    return `${OA_ORIGIN}/#/gxuoa/wenjian/view/${fileId}`;
};

// @ts-ignore
export function FileScreen({route}) {
    const {fileId} = route.params;
    const {theme} = useTheme();
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            const savedToken = await userMgr.wjxt.getToken();

            if (savedToken) {
                try {
                    // 页面本身和页面内发出的接口请求都依赖 token cookie
                    await CookieManager.set(OA_ORIGIN, {name: "token", value: savedToken});
                    await CookieManager.flush();
                } catch (e) {
                    console.warn("设置 OA token cookie 失败:", e);
                }
            }

            if (!cancelled) {
                setToken(savedToken ?? null);
                setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [fileId]);

    /**
     * 在页面脚本执行前：
     * 1. 写入 OA 前端读取的 access token
     * 2. 注入"只保留正文"的样式（样式表在 head 中，路由切换后依然生效）
     */
    const injectedJavaScriptBeforeContentLoaded = useMemo(() => {
        const tokenScript = token
            ? `try {
                localStorage.setItem(${JSON.stringify(OA_TOKEN_STORAGE_KEY)}, JSON.stringify(${JSON.stringify(token)}));
            } catch (e) {}`
            : "";

        return `${tokenScript}
                (function () {
                    var apply = function () {
                        if (document.getElementById("gxuoa-content-only")) return;
                        var style = document.createElement("style");
                        style.id = "gxuoa-content-only";
                        style.textContent = ${JSON.stringify(CONTENT_ONLY_CSS)};
                        (document.head || document.documentElement).appendChild(style);
                    };
                    if (document.readyState === "loading") {
                        document.addEventListener("DOMContentLoaded", apply);
                    } else {
                        apply();
                    }
                })();
                true;`;
    }, [token]);

    if (loading) {
        return (
            <View style={{flex: 1, justifyContent: "center", alignItems: "center"}}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    if (!token) {
        return (
            <View style={{flex: 1, justifyContent: "center", alignItems: "center"}}>
                <UnText size={16} color={theme.colors.grey3}>
                    登录状态已失效，请重新登录
                </UnText>
            </View>
        );
    }

    return (
        <View style={{flex: 1}}>
            <WebView
                source={{uri: buildViewUrl(fileId)}}
                injectedJavaScriptBeforeContentLoaded={injectedJavaScriptBeforeContentLoaded}
                originWhitelist={["*"]}
                domStorageEnabled={true}
                javaScriptEnabled={true}
                startInLoadingState={true}
            />
        </View>
    );
}
