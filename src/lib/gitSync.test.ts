import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  decodeUtf8Base64,
  encodeUtf8Base64,
  hasGitSyncConfig,
  mergeRemoteState,
  pullProgressFromGit,
  pushProgressToGit,
  sanitizeStateForGit,
} from './gitSync';
import { splitSpeechChunks } from './speech';
import { createDefaultState, parseAndValidateImport } from './storage';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GitHub 进度云同步核心工具与安全脱敏', () => {
  it('UTF-8 Base64 编解码往返支持中文、标点、Emoji 与 GitHub 多行换行', () => {
    const sample = JSON.stringify(
      {
        note: '农机自动驾驶 RTK 固定解排查 🚜✅',
        stuck: ['请先检查天线线缆是否松动', 'Can you confirm if the RTK status shows Fix?'],
      },
      null,
      2,
    );

    const encoded = encodeUtf8Base64(sample);
    expect(decodeUtf8Base64(encoded)).toBe(sample);

    // 模拟 GitHub Contents API 每 60 字符插入换行符的 Base64 响应
    const multiline = encoded.match(/.{1,60}/g)?.join('\n') ?? encoded;
    expect(decodeUtf8Base64(multiline)).toBe(sample);
  });

  it('hasGitSyncConfig 严格校验全部必填项非空', () => {
    const base = createDefaultState().gitSync;
    expect(hasGitSyncConfig(base)).toBe(false); // token 为空

    expect(
      hasGitSyncConfig({
        ...base,
        token: 'github_pat_example_123',
      }),
    ).toBe(true);

    expect(
      hasGitSyncConfig({
        ...base,
        owner: '   ',
        token: 'github_pat_example_123',
      }),
    ).toBe(false);
  });

  it('sanitizeStateForGit 严格剥离 ai.apiKey 与 gitSync（绝不泄露任何密钥）', () => {
    const state = createDefaultState();
    state.schedule.currentDay = 12;
    state.ai.apiKey = 'sk-super-secret-deepseek-key';
    state.gitSync.token = 'github_pat_top_secret_token_999';
    state.stuckItems.push({
      id: 's-1',
      zh: '请重启显示终端',
      spokenEn: 'Please reboot the display terminal.',
      emailEn: 'Could you please restart the terminal?',
      week: 2,
      createdAt: '2026-12-20T10:00:00.000Z',
      mastered: false,
    });

    const sanitized = sanitizeStateForGit(state);
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain('sk-super-secret-deepseek-key');
    expect(serialized).not.toContain('github_pat_top_secret_token_999');
    expect('gitSync' in sanitized).toBe(false);
    expect((sanitized.ai as { apiKey: string; provider: string }).apiKey).toBe('');
    expect((sanitized.ai as { provider: string }).provider).toBe('deepseek');
    expect((sanitized.schedule as { currentDay: number }).currentDay).toBe(12);
    expect((sanitized.stuckItems as unknown[]).length).toBe(1);
  });

  it('mergeRemoteState 应用远端学习进度并严格保留本机 ai.apiKey 与 gitSync 配置', () => {
    const local = createDefaultState();
    local.ai = {
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-local-private-key',
      model: 'gpt-4o-mini',
    };
    local.gitSync = {
      owner: 'q37203',
      repo: 'fae-sprint-progress',
      branch: 'main',
      path: 'progress.json',
      token: 'github_pat_local_secret',
      autoSync: true,
      lastSyncedAt: '2026-12-19T08:00:00.000Z',
    };

    const remote = createDefaultState();
    remote.schedule.currentDay = 25;
    remote.callPracticeCount = 7;
    remote.ai = {
      provider: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: '',
      model: 'deepseek-chat',
    };
    remote.gitSync.token = '';
    remote.dayCheckIns['day-25'] = {
      day: 25,
      mode: 'weekday',
      completedStepIds: ['s1'],
      minutesLogged: 30,
      checkedIn: true,
    };

    const merged = mergeRemoteState(local, remote);
    expect(merged.schedule.currentDay).toBe(25);
    expect(merged.callPracticeCount).toBe(7);
    expect(merged.dayCheckIns['day-25']?.checkedIn).toBe(true);
    // 本机敏感凭据与同步配置毫发无损
    expect(merged.ai.apiKey).toBe('sk-local-private-key');
    expect(merged.ai.provider).toBe('openai');
    expect(merged.gitSync.token).toBe('github_pat_local_secret');
    expect(merged.gitSync.repo).toBe('fae-sprint-progress');
  });

  it('storage 向下兼容旧版 v1 按日期打卡数据平滑迁移为 day-1..day-N', () => {
    const legacyV1Json = JSON.stringify({
      version: 1,
      theme: 'dark',
      schedule: {
        startDate: '2026-12-14',
        onboardingDate: '2027-02-08',
        skipSpringFestival: true,
      },
      speech: {
        accent: 'en-GB',
        rate: 1.0,
      },
      dayCheckIns: {
        '2026-12-16': {
          date: '2026-12-16',
          mode: 'weekday',
          completedStepIds: ['s1'],
          minutesLogged: 20,
        },
        '2026-12-14': {
          date: '2026-12-14',
          mode: 'weekday',
          completedStepIds: ['s1', 's2'],
          minutesLogged: 50,
        },
      },
    });

    const migrated = parseAndValidateImport(legacyV1Json);
    expect(migrated.version).toBe(2);
    expect(migrated.speech.engine).toBe('auto');
    expect(migrated.speech.accent).toBe('en-GB');
    expect(migrated.gitSync.repo).toBe('fae-sprint-progress');
    expect(migrated.schedule.totalDays).toBe(56);
    expect(migrated.schedule.currentDay).toBe(2);
    // 按旧日期升序映射到 day-1 和 day-2
    expect(migrated.dayCheckIns['day-1']?.minutesLogged).toBe(50);
    expect(migrated.dayCheckIns['day-1']?.checkedIn).toBe(true);
    expect(migrated.dayCheckIns['day-2']?.minutesLogged).toBe(20);
    expect(migrated.dayCheckIns['day-2']?.checkedIn).toBe(true);
  });

  it('pullProgressFromGit 正确识别 404 与空对象 `{}` 并返回 empty: true', async () => {
    const cfg = { ...createDefaultState().gitSync, token: 'github_pat_test' };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 })),
    );
    const res404 = await pullProgressFromGit(cfg);
    expect(res404.ok).toBe(true);
    expect(res404.empty).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({ sha: 'sha-empty-1', content: encodeUtf8Base64('{}') }),
          { status: 200 },
        ),
      ),
    );
    const resEmpty = await pullProgressFromGit(cfg);
    expect(resEmpty.ok).toBe(true);
    expect(resEmpty.empty).toBe(true);
    expect(resEmpty.sha).toBe('sha-empty-1');
  });

  it('pushProgressToGit 遇 409 SHA 冲突自动重取 SHA 重试一次，且绝不上传密钥', async () => {
    const state = createDefaultState();
    state.schedule.currentDay = 9;
    state.dayCheckIns['day-1'] = {
      day: 1,
      mode: 'weekday',
      completedStepIds: ['s1'],
      minutesLogged: 20,
      checkedIn: true,
    };
    state.dayCheckIns['day-2'] = {
      day: 2,
      mode: 'weekday',
      completedStepIds: [],
      minutesLogged: 0,
      checkedIn: true,
    };
    state.ai.apiKey = 'sk-must-never-upload';
    state.gitSync.token = 'github_pat_must_never_upload';

    const fetchMock = vi
      .fn()
      // 第 1 次 GET sha
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: 'old-sha' }), { status: 200 }))
      // 第 1 次 PUT 遇 409 冲突
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'conflict' }), { status: 409 }))
      // 第 2 次自动重取最新 SHA
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: 'fresh-sha' }), { status: 200 }))
      // 第 2 次 PUT 成功
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ commit: { sha: 'commit-sha-999' }, content: { sha: 'new-file-sha' } }),
          { status: 200 },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const res = await pushProgressToGit(state.gitSync, state);
    expect(res.ok).toBe(true);
    expect(res.sha).toBe('commit-sha-999');
    expect(fetchMock).toHaveBeenCalledTimes(4);

    // 校验最终 PUT 请求体：SHA 已刷新、commit 信息符合规范、且内容完全脱敏
    const lastPutInit = fetchMock.mock.calls[3][1] as RequestInit;
    const putBody = JSON.parse(String(lastPutInit.body)) as {
      sha: string;
      message: string;
      content: string;
    };
    expect(putBody.sha).toBe('fresh-sha');
    expect(putBody.message).toBe('chore(progress): sync Day 9 (2 checked-in)');
    const decodedPayload = decodeUtf8Base64(putBody.content);
    expect(decodedPayload).not.toContain('sk-must-never-upload');
    expect(decodedPayload).not.toContain('github_pat_must_never_upload');
    expect(decodedPayload).not.toContain('"gitSync"');
  });

  it('splitSpeechChunks 将超长英文例句按标点或空格拆分为不超过 180 字符的片段', () => {
    const longText =
      'First, check whether the GNSS antenna has a clear view of the open sky without trees or metal roofs. Second, verify the NTRIP mountpoint credentials and confirm the RTK correction age is under two seconds. Finally, perform a straight-line test run in the field.';
    const chunks = splitSpeechChunks(longText, 180);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(180);
    }
    expect(chunks.join(' ')).toBe(longText);
  });
});
