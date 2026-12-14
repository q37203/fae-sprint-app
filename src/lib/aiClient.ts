import type { AiConfig } from '../types';

export interface AiPreset {
  label: string;
  baseUrl: string;
  defaultModel: string;
}

export const AI_PRESETS: Record<AiConfig['provider'], AiPreset> = {
  deepseek: {
    label: 'DeepSeek（深度求索）',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  siliconflow: {
    label: '硅基流动（SiliconFlow）',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-7B-Instruct',
  },
  qwen: {
    label: '通义千问（阿里云百炼）',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
  },
  moonshot: {
    label: 'Moonshot（Kimi）',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
  },
  custom: {
    label: '自定义 OpenAI 兼容接口',
    baseUrl: '',
    defaultModel: '',
  },
};

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * 判断用户是否已配置可用的 API Key。
 */
export function hasAiKey(ai: AiConfig): boolean {
  return Boolean(ai && typeof ai.apiKey === 'string' && ai.apiKey.trim().length > 0);
}

function buildCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/chat/completions')) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

function extractApiErrorDetail(bodyText: string): string {
  if (!bodyText) return '';
  try {
    const json = JSON.parse(bodyText) as {
      error?: { message?: string };
      message?: string;
    };
    const msg = json.error?.message ?? json.message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg.trim().slice(0, 200);
    }
  } catch {
    // 非 JSON 响应体
  }
  return bodyText.trim().slice(0, 160);
}

function formatHttpError(status: number, detail: string): string {
  const suffix = detail ? `（${detail}）` : '';
  if (status === 401) {
    return `API Key 无效或未授权（HTTP 401），请检查设置中的密钥是否正确${suffix}`;
  }
  if (status === 402) {
    return `账户余额不足（HTTP 402），请检查对应 AI 服务商额度${suffix}`;
  }
  if (status === 403) {
    return `无权访问该模型或接口（HTTP 403），请检查账号权限${suffix}`;
  }
  if (status === 404) {
    return `接口地址或模型名称不存在（HTTP 404），请核对 Base URL 与模型名${suffix}`;
  }
  if (status === 429) {
    return `请求过于频繁或触发限流（HTTP 429），请稍后重试${suffix}`;
  }
  if (status >= 500) {
    return `AI 服务端暂时不可用（HTTP ${status}），请稍后重试${suffix}`;
  }
  return `AI 接口请求失败（HTTP ${status}）${suffix}`;
}

/**
 * 调用 OpenAI 兼容的 /chat/completions 接口。
 */
export async function chatCompletion(
  ai: AiConfig,
  messages: ChatMessage[],
  opts?: { temperature?: number },
): Promise<string> {
  const apiKey = ai.apiKey.trim();
  const baseUrl = ai.baseUrl.trim();
  const model = ai.model.trim();

  if (!apiKey) {
    throw new Error('尚未填写 API Key，请先在右上角设置中配置，或切换为免 Key 复制 Prompt 模式。');
  }
  if (!baseUrl) {
    throw new Error('尚未填写接口地址（Base URL），请在设置中补全或选择内置预设。');
  }
  if (!model) {
    throw new Error('尚未填写模型名称（Model），请在设置中填写后再试。');
  }

  const url = buildCompletionsUrl(baseUrl);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts?.temperature ?? 0.7,
      }),
    });
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(
        '无法连接到 AI 接口：可能是网络断开、Base URL 填写有误，或该服务商未开启浏览器跨域（CORS）支持。',
      );
    }
    throw new Error(
      `网络请求异常：${err instanceof Error ? err.message : '请检查网络连接后重试。'}`,
    );
  }

  if (!response.ok) {
    let bodyText = '';
    try {
      bodyText = await response.text();
    } catch {
      bodyText = '';
    }
    const detail = extractApiErrorDetail(bodyText);
    throw new Error(formatHttpError(response.status, detail));
  }

  let data: {
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }>;
      };
    }>;
  };
  try {
    data = (await response.json()) as typeof data;
  } catch {
    throw new Error('AI 接口返回的内容不是合法 JSON，请检查 Base URL 是否指向兼容接口。');
  }

  const rawContent = data?.choices?.[0]?.message?.content;
  if (typeof rawContent === 'string' && rawContent.trim()) {
    return rawContent.trim();
  }
  if (Array.isArray(rawContent)) {
    const joined = rawContent
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('')
      .trim();
    if (joined) {
      return joined;
    }
  }

  throw new Error('AI 接口返回了空响应，请检查模型配置或稍后重试。');
}

/**
 * 测试当前 AI 接口配置是否可正常连通并返回响应。
 */
export async function testAiConnection(
  ai: AiConfig,
): Promise<{ ok: boolean; message: string }> {
  try {
    const reply = await chatCompletion(
      ai,
      [{ role: 'user', content: 'Please reply with OK only.' }],
      { temperature: 0 },
    );
    const preview = reply.length > 40 ? `${reply.slice(0, 40)}...` : reply;
    return {
      ok: true,
      message: `连接成功！模型「${ai.model.trim()}」响应正常（返回：${preview}）。`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : '连接测试失败，请检查接口配置。',
    };
  }
}
