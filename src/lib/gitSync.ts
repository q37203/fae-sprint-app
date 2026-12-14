import type { AppState, GitSyncConfig } from '../types';
import { computePlanSummary } from './schedule';
import { parseAndValidateImport } from './storage';

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * 校验 GitHub 云同步所需的关键配置项是否全部填写完整。
 */
export function hasGitSyncConfig(cfg: GitSyncConfig): boolean {
  return Boolean(
    cfg &&
      typeof cfg.owner === 'string' &&
      cfg.owner.trim().length > 0 &&
      typeof cfg.repo === 'string' &&
      cfg.repo.trim().length > 0 &&
      typeof cfg.branch === 'string' &&
      cfg.branch.trim().length > 0 &&
      typeof cfg.path === 'string' &&
      cfg.path.trim().length > 0 &&
      typeof cfg.token === 'string' &&
      cfg.token.trim().length > 0,
  );
}

/**
 * 安全红线：上传到 GitHub 前彻底剥离所有敏感密钥。
 * - 清空 ai.apiKey 为 ''
 * - 完全移除 gitSync 字段（绝不上传 GitHub Token 或本机同步配置）
 */
export function sanitizeStateForGit(state: AppState): Record<string, unknown> {
  const { gitSync: _omitGitSync, ai, ...rest } = state;
  return {
    ...rest,
    ai: {
      provider: ai.provider,
      baseUrl: ai.baseUrl,
      model: ai.model,
      apiKey: '',
    },
  };
}

/**
 * 使用远端学习进度更新本地状态，同时严格保留本机的 AI API Key 与 GitSync 配置（含 Token）。
 */
export function mergeRemoteState(local: AppState, remote: AppState): AppState {
  const keepLocalAi = Boolean(local.ai.apiKey && local.ai.apiKey.trim().length > 0);
  return {
    ...remote,
    ai: keepLocalAi
      ? { ...local.ai }
      : {
          ...remote.ai,
          apiKey: local.ai.apiKey,
        },
    gitSync: {
      ...local.gitSync,
    },
  };
}

/**
 * UTF-8 安全的 Base64 编码，避免中文或 emoji 在直接调用 btoa 时报错或乱码。
 */
export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * UTF-8 安全的 Base64 解码（自动兼容 GitHub API 返回的多行换行 Base64）。
 */
export function decodeUtf8Base64(b64: string): string {
  const cleaned = b64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function encodeRepoPath(filePath: string): string {
  return filePath
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildGithubHeaders(token: string, withJsonBody = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (withJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function extractGitErrorMessage(response: Response): Promise<string> {
  let detail = '';
  try {
    const json = (await response.json()) as { message?: string };
    if (typeof json.message === 'string' && json.message.trim()) {
      detail = json.message.trim();
    }
  } catch {
    // 非 JSON 响应体
  }

  const suffix = detail ? `（${detail}）` : '';
  if (response.status === 401) {
    return `GitHub Token 无效或已过期（HTTP 401），请重新检查或生成 Token${suffix}`;
  }
  if (response.status === 403) {
    return `权限不足或触发速率限制（HTTP 403），请确认 Token 已开启 Contents: Read and write${suffix}`;
  }
  if (response.status === 404) {
    return `仓库、分支或文件路径不存在（HTTP 404），请核对仓库名称与 Token 授权范围${suffix}`;
  }
  if (response.status === 409) {
    return `云端文件版本冲突（HTTP 409），请先拉取最新进度后再试${suffix}`;
  }
  if (response.status === 422) {
    return `提交参数校验失败（HTTP 422），请检查分支名称与文件路径${suffix}`;
  }
  return `GitHub API 请求失败（HTTP ${response.status}）${suffix}`;
}

function formatNetworkError(err: unknown): string {
  if (err instanceof TypeError) {
    return '无法连接到 GitHub API，请检查网络连接或代理环境后重试。';
  }
  return err instanceof Error ? err.message : 'GitHub 同步发生未知错误，请稍后重试。';
}

/**
 * 校验 GitHub 仓库可访问性及当前 Token 是否具备 push 写入权限。
 */
export async function testGitSyncConnection(
  cfg: GitSyncConfig,
): Promise<{ ok: boolean; message: string }> {
  if (!cfg.owner.trim() || !cfg.repo.trim() || !cfg.token.trim()) {
    return {
      ok: false,
      message: '请先填写仓库所有者、仓库名和 GitHub Token。',
    };
  }

  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}`;
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: buildGithubHeaders(cfg.token),
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        ok: false,
        message: await extractGitErrorMessage(response),
      };
    }

    const repo = (await response.json()) as {
      full_name?: string;
      private?: boolean;
      permissions?: { push?: boolean };
    };

    if (repo.permissions && repo.permissions.push === false) {
      return {
        ok: false,
        message:
          '可读取该仓库，但当前 Token 缺少写入权限（push=false），请为 Contents 开启 Read and write。',
      };
    }

    const repoLabel = repo.full_name ?? `${cfg.owner.trim()}/${cfg.repo.trim()}`;
    const visibility = repo.private ? '私有仓库' : '公开仓库';
    return {
      ok: true,
      message: `连接成功！已授权读写 ${repoLabel}（${visibility}）。`,
    };
  } catch (err) {
    return {
      ok: false,
      message: formatNetworkError(err),
    };
  }
}

/**
 * 从 GitHub 仓库拉取云端进度文件。若文件不存在（404）或内容为空对象 `{}`，返回 empty: true。
 */
export async function pullProgressFromGit(
  cfg: GitSyncConfig,
): Promise<{
  ok: boolean;
  state?: AppState;
  sha?: string;
  empty?: boolean;
  message: string;
}> {
  if (!hasGitSyncConfig(cfg)) {
    return {
      ok: false,
      message: '请先完整填写 GitHub 仓库配置与 Token。',
    };
  }

  const encodedPath = encodeRepoPath(cfg.path);
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/contents/${encodedPath}?ref=${encodeURIComponent(cfg.branch.trim())}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: buildGithubHeaders(cfg.token),
      cache: 'no-store',
    });

    if (response.status === 404) {
      return {
        ok: true,
        empty: true,
        message: '云端尚无进度文件，保存时将自动创建。',
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        message: await extractGitErrorMessage(response),
      };
    }

    const fileData = (await response.json()) as {
      sha?: string;
      content?: string;
      encoding?: string;
    };

    const rawDecoded =
      typeof fileData.content === 'string' && fileData.content.trim().length > 0
        ? decodeUtf8Base64(fileData.content)
        : '';

    const trimmed = rawDecoded.trim();
    if (!trimmed) {
      return {
        ok: true,
        sha: fileData.sha,
        empty: true,
        message: '云端进度文件为空，等待首次同步上传。',
      };
    }

    // 判断是否为初始化的空 JSON 对象 `{}`
    try {
      const quickParsed: unknown = JSON.parse(trimmed);
      if (
        typeof quickParsed === 'object' &&
        quickParsed !== null &&
        !Array.isArray(quickParsed) &&
        Object.keys(quickParsed).length === 0
      ) {
        return {
          ok: true,
          sha: fileData.sha,
          empty: true,
          message: '云端进度文件尚为初始空文件，等待首次上传本地进度。',
        };
      }
    } catch {
      // 交给 parseAndValidateImport 产出清晰中文报错
    }

    const remoteState = parseAndValidateImport(trimmed);
    return {
      ok: true,
      state: remoteState,
      sha: fileData.sha,
      empty: false,
      message: '已从 GitHub 成功拉取云端进度。',
    };
  } catch (err) {
    return {
      ok: false,
      message: formatNetworkError(err),
    };
  }
}

async function fetchLatestFileSha(cfg: GitSyncConfig): Promise<string | undefined> {
  const encodedPath = encodeRepoPath(cfg.path);
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/contents/${encodedPath}?ref=${encodeURIComponent(cfg.branch.trim())}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: buildGithubHeaders(cfg.token),
    cache: 'no-store',
  });

  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(await extractGitErrorMessage(response));
  }

  const data = (await response.json()) as { sha?: string };
  return data.sha;
}

/**
 * 将脱敏后的学习进度推送至 GitHub 仓库（自动取最新 SHA，遇 409 冲突自动重取 SHA 重试一次）。
 */
export async function pushProgressToGit(
  cfg: GitSyncConfig,
  state: AppState,
): Promise<{
  ok: boolean;
  sha?: string;
  syncedAt?: string;
  message: string;
}> {
  if (!hasGitSyncConfig(cfg)) {
    return {
      ok: false,
      message: '请先完整填写 GitHub 仓库配置与 Token。',
    };
  }

  const summary = computePlanSummary(state.schedule, state.dayCheckIns);
  const commitMessage = `chore(progress): sync Day ${summary.currentDay} (${summary.checkedInDaysCount} checked-in)`;
  const sanitized = sanitizeStateForGit(state);
  const jsonPayload = `${JSON.stringify(sanitized, null, 2)}\n`;
  const contentB64 = encodeUtf8Base64(jsonPayload);

  const encodedPath = encodeRepoPath(cfg.path);
  const putUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/contents/${encodedPath}`;

  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const sha = await fetchLatestFileSha(cfg);

      const body: Record<string, string> = {
        message: commitMessage,
        content: contentB64,
        branch: cfg.branch.trim(),
      };
      if (sha) {
        body.sha = sha;
      }

      const response = await fetch(putUrl, {
        method: 'PUT',
        headers: buildGithubHeaders(cfg.token, true),
        body: JSON.stringify(body),
      });

      if (response.status === 409 && attempt === 0) {
        // 遇到 SHA 并发冲突时自动重取最新 SHA 重试一次
        continue;
      }

      if (!response.ok) {
        return {
          ok: false,
          message: await extractGitErrorMessage(response),
        };
      }

      const result = (await response.json()) as {
        commit?: { sha?: string };
        content?: { sha?: string };
      };
      const syncedAt = new Date().toISOString();
      const resultSha = result.commit?.sha ?? result.content?.sha;
      return {
        ok: true,
        sha: resultSha,
        syncedAt,
        message: `已同步到 GitHub（第 ${summary.currentDay} 天 · 已打卡 ${summary.checkedInDaysCount} 天）。`,
      };
    }

    return {
      ok: false,
      message: '云端进度文件存在并发写入冲突（HTTP 409），请稍后重试。',
    };
  } catch (err) {
    return {
      ok: false,
      message: formatNetworkError(err),
    };
  }
}
