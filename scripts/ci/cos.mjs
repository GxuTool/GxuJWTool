import crypto from "node:crypto";

function sha1(value) {
    return crypto.createHash("sha1").update(value).digest("hex");
}

function hmacSha1(key, value) {
    return crypto.createHmac("sha1", key).update(value).digest("hex");
}

function encodeRfc3986(value) {
    return encodeURIComponent(value).replace(/[!'()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodeKey(key) {
    return key.split("/").map(encodeRfc3986).join("/");
}

function requiredEnv(name) {
    const value = process.env[name];
    if (!value) throw new Error(`缺少环境变量 ${name}`);
    return value;
}

function cosConfig() {
    return {
        bucket: requiredEnv("COS_BUCKET"),
        region: requiredEnv("COS_REGION"),
        secretId: requiredEnv("COS_SECRET_ID"),
        secretKey: requiredEnv("COS_SECRET_KEY"),
    };
}

/**
 * 生成腾讯云 COS 源站的预签名地址。
 * 只签名 host，Content-Type / Cache-Control 作为未签名头发送。
 */
function presignedUrl(method, key, expires = 3600) {
    const {bucket, region, secretId, secretKey} = cosConfig();
    const host = `${bucket}.cos.${region}.myqcloud.com`;
    const objectKey = key.replace(/^\/+/, "");
    const pathname = `/${encodeKey(objectKey)}`;
    // COS 验签使用解码后的原始路径，请求 URL 才发送 URL 编码后的路径。
    const signPathname = `/${objectKey}`;
    const start = Math.floor(Date.now() / 1000) - 60;
    const end = start + expires;
    const keyTime = `${start};${end}`;
    const signKey = hmacSha1(secretKey, keyTime);
    const headerList = "host";
    const headerString = `host=${encodeRfc3986(host)}`;
    const urlParamList = "";
    const httpString = `${method.toLowerCase()}\n${signPathname}\n${urlParamList}\n${headerString}\n`;
    const stringToSign = `sha1\n${keyTime}\n${sha1(httpString)}\n`;
    const signature = hmacSha1(signKey, stringToSign);
    const query = [
        "q-sign-algorithm=sha1",
        `q-ak=${encodeRfc3986(secretId)}`,
        `q-sign-time=${keyTime}`,
        `q-key-time=${keyTime}`,
        `q-header-list=${headerList}`,
        `q-url-param-list=${urlParamList}`,
        `q-signature=${signature}`,
    ].join("&");

    return `https://${host}${pathname}?${query}`;
}

export async function putObject({key, body, contentType, cacheControl}) {
    const headers = {"Content-Type": contentType};
    if (cacheControl) headers["Cache-Control"] = cacheControl;
    await requestObject("PUT", key, {headers, body});
}

export async function getObjectJson(key) {
    const response = await requestObject("GET", key, {headers: {"Cache-Control": "no-cache"}});
    return response.json();
}

async function requestObject(method, key, options) {
    const url = presignedUrl(method, key);
    let response;
    try {
        response = await fetch(url, {...options, method, redirect: "error", signal: AbortSignal.timeout(120_000)});
    } catch {
        throw new Error(`${method} ${key} 请求失败或超时`);
    }
    if (!response.ok) {
        throw new Error(`${method} ${key} 失败 (${response.status} ${response.statusText})`);
    }
    return response;
}
