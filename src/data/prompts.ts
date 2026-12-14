import type { AccentType } from '../types';

export const DEALER_COUNTRIES: {
  id: string;
  labelZh: string;
  labelEn: string;
  accent: AccentType;
}[] = [
  { id: 'germany', labelZh: '德国经销商', labelEn: 'Germany', accent: 'en-GB' },
  { id: 'australia', labelZh: '澳洲经销商', labelEn: 'Australia', accent: 'en-AU' },
  { id: 'poland', labelZh: '波兰经销商', labelEn: 'Poland', accent: 'en-GB' },
  { id: 'brazil', labelZh: '巴西经销商', labelEn: 'Brazil', accent: 'en-US' },
  { id: 'usa', labelZh: '美国经销商', labelEn: 'the United States', accent: 'en-US' },
  { id: 'uk', labelZh: '英国经销商', labelEn: 'the United Kingdom', accent: 'en-GB' },
];

export const CALL_PROBLEMS: { id: string; labelZh: string; labelEn: string }[] = [
  { id: 'random', labelZh: '随机故障（AI 自选）', labelEn: '' },
  { id: 'no-rtk-fix', labelZh: '一直无 RTK 固定解', labelEn: 'no RTK fix' },
  { id: 'zigzag', labelZh: '拖拉机画龙 / 左右摆', labelEn: 'steering oscillation (zigzagging)' },
  { id: 'offset-drift', labelZh: '作业整体偏一边', labelEn: 'constant offset to one side' },
  { id: 'motor-no-engage', labelZh: '电机不工作 / 无法启用', labelEn: "motor won't engage" },
  { id: 'display-freeze', labelZh: '显示屏不开机或死机', labelEn: 'display freezes or will not boot' },
  { id: 'firmware-issue', labelZh: '固件升级后出现异常', labelEn: 'a problem after a firmware update' },
];

export const TRAINING_TOPICS: { id: string; labelZh: string; labelEn: string }[] = [
  {
    id: 'components',
    labelZh: '系统组成与工作原理',
    labelEn: 'system components and how the autosteering system works',
  },
  {
    id: 'installation',
    labelZh: '安装、接线与车辆参数',
    labelEn: 'mechanical installation, wiring, and vehicle profile setup',
  },
  {
    id: 'calibration',
    labelZh: '标定流程与参数微调',
    labelEn: 'calibration steps (motor, WAS, IMU) and steering gain tuning',
  },
  {
    id: 'troubleshooting',
    labelZh: '常见故障排查思路',
    labelEn: 'common field troubleshooting (RTK, oscillation, offset, motor)',
  },
];

export function buildCallPrompt(countryEn: string, problemEn?: string): string {
  const problemRule =
    problemEn && problemEn.trim().length > 0
      ? `- Simulate THIS specific problem: ${problemEn.trim()}.`
      : `- Pick ONE random problem: no RTK fix, steering oscillation, offset to one side, motor won't engage, display freezes, or a problem after a firmware update.`;

  return `You are a technical person at an agricultural machinery dealer in ${countryEn}.
You are calling me, a technical support engineer from FJDynamics, about a problem with the autosteering system on a customer's tractor.

Rules:
${problemRule}
- Speak simple, natural English, like a real non-native dealer. Keep each reply to 1-3 sentences.
- Don't tell me the cause directly. Only answer the questions I ask.
- If my English is unclear, ask me to repeat, like a real customer would.
- When I say "END", stop the role-play. Then give feedback in Chinese:
  1) Did I solve the problem? Was my troubleshooting logic correct?
  2) List my 5 most important English mistakes with corrected versions.
  3) Give me 5 better expressions I could have used.

Start now by greeting me and briefly describing the symptom on the phone.`;
}

export function buildTrainingPrompt(topicEn: string): string {
  return `I'm going to give a 10-minute training to overseas dealers in English about ${topicEn}.
Please act as a dealer technician in the audience. After I finish, ask me 3 realistic questions one by one.
After the Q&A, give feedback in Chinese: clarity, structure, pronunciation or wording problems you noticed, and 5 sentences I should improve.`;
}

export function buildStuckPrompt(items: string[]): string {
  const cleaned = items.map((s) => s.trim()).filter(Boolean);
  const body =
    cleaned.length > 0
      ? cleaned.map((item, idx) => `${idx + 1}. ${item}`).join('\n')
      : '[在此粘贴本周卡壳本里的中文句子]';

  return `Below are Chinese sentences I couldn't express in English this week during FAE practice.
For each one, give me:
1) A simple, natural spoken English version (short words, technical support style)
2) A slightly more formal version for emails
Then make a 10-question quiz from them (Chinese -> English) for me to practice.

${body}`;
}

export function buildEmailPolishPrompt(zhPoints: string, caseId?: string): string {
  const caseLine = caseId && caseId.trim() ? `Case ID: #${caseId.trim()}\n` : '';
  const pointsText = zhPoints.trim() || '[在此粘贴你的中文邮件要点]';

  return `You are a senior overseas Field Application Engineer (FAE) at FJDynamics.
Please turn the following Chinese bullet points into a clear, polite, concise technical support email in English for an overseas agricultural machinery dealer.

Requirements:
- Include a clear Subject line${caseId && caseId.trim() ? ` starting with [Case #${caseId.trim()}]` : ''}.
- Use short sentences, numbered action steps where appropriate, and plain technical English.
- After the email, briefly list 3 useful expressions from the email with Chinese notes so I can learn them.

${caseLine}Chinese points:
${pointsText}`;
}

export const EXTERNAL_AI_LINKS: { name: string; url: string; noteZh: string }[] = [
  {
    name: '豆包',
    url: 'https://www.doubao.com/chat/',
    noteZh: '免费支持实时英语语音电话，延迟低，手机通勤练口语最顺手',
  },
  {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    noteZh: '高级语音模式支持逼真的各国口音与角色扮演对话',
  },
  {
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    noteZh: '排障逻辑严谨、中文纠错细致，且可在设置中填 Key 直连本应用',
  },
  {
    name: 'Gemini',
    url: 'https://gemini.google.com/',
    noteZh: '技术英语地道自然，适合演练培训问答与润色售后邮件',
  },
];
