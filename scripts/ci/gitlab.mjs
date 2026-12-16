export function hasGitLabApi() {
    const {GITLAB_API_URL: apiUrl, GITLAB_PROJECT_ID: projectId, GITLAB_API_TOKEN: token} = process.env;
    return Boolean(apiUrl && projectId && token);
}

export async function gitLabRequest(method, resource, {body, allowNotFound = false} = {}) {
    const {GITLAB_API_URL: apiUrl, GITLAB_PROJECT_ID: projectId, GITLAB_API_TOKEN: token} = process.env;

    if (!apiUrl || !projectId) {
        throw new Error("缺少 GITLAB_API_URL 或 GITLAB_PROJECT_ID");
    }
    if (!token) {
        throw new Error("缺少 GitLab API 凭证：GITLAB_API_TOKEN");
    }

    const url = `${apiUrl.replace(/\/+$/, "")}/projects/${encodeURIComponent(projectId)}${resource}`;
    const response = await fetch(url, {
        method,
        headers: {"PRIVATE-TOKEN": token, ...(body ? {"Content-Type": "application/json"} : {})},
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20_000),
    });

    if (allowNotFound && response.status === 404) return null;
    if (!response.ok) {
        const text = await response.text();
        throw new Error(`GitLab ${method} ${resource} 失败 (${response.status}): ${text.slice(0, 500)}`);
    }
    if (response.status === 204) return null;
    return response.json();
}
