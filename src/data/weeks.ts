import type { DailyStep, WeekPlan } from '../types';

export const WEEKS: WeekPlan[] = [
  {
    week: 1,
    titleZh: '产品认知与系统组成',
    focusZh: '建立农机自动驾驶全局认知，掌握核心硬件英文名称，背熟开场自我介绍与基本信息确认话术。',
    vocabGroups: ['A'],
    phraseIds: [1, 2, 3],
    deliverableZh: '用英语画出并讲解“自动驾驶系统组成图”（2 分钟）',
  },
  {
    week: 2,
    titleZh: '安装、接线与车辆参数',
    focusZh: '熟悉支架安装、线束接线与车辆几何参数，能用英语索要截图日志并引导远程共享屏幕。',
    vocabGroups: ['C'],
    phraseIds: [4, 5, 6, 7],
    deliverableZh: '用英语录一段“安装步骤讲解”（3 分钟）',
  },
  {
    week: 3,
    titleZh: 'GNSS、RTK、NTRIP 与基站电台',
    focusZh: '吃透卫星定位与 RTK 差分原理，熟练排查网络 NTRIP 账号挂载点及基站电台信道问题。',
    vocabGroups: ['B'],
    phraseIds: [8, 9, 10, 11],
    deliverableZh: '用英语讲清楚“固定解、浮点解、单点解的区别”（2 分钟）',
  },
  {
    week: 4,
    titleZh: '标定、导航线、地头与农具',
    focusZh: '掌握电机/轮角/地形补偿标定、各类导航线、地头转弯与农具偏移参数，完成半程阶段测试。',
    vocabGroups: ['C', 'D'],
    phraseIds: [12, 13],
    deliverableZh: '阶段测试：打一通 5 分钟模拟排障电话并录音复盘',
    milestoneTest: {
      titleZh: 'W4 半程阶段测试',
      methodZh: '使用“客户来电模拟”打一通 5 分钟模拟排障电话并全程录音',
      criteriaZh: '能完整走通“问信息 → 定位问题 → 给出操作步骤”闭环，中途卡壳不超过 5 次',
    },
  },
  {
    week: 5,
    titleZh: '故障排查全流程实战',
    focusZh: '熟练使用英语排查 6 大常见故障，掌握固件升级、工单升级研发及保修换件全流程表达。',
    vocabGroups: ['E'],
    phraseIds: [14, 15, 16, 17],
    deliverableZh: '打一通 10 分钟模拟排障电话（客户随机报故障）',
  },
  {
    week: 6,
    titleZh: '经销商培训与现场演示',
    focusZh: '系统串联已学词汇与排障知识，练习面向海外经销商的 10 分钟英文培训与农场现场安全沟通。',
    vocabGroups: ['A', 'B', 'C', 'D', 'E'],
    phraseIds: [18, 19],
    deliverableZh: '录制一段 10 分钟英文产品培训讲解并接受 AI 问答评估',
  },
  {
    week: 7,
    titleZh: '技术邮件与出差生存英语',
    focusZh: '掌握商务沟通高频词、3 类核心技术邮件写作模板，以及海外出差 7 大实用生存英语场景。',
    vocabGroups: ['F'],
    phraseIds: [20],
    deliverableZh: '写出 3 封规范英文技术邮件，并完整演练“入境、酒店、到达现场”对话',
  },
  {
    week: 8,
    titleZh: '综合模拟与查漏补缺',
    focusZh: '全面复盘 6 组词汇、20 个高频场景与卡壳本盲区，完成入职前结业实战验收（春节期间可弹性顺延）。',
    vocabGroups: ['A', 'B', 'C', 'D', 'E', 'F'],
    phraseIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    deliverableZh: '结业测试：15 分钟模拟排障电话 + 10 分钟英文培训录屏 + 20 场景 10 秒内开口验收',
    milestoneTest: {
      titleZh: 'W8 结业综合验收',
      methodZh: '① 15 分钟完整模拟排障电话；② 10 分钟英文培训录音并答 AI 提问；③ 20 个场景逐一开口测试',
      criteriaZh: '电话能独立排除至少 1 个完整故障；培训结构清晰且答出 2 个以上提问；20 场景均在 10 秒内脱口而出',
    },
  },
];

export const WEEKDAY_STEPS: DailyStep[] = [
  {
    id: 'wd-vocab',
    titleZh: '记单词：新词 15 个 + 复习旧词',
    detailZh: '19:30–19:50 · 使用 SM-2 间隔重复刷闪卡，听多口音发音并大声跟读例句',
    minutes: 20,
    targetTab: 'flashcards',
  },
  {
    id: 'wd-product',
    titleZh: '产品知识 + 听力输入',
    detailZh: '19:50–20:20 · 研读系统架构图、核心知识点与交互排障树，或观看 FJDynamics AT2 英文手册/视频',
    minutes: 30,
    targetTab: 'troubleshoot',
  },
  {
    id: 'wd-speaking',
    titleZh: '口语实战：AI 角色扮演 / 影子跟读',
    detailZh: '20:20–20:50 · 在 AI 陪练室模拟接听海外经销商报障来电，或跟读高频场景话术',
    minutes: 30,
    targetTab: 'ailab',
  },
  {
    id: 'wd-stuck',
    titleZh: '卡壳本复盘整理',
    detailZh: '20:50–21:00 · 把当天想说却说不出来的中文句子录入卡壳本，核对简洁地道的技术英语说法',
    minutes: 10,
    targetTab: 'ailab',
  },
];

export const WEEKEND_STEPS: DailyStep[] = [
  {
    id: 'we-review',
    titleZh: '本周词汇、话术与卡壳本总复习',
    detailZh: '第 1 小时 · 清空本周到期词汇闪卡，用背诵遮罩过一遍话术，把卡壳本句子全部重新说一遍',
    minutes: 60,
    targetTab: 'flashcards',
  },
  {
    id: 'we-deep',
    titleZh: '深度产品原理与英文手册研读',
    detailZh: '第 2 小时 · 深入吃透本周技术主题，完整走通排障树，尝试边画系统原理图边用英语讲解',
    minutes: 60,
    targetTab: 'troubleshoot',
  },
  {
    id: 'we-mock',
    titleZh: '完整录音实战与回放复盘',
    detailZh: '第 3 小时 · 录制一通完整模拟电话或 10 分钟英文培训，回放音频定位逻辑、词汇和发音问题',
    minutes: 60,
    targetTab: 'ailab',
  },
];

export const STUDY_PRINCIPLES: { titleZh: string; descZh: string }[] = [
  {
    titleZh: '口语比语法重要',
    descZh: '电话里说出 "Please check fuse" 同样能帮客户定位问题。先敢于开口把技术动作讲明白，再逐步打磨语法。',
  },
  {
    titleZh: '“没听懂”一点也不丢人',
    descZh: '场景 5 的确认与请求重复话术要练到最熟。把信息核实准确，比装懂之后误判故障强 100 倍。',
  },
  {
    titleZh: '产品和英语同步学',
    descZh: '直接读英文产品手册、看英文排障逻辑，学懂农机原理的同时就记住了地道术语，不要拆开白学两遍。',
  },
  {
    titleZh: '每天都必须开口说',
    descZh: '哪怕加班很累也要开口说 10 分钟。只用眼睛看和默背，8 周后真正接到海外电话依然不敢张嘴。',
  },
  {
    titleZh: '入职后持续维护卡壳本',
    descZh: '入职后每次真实工单里说不顺的句子都记进卡壳本，周末用提示词 3 整理成口语版和邮件版，越用越顺手。',
  },
];
