import type { EmailTemplate, PhraseScenario, TravelScenario } from '../types';

export const PHRASE_SCENARIOS: PhraseScenario[] = [
  // ==================== 第一部分：开场与沟通基础（W1） ====================
  {
    id: 1,
    week: 1,
    category: '开场与沟通基础',
    titleZh: '自我介绍',
    titleEn: 'Self-Introduction',
    tipZh: '接起电话先报名字、岗位和公司，语气沉稳自信，让海外经销商立刻知道你在负责这个工单。',
    lines: [
      {
        id: 'p-1-1',
        en: "Hi, this is [Name], technical support engineer from FJDynamics. I'll help you with this case.",
        zh: '你好，我是丰疆智能的技术支持工程师 [名字]，这个案例由我来协助你处理。',
      },
      {
        id: 'p-1-2',
        en: "I'm based in Shenzhen, China. Nice to meet you.",
        zh: '我常驻中国深圳，很高兴认识你。',
      },
    ],
  },
  {
    id: 2,
    week: 1,
    category: '开场与沟通基础',
    titleZh: '确认基本信息',
    titleEn: 'Confirm Basic Information',
    tipZh: '排查前先拿齐“三件套”：设备序列号（SN）、拖拉机型号、软件版本，避免后面做无用功。',
    lines: [
      {
        id: 'p-2-1',
        en: 'Could you tell me the serial number of the display, please?',
        zh: '请问能告诉我这台显示终端的序列号吗？',
      },
      {
        id: 'p-2-2',
        en: 'Which tractor model is it installed on?',
        zh: '这套设备安装在什么型号的拖拉机上？',
      },
      {
        id: 'p-2-3',
        en: 'What software version is shown on the "About" page?',
        zh: '“关于（About）”页面上显示的软件版本是多少？',
      },
    ],
  },
  {
    id: 3,
    week: 1,
    category: '开场与沟通基础',
    titleZh: '让对方描述问题',
    titleEn: 'Ask About the Problem',
    tipZh: '问清“现象、开始时间、复现频率、故障前做过什么改动”，通常一半问题会在这里直接露馅。',
    lines: [
      {
        id: 'p-3-1',
        en: 'Could you describe what happens exactly?',
        zh: '你能具体描述一下发生了什么现象吗？',
      },
      {
        id: 'p-3-2',
        en: 'When did the problem start? Does it happen every time, or only sometimes?',
        zh: '这个问题是什么时候开始的？是每次都会出现，还是偶尔才出现？',
      },
      {
        id: 'p-3-3',
        en: 'Did you change anything before it happened, like an update or new settings?',
        zh: '出现问题之前有做过什么改动吗？比如固件升级或者改过设置？',
      },
    ],
  },

  // ==================== 第二部分：收集信息与远程支持（W2） ====================
  {
    id: 4,
    week: 2,
    category: '收集信息与远程支持',
    titleZh: '索要截图、日志、视频',
    titleEn: 'Request Screenshots, Logs & Videos',
    tipZh: '口头描述常有偏差，直接要 GNSS 状态截图、日志文件和短视频，排查效率翻倍。',
    lines: [
      {
        id: 'p-4-1',
        en: 'Could you send me a screenshot of this page?',
        zh: '能把当前这个页面的截图发给我吗？',
      },
      {
        id: 'p-4-2',
        en: 'Please export the log file and send it to me by email.',
        zh: '请导出日志文件并通过邮件发给我。',
      },
      {
        id: 'p-4-3',
        en: 'A short video of the problem would be really helpful.',
        zh: '拍一段故障现象的短视频会对排查非常有帮助。',
      },
    ],
  },
  {
    id: 5,
    week: 2,
    category: '收集信息与远程支持',
    titleZh: '没听懂时（高频保命句）',
    titleEn: 'When You Do Not Understand',
    tipZh: '最重要的一组句子！遇到重口音或农田风噪千万别装懂，大方请对方放慢或复述确认。',
    lines: [
      {
        id: 'p-5-1',
        en: 'Sorry, could you say that again a bit more slowly?',
        zh: '不好意思，能请你稍微慢一点再说一遍吗？',
      },
      {
        id: 'p-5-2',
        en: 'Just to confirm, you mean the tractor drifts to the left, right?',
        zh: '我确认一下，你的意思是拖拉机一直往左边偏，对吗？',
      },
      {
        id: 'p-5-3',
        en: 'Could you type it in the chat? The connection is not very clear.',
        zh: '你能把它打在聊天框里吗？这边通话信号不太清楚。',
      },
    ],
  },
  {
    id: 6,
    week: 2,
    category: '收集信息与远程支持',
    titleZh: '开始远程会话',
    titleEn: 'Start a Remote Session',
    tipZh: '引导对方点菜单时，一次只给 1–2 个动作，用 "tap"（点击触屏）比 "click" 更贴合平板终端。',
    lines: [
      {
        id: 'p-6-1',
        en: "I'm going to send you a link for a remote session.",
        zh: '我马上发你一个远程协助会话的链接。',
      },
      {
        id: 'p-6-2',
        en: "Please share your screen, and I'll guide you step by step.",
        zh: '请共享一下你的屏幕，我一步步带你操作。',
      },
      {
        id: 'p-6-3',
        en: 'Now, please tap "Settings", then "Vehicle".',
        zh: '现在请点击“设置（Settings）”，再点“车辆（Vehicle）”。',
      },
    ],
  },
  {
    id: 7,
    week: 2,
    category: '收集信息与远程支持',
    titleZh: '安装指导',
    titleEn: 'Installation Guidance',
    tipZh: '指导安装时重点提醒三件事：天线居中无遮挡、接头插紧锁死、尺寸用卷尺实地测量。',
    lines: [
      {
        id: 'p-7-1',
        en: 'First, mount the antenna on the center of the cab roof.',
        zh: '首先，把天线安装在驾驶室车顶正中央。',
      },
      {
        id: 'p-7-2',
        en: 'Make sure the connector is fully plugged in and locked.',
        zh: '请确保接头完全插到底并锁紧到位。',
      },
      {
        id: 'p-7-3',
        en: 'Please measure the antenna height from the ground and tell me the number.',
        zh: '请测量一下天线距离地面的高度，并把数值告诉我。',
      },
    ],
  },

  // ==================== 第三部分：定位与信号（W3） ====================
  {
    id: 8,
    week: 3,
    category: '定位与信号',
    titleZh: '车辆参数核对',
    titleEn: 'Check Vehicle Parameters',
    tipZh: '很多上线不准或作业偏差其实是车辆参数填错了单位或正负方向，先核对轴距和天线偏移。',
    lines: [
      {
        id: 'p-8-1',
        en: "Let's check the vehicle settings first. What's the wheelbase of this tractor?",
        zh: '我们先核对一下车辆参数。这台拖拉机的轴距是多少？',
      },
      {
        id: 'p-8-2',
        en: "The antenna offset should be zero if it's in the center.",
        zh: '如果天线装在正中央，天线左右偏移量应该设为 0。',
      },
    ],
  },
  {
    id: 9,
    week: 3,
    category: '定位与信号',
    titleZh: '标定指导',
    titleEn: 'Calibration Instructions',
    tipZh: '提醒对方在平坦开阔的地面标定，千万别在坡地或车间屋顶下做 IMU 和航向标定。',
    lines: [
      {
        id: 'p-9-1',
        en: 'We need to redo the calibration. Please park the tractor on flat ground.',
        zh: '我们需要重新做一次标定，请先把拖拉机停在平坦地面上。',
      },
      {
        id: 'p-9-2',
        en: 'Drive forward slowly in a straight line, then stop when the screen says "Done".',
        zh: '请沿直线缓慢向前行驶，等屏幕提示“完成（Done）”时再停车。',
      },
    ],
  },
  {
    id: 10,
    week: 3,
    category: '定位与信号',
    titleZh: '无 RTK 固定解（NTRIP 网络）',
    titleEn: 'No RTK Fix (NTRIP Network)',
    tipZh: '先问状态（Fix/Float/Single），再逐项查 SIM 卡网络连通性与 NTRIP 五要素。',
    lines: [
      {
        id: 'p-10-1',
        en: 'What does the status show: Fix, Float, or Single?',
        zh: '定位状态现在显示的是什么：固定解（Fix）、浮点解（Float）还是单点解（Single）？',
      },
      {
        id: 'p-10-2',
        en: 'Please check the NTRIP settings: the caster address, port, mountpoint, username and password.',
        zh: '请核对一下 NTRIP 设置：服务器地址、端口、挂载点、用户名和密码。',
      },
      {
        id: 'p-10-3',
        en: 'Is there mobile data on the SIM card? Can you open a website with it?',
        zh: '这张 SIM 卡有移动流量吗？用它能正常打开网页吗？',
      },
    ],
  },
  {
    id: 11,
    week: 3,
    category: '定位与信号',
    titleZh: '基站与电台问题',
    titleEn: 'Base Station & Radio Issues',
    tipZh: '本地基站高频坑：电台信道/频率没对齐、三脚架被挪过没重设坐标、树林或粮仓遮挡天空。',
    lines: [
      {
        id: 'p-11-1',
        en: 'Is the base station on the same channel as the receiver?',
        zh: '基准站和接收机设的是同一个电台信道吗？',
      },
      {
        id: 'p-11-2',
        en: 'Has the base station been moved recently? If so, we need to set it up again.',
        zh: '基准站最近被挪动过位置吗？如果动过，我们需要重新架站定位。',
      },
      {
        id: 'p-11-3',
        en: 'Are there any trees or buildings blocking the sky near the antenna?',
        zh: '天线附近有没有大树或建筑物遮挡上方天空？',
      },
    ],
  },

  // ==================== 第四部分：作业中的问题（W4） ====================
  {
    id: 12,
    week: 4,
    category: '作业中的问题',
    titleZh: '画龙、左右摆',
    titleEn: 'Zigzag & Steering Oscillation',
    tipZh: '画龙先降转向增益试车，同时别漏查老拖拉机的机械转向间隙（steering play）和胎压。',
    lines: [
      {
        id: 'p-12-1',
        en: "It sounds like the steering gain is too high. Let's reduce it a little and test again.",
        zh: '听起来像是转向增益设得太高了，我们先调低一点再试车。',
      },
      {
        id: 'p-12-2',
        en: 'Please also check the tire pressure and the steering play.',
        zh: '另外也请检查一下轮胎气压和方向盘机械间隙。',
      },
    ],
  },
  {
    id: 13,
    week: 4,
    category: '作业中的问题',
    titleZh: '整体偏一边',
    titleEn: 'Constant Offset / Drift',
    tipZh: '区分“往返同向偏”还是“往返反向偏”：往返反向偏多是天线/农具横向偏移，同向偏多查坡度或基站。',
    lines: [
      {
        id: 'p-13-1',
        en: 'Is the offset always on the same side, or does it change on each pass?',
        zh: '这个偏移是一直偏同一侧，还是每换一趟（掉头回来）方向就会变？',
      },
      {
        id: 'p-13-2',
        en: "Let's check the antenna offset and the implement offset settings.",
        zh: '我们一起检查一下天线偏移和农具偏移的参数设置。',
      },
    ],
  },

  // ==================== 第五部分：故障与售后（W5） ====================
  {
    id: 14,
    week: 5,
    category: '故障与售后',
    titleZh: '电机不工作、无法启用',
    titleEn: "Motor Won't Engage",
    tipZh: '用“听声音 → 看报错码 → 查保险丝与供电线”三板斧，快速区分软件条件未满足还是硬件断电。',
    lines: [
      {
        id: 'p-14-1',
        en: 'Does the motor make any sound when you press "Engage"?',
        zh: '当你按下“启用（Engage）”时，转向电机有任何声音或动作吗？',
      },
      {
        id: 'p-14-2',
        en: 'Is there any error code on the screen? Please read it to me.',
        zh: '屏幕上有没有报错码？请念给我听。',
      },
      {
        id: 'p-14-3',
        en: 'Please check the fuse and the power cable connection.',
        zh: '请检查一下保险丝和电源线接头是否接好。',
      },
    ],
  },
  {
    id: 15,
    week: 5,
    category: '故障与售后',
    titleZh: '固件升级',
    titleEn: 'Firmware Update',
    tipZh: '升级前务必口头强调“不要断电”并告知大约耗时，防止农户误关钥匙把设备变砖。',
    lines: [
      {
        id: 'p-15-1',
        en: "There's a new firmware version that fixes this issue.",
        zh: '我们有一个新版本固件已经修复了这个问题。',
      },
      {
        id: 'p-15-2',
        en: "Please don't turn off the power during the update. It takes about ten minutes.",
        zh: '升级期间千万不要关闭电源，整个过程大约需要十分钟。',
      },
    ],
  },
  {
    id: 16,
    week: 5,
    category: '故障与售后',
    titleZh: '当场解决不了，升级给研发',
    titleEn: 'Escalate to R&D',
    tipZh: '不要硬编答案！给明确答复时限（如 24 小时内），同时尽可能提供一个临时方案（workaround）保住农时。',
    lines: [
      {
        id: 'p-16-1',
        en: "I need to check this with our R&D team. I'll get back to you within 24 hours.",
        zh: '这个问题我需要找研发团队确认一下，我会在 24 小时内回复你。',
      },
      {
        id: 'p-16-2',
        en: 'In the meantime, you can use this workaround: ...',
        zh: '在这期间，你可以先用这个临时方案应急：……',
      },
    ],
  },
  {
    id: 17,
    week: 5,
    category: '故障与售后',
    titleZh: '保修和换件',
    titleEn: 'Warranty & Replacement',
    tipZh: '确认在保后直接安抚对方情绪，明确告知会发替换件并在发货后同步物流单号（tracking number）。',
    lines: [
      {
        id: 'p-17-1',
        en: "This part is under warranty. We'll send a replacement.",
        zh: '这个部件在保修期内，我们会为您寄出一个替换件。',
      },
      {
        id: 'p-17-2',
        en: "I'll share the tracking number once it's shipped.",
        zh: '货物一发出，我就会把物流单号发给你。',
      },
    ],
  },

  // ==================== 第六部分：培训与现场（W6） ====================
  {
    id: 18,
    week: 6,
    category: '培训与现场',
    titleZh: '经销商培训开场',
    titleEn: 'Dealer Training Opening',
    tipZh: '开场三步：打招呼+讲清楚今天的目录结构+欢迎随时打断提问，迅速拉近与海外技师的距离。',
    lines: [
      {
        id: 'p-18-1',
        en: "Good morning, everyone. Today I'll walk you through the installation, calibration and common troubleshooting.",
        zh: '大家早上好。今天我带大家完整过一遍安装、标定以及常见故障排查。',
      },
      {
        id: 'p-18-2',
        en: 'Please feel free to stop me and ask questions at any time.',
        zh: '大家随时可以打断我提问，不用客气。',
      },
      {
        id: 'p-18-3',
        en: "Let's start with the system components.",
        zh: '我们先从系统组成部件开始讲起。',
      },
    ],
  },
  {
    id: 19,
    week: 6,
    category: '培训与现场',
    titleZh: '到达现场，注意安全',
    titleEn: 'On-Site Safety First',
    tipZh: '欧美澳洲农场极度重视作业安全！动手检查任何部件前，先请机手熄火并挂驻车档（Park）。',
    lines: [
      {
        id: 'p-19-1',
        en: 'Before we start, please turn off the engine and put the tractor in park.',
        zh: '开始之前，请先熄火并把拖拉机挂到驻车档（Park）。',
      },
      {
        id: 'p-19-2',
        en: "Let me first check the installation, then we'll do a test drive in the field.",
        zh: '我先检查一下机械安装和接线，然后再一起去田里试车。',
      },
    ],
  },

  // ==================== 第七部分：收尾（W7） ====================
  {
    id: 20,
    week: 7,
    category: '收尾与跟进',
    titleZh: '结束通话、确认下一步',
    titleEn: 'Wrap Up & Follow Up',
    tipZh: '挂电话前花 20 秒做“三件事”：总结改了什么、说明复发怎么办、承诺发跟进邮件，非常显专业。',
    lines: [
      {
        id: 'p-20-1',
        en: 'So, to summarize: we changed the steering gain, and it works well now.',
        zh: '那我总结一下：我们调低了转向增益，现在已经运行正常了。',
      },
      {
        id: 'p-20-2',
        en: 'If the problem happens again, please send me the log file.',
        zh: '如果这个问题再次出现，请把日志文件发给我。',
      },
      {
        id: 'p-20-3',
        en: "I'll follow up with an email. Thanks for your time!",
        zh: '稍后我会发一封邮件跟进记录。感谢你的时间！',
      },
    ],
  },
];

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'email-info-needed',
    titleZh: '模板 1：确认问题、索要信息',
    scenarioZh: '刚接到海外经销商工单，需要先收集 GNSS 状态截图、日志文件和 NTRIP 配置参数。',
    subject: '[Case #{{caseId}}] No RTK fix – information needed',
    body: `Hi {{customerName}},

Thanks for reporting this issue. To help us find the cause, could you please send:
1. A screenshot of the GNSS status page
2. The log file from the display
3. The NTRIP settings you are using

Once I receive them, I'll get back to you as soon as possible.

Best regards,
{{yourName}}
Technical Support Engineer, FJDynamics`,
    fields: [
      { key: 'caseId', labelZh: '工单号 (Case #)', defaultValue: '12345' },
      { key: 'customerName', labelZh: '对方称呼', defaultValue: 'Lukas' },
      { key: 'yourName', labelZh: '你的英文名', defaultValue: 'Alex' },
    ],
  },
  {
    id: 'email-solution',
    titleZh: '模板 2：给出明确解决方案',
    scenarioZh: '已定位故障原因（如转向增益过高导致画龙），邮件清晰列出操作步骤并请对方验证反馈。',
    subject: '[Case #{{caseId}}] Solution – steering oscillation',
    body: `Hi {{customerName}},

The oscillation was caused by a steering gain that was set too high.
Please follow these steps:
1. Go to Settings > Steering
2. Reduce the gain from {{oldGain}} to {{newGain}}
3. Test on a straight line at normal working speed

Please let me know if it works.

Best regards,
{{yourName}}
Technical Support Engineer, FJDynamics`,
    fields: [
      { key: 'caseId', labelZh: '工单号 (Case #)', defaultValue: '12345' },
      { key: 'customerName', labelZh: '对方称呼', defaultValue: 'Lukas' },
      { key: 'oldGain', labelZh: '原转向增益', defaultValue: '120' },
      { key: 'newGain', labelZh: '建议新增益', defaultValue: '100' },
      { key: 'yourName', labelZh: '你的英文名', defaultValue: 'Alex' },
    ],
  },
  {
    id: 'email-rd-escalation',
    titleZh: '模板 3：升级给研发后的进展同步',
    scenarioZh: '问题已提交研发分析日志，主动同步预计答复时间并提供临时方案（workaround）稳住客户。',
    subject: '[Case #{{caseId}}] Update – escalated to R&D',
    body: `Hi {{customerName}},

Our R&D team is analyzing the log file. We expect to have an update by {{updateDate}}.
In the meantime, you can use this workaround: {{workaround}}.
Sorry for the inconvenience, and thank you for your patience.

Best regards,
{{yourName}}
Technical Support Engineer, FJDynamics`,
    fields: [
      { key: 'caseId', labelZh: '工单号 (Case #)', defaultValue: '12345' },
      { key: 'customerName', labelZh: '对方称呼', defaultValue: 'Lukas' },
      { key: 'updateDate', labelZh: '预计答复日期', defaultValue: 'Friday, Jan 29' },
      {
        key: 'workaround',
        labelZh: '临时方案 (Workaround)',
        defaultValue: 'reconnect NTRIP manually before entering a new field',
      },
      { key: 'yourName', labelZh: '你的英文名', defaultValue: 'Alex' },
    ],
  },
];

export const TRAVEL_SCENARIOS: TravelScenario[] = [
  {
    id: 'travel-immigration',
    titleZh: '入境过海关',
    icon: 'Plane',
    lines: [
      {
        en: "I'm here on business. I'm providing technical support to our local dealer.",
        zh: '我此次是商务出差，来为我们当地的经销商提供技术支持。',
      },
      {
        en: "I'll stay for two weeks.",
        zh: '我计划停留两周。',
      },
      {
        en: 'Here is my invitation letter and return flight ticket.',
        zh: '这是我的商务邀请函和返程机票行程单。',
      },
    ],
  },
  {
    id: 'travel-hotel',
    titleZh: '酒店入住与发票',
    icon: 'Hotel',
    lines: [
      {
        en: 'I have a reservation under the name [Name].',
        zh: '我有一个预订，登记名字是 [姓名]。',
      },
      {
        en: 'Could I have a receipt / an invoice, please?',
        zh: '请问可以给我开一张收据 / 报销发票吗？',
      },
      {
        en: 'What time does breakfast start, and what is the Wi-Fi password?',
        zh: '请问早餐几点开始？Wi-Fi 密码是多少？',
      },
    ],
  },
  {
    id: 'travel-transport',
    titleZh: '问路与打车',
    icon: 'Car',
    lines: [
      {
        en: 'Could you take me to this address, please?',
        zh: '麻烦您送我去这个地址好吗？',
      },
      {
        en: 'How long does it take?',
        zh: '大概需要多长时间？',
      },
      {
        en: 'Can I pay by credit card, and may I get a receipt?',
        zh: '可以刷信用卡吗？能给我一张车费小票吗？',
      },
    ],
  },
  {
    id: 'travel-dealer',
    titleZh: '见海外经销商',
    icon: 'Handshake',
    lines: [
      {
        en: "Thanks for picking me up. What's the plan for today?",
        zh: '谢谢你来接我，我们今天的行程安排是什么？',
      },
      {
        en: 'Should we check the spare parts at the workshop first, or head straight to the farm?',
        zh: '我们是先去维修车间核对备件，还是直接出发去农场？',
      },
    ],
  },
  {
    id: 'travel-farm',
    titleZh: '农场现场作业',
    icon: 'Tractor',
    lines: [
      {
        en: 'How many tractors do we need to check today?',
        zh: '我们今天一共要检查几台拖拉机？',
      },
      {
        en: 'Where is the nearest power outlet?',
        zh: '最近的电源插座在哪里？',
      },
      {
        en: 'Could we move the tractor to an open area away from the barn for GPS signal?',
        zh: '我们能把拖拉机开到远离仓库的开阔地吗？这样 GPS 信号更好。',
      },
    ],
  },
  {
    id: 'travel-dining',
    titleZh: '日常用餐沟通',
    icon: 'Utensils',
    lines: [
      {
        en: 'What do you recommend?',
        zh: '你有什么推荐的菜品吗？',
      },
      {
        en: "I don't eat [xxx].",
        zh: '我不吃 [某食材]。',
      },
      {
        en: 'Could we get the bill, please? Everything was great.',
        zh: '麻烦结一下账，菜非常好吃。',
      },
    ],
  },
  {
    id: 'travel-emergency',
    titleZh: '突发与紧急情况',
    icon: 'ShieldAlert',
    lines: [
      {
        en: 'I lost my passport. Where is the nearest police station?',
        zh: '我的护照丢了，请问最近的警察局在哪里？',
      },
      {
        en: 'I need to see a doctor.',
        zh: '我身体不舒服，需要看医生。',
      },
      {
        en: 'Could you please help me call an ambulance / my company contact?',
        zh: '能麻烦帮我叫一下救护车 / 联系一下我们公司对接人吗？',
      },
    ],
  },
];
