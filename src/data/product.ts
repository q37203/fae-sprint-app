import type { KnowledgeCard, SystemNodeInfo, TroubleshootCase } from '../types';

export const CORE_PRINCIPLE = {
  en: "The GNSS receiver gets the tractor's position. With RTK corrections, the accuracy is about 2.5 centimeters. The display compares the position with the guidance line, calculates the cross-track error, and sends commands to the steering motor to keep the tractor on the line.",
  zh: 'GNSS 接收机获取拖拉机位置；有了 RTK 差分改正，精度大约 2.5 厘米。显示终端把当前位置和导航线比较，算出横向偏差，再给转向电机发指令，让拖拉机保持在线上。',
};

export const SYSTEM_NODES: SystemNodeInfo[] = [
  {
    id: 'satellites',
    en: 'GNSS Satellites',
    zh: '导航卫星（GNSS）',
    roleZh: '向地面持续播发 GPS、北斗、GLONASS、Galileo 卫星定位信号，是整套系统定位的基础信号源。',
    roleEn: 'Broadcast positioning signals from GPS, BeiDou, GLONASS, and Galileo constellations to the tractor.',
    checkPointsZh: [
      '确认当前卫星数是否充足（通常多星系联合应大于 15 颗）',
      '排查田块周边是否有高大树木、粮仓或高压线遮挡天空视野',
      '切勿在室内车间或铁皮棚下测试定位精度',
    ],
  },
  {
    id: 'base',
    en: 'Base Station / NTRIP Network',
    zh: '基准站 / NTRIP 网络',
    roleZh: '位于已知精确坐标点，实时解算卫星误差并通过 UHF 电台或 4G 网络发送 RTK 差分改正数。',
    roleEn: 'Computes real-time positioning errors at a known location and transmits RTK corrections via UHF radio or NTRIP.',
    checkPointsZh: [
      '网络 RTK：核对 NTRIP 服务器地址、端口、挂载点、账号密码及 SIM 卡流量',
      '本地基站：确认基站与拖拉机电台频率、信道、协议完全一致',
      '确认移动式基准站三脚架没有被风吹倒或人为挪动位置',
    ],
  },
  {
    id: 'receiver',
    en: 'GNSS Receiver & Antenna',
    zh: '卫星接收机 / 天线',
    roleZh: '同时接收卫星信号与 RTK 差分改正数，输出 2.5 厘米级高精度实时位置给显示终端。',
    roleEn: 'Combines satellite observations with RTK corrections to deliver centimeter-level tractor position to the display.',
    checkPointsZh: [
      '检查天线是否居中水平安装在驾驶室顶部最高处',
      '检查射频天线接头（TNC/SMA）是否拧紧、线缆有无破皮进水',
      '核对车辆参数中天线高度与左右/前后偏移量是否测量准确',
    ],
  },
  {
    id: 'imu',
    en: 'IMU (Inertial Measurement Unit)',
    zh: '惯性测量单元（IMU）',
    roleZh: '实时感知车身横滚（Roll）、俯仰（Pitch）和航向变化，用于坡地地形补偿，抵消车顶天线倾斜带来的偏移。',
    roleEn: 'Measures roll, pitch, and yaw to provide terrain compensation on sloped fields so the ground track stays accurate.',
    checkPointsZh: [
      '确认 IMU 安装方向箭头与手册要求一致且支架牢固无松动',
      '在平坦硬化地面停车检查实时 Roll/Pitch 读数是否接近 0°',
      '坡地作业出现偏移时，优先重新执行地形补偿标定',
    ],
  },
  {
    id: 'was',
    en: 'Wheel Angle Sensor (WAS)',
    zh: '轮角传感器（WAS）',
    roleZh: '安装在拖拉机前桥转向节处，实时反馈前轮实际转角与零点中位，让转向控制更精准平顺。',
    roleEn: 'Mounted on the front axle to measure the exact steering angle of the front wheels for closed-loop control.',
    checkPointsZh: [
      '检查传感器连杆机械结构有无泥土卡滞、变形或松脱',
      '检查前桥线束接头是否因农田震动或泥水导致接触不良',
      '左右打死方向盘查看屏幕角度变化是否线性，必要时重做传感器标定',
    ],
  },
  {
    id: 'display',
    en: 'Display / Control Terminal',
    zh: '显示终端 / 控制平板',
    roleZh: '系统大脑：综合定位、IMU 与轮角数据，对比当前位置与导航线计算横向偏差，向转向电机下发转向指令。',
    roleEn: 'Acts as the system brain: compares current position against the guidance line, calculates cross-track error, and commands the motor.',
    checkPointsZh: [
      '确认软件与各模块固件版本匹配，出现异常先导出日志文件（log file）',
      '死机或黑屏时检查电源线、点火线（ACC）电压并做断电重启（power cycle）',
      '强光高温环境下注意避免驾驶室闷热导致平板过热保护',
    ],
  },
  {
    id: 'motor',
    en: 'Electric Steering Wheel Motor',
    zh: '电动方向盘 / 转向电机',
    roleZh: '替换原车方向盘的执行机构，接收显示终端指令自动转动方向盘，并在机手手握方向盘时安全退出（人工接管）。',
    roleEn: 'Replaces the stock wheel to steer the tractor automatically and disengages safely upon manual override.',
    checkPointsZh: [
      '点击启用无反应时，先听有无异响、看报错码，再查电源线与保险丝',
      '拖拉机画龙时优先调低转向增益，并检查方向盘底座花键有无机械旷量',
      '如遇田间颠簸频繁自动退出，适当调整人工接管（manual override）灵敏度阈值',
    ],
  },
];

export const KNOWLEDGE_CARDS: KnowledgeCard[] = [
  {
    id: 'rtk-solutions',
    titleZh: 'RTK 的三种定位解',
    titleEn: 'Three RTK Solution Types',
    summaryZh: '电话排障第一句常问定位状态，必须能用英语一口气说清 Fix / Float / Single 的精度与含义。',
    bullets: [
      {
        label: 'RTK Fix（固定解）',
        descZh: '精度约 ±2.5 cm（厘米级），状态图标通常为绿色，已稳定解算整周模糊度，可正常开启自动驾驶作业。',
        enTerm: 'RTK Fix',
      },
      {
        label: 'RTK Float（浮点解）',
        descZh: '精度约分米级（10–50 cm），状态常为黄色，说明收到了差分信号但尚未收敛，可能是遮挡、基线过长或差分龄期偏大。',
        enTerm: 'RTK Float',
      },
      {
        label: 'Single（单点解）',
        descZh: '精度为米级（1–3 m），状态常为红色或灰色，说明仅靠卫星自身定位、完全没有收到 RTK 差分改正数，不可作业。',
        enTerm: 'Single / Standalone',
      },
    ],
  },
  {
    id: 'correction-sources',
    titleZh: '差分改正数两大来源',
    titleEn: 'RTK Correction Sources',
    summaryZh: '海外农场环境各异：欧洲/美国常用网络 CORS，澳洲/巴西偏远大农场多用本地基站配 UHF 电台。',
    bullets: [
      {
        label: '网络 RTK（NTRIP）',
        descZh: '通过 4G SIM 卡连接 CORS 服务器，必须核对 5 要素：Caster 地址、Port 端口、Mountpoint 挂载点、用户名和密码。',
        enTerm: 'NTRIP caster / mountpoint',
      },
      {
        label: '本地基站 + 电台',
        descZh: '无需手机信号，由农场自有基准站经 UHF 电台发射改正数；排查重点是频率、信道、波特率/协议一致及基站未移位。',
        enTerm: 'Base station + Radio modem',
      },
      {
        label: '差分龄期（Correction Age）',
        descZh: '表示最新一条差分数据延迟了多少秒：正常为 1–2 秒；超过 10 秒甚至跳红说明链路中断或卡顿。',
        enTerm: 'Correction age',
      },
    ],
  },
  {
    id: 'vehicle-params',
    titleZh: '车辆几何参数配置',
    titleEn: 'Vehicle Profile & Dimensions',
    summaryZh: '所有标定和精度都建立在卷尺实地测量之上，填错单位（厘米/米）或左右正负号是高频事故源。',
    bullets: [
      {
        label: '轴距（Wheelbase）',
        descZh: '前桥中心到后桥中心的水平距离，直接决定系统计算的转弯半径和上线轨迹。',
        enTerm: 'Wheelbase',
      },
      {
        label: '天线高度（Antenna Height）',
        descZh: '天线相位中心到地面的垂直距离，是坡地地形补偿算法的核心输入参数。',
        enTerm: 'Antenna height',
      },
      {
        label: '天线偏移（Antenna Offset）',
        descZh: '天线相对车辆纵向中心线的左右偏移，以及相对后桥的前后距离；装在正中则左右偏移为 0。',
        enTerm: 'Antenna offset',
      },
      {
        label: '车型结构（Vehicle Type）',
        descZh: '常见分前轮转向（front-wheel steer）、铰接式（articulated）和履带式（tracked），运动学模型完全不同。',
        enTerm: 'Front-wheel steer / Articulated / Tracked',
      },
    ],
  },
  {
    id: 'calibration',
    titleZh: '核心标定与转向调优',
    titleEn: 'Calibration & Steering Tuning',
    summaryZh: '装完硬件必须按顺序完成标定，且务必选择平坦开阔无遮挡的硬质地面。',
    bullets: [
      {
        label: '电机标定（Motor Calibration）',
        descZh: '让系统学习电动方向盘的转动方向、响应速度和机械死区。',
        enTerm: 'Motor calibration',
      },
      {
        label: '轮角传感器标定（WAS Calibration）',
        descZh: '记录左打死、右打死与正前中位（zero point），确保车轮实际转向角与屏幕一致。',
        enTerm: 'Wheel angle sensor calibration',
      },
      {
        label: '地形补偿标定（IMU）',
        descZh: '通常要求车辆正向走一趟再掉头反向走同一轨迹，消除 IMU 安装倾角误差。',
        enTerm: 'Terrain compensation',
      },
      {
        label: '转向增益调节（Steering Gain）',
        descZh: '增益太高拖拉机会“画龙”左右猛摆；增益太低则上线慢、拉重农具时容易跑偏。',
        enTerm: 'Steering gain',
      },
    ],
  },
  {
    id: 'guidance-lines',
    titleZh: '导航线类型与地头转弯',
    titleEn: 'Guidance Lines & Headland Turn',
    summaryZh: '根据不同国家的田块形状选择合适的导航线，是演示和培训时海外经销商最常问的实操内容。',
    bullets: [
      {
        label: 'A-B 直线 / A+ 航向线',
        descZh: '最常用的规则矩形田作业模式；A-B 需实车打两点，A+ 只需打 A 点并输入固定航向角度。',
        enTerm: 'A-B line / A+ line',
      },
      {
        label: '曲线（Curve Line）',
        descZh: '适合沿河流、道路或丘陵等高线弯曲的异形田块，系统自动平行复制第一条曲线轨迹。',
        enTerm: 'Curve line',
      },
      {
        label: '中心支轴 / 圆形（Pivot）',
        descZh: '专为澳洲、北美大型指针式喷灌机圆形农田设计，拖拉机沿同心圆轨迹自动驾驶。',
        enTerm: 'Pivot / Circle',
      },
      {
        label: '地头自动转弯（Headland Turn）',
        descZh: '设置田块边界和地头宽度后，到达垄头可自动规划 U-turn 路径切入下一趟。',
        enTerm: 'Headland turn / U-turn',
      },
    ],
  },
  {
    id: 'implements-isobus',
    titleZh: '农具参数与 ISOBUS',
    titleEn: 'Implements & ISOBUS Control',
    summaryZh: '高端欧美市场非常看重农具精细化管理，能防止重播/漏喷并减少农资浪费。',
    bullets: [
      {
        label: '作业幅宽（Working Width）',
        descZh: '决定相邻两趟导航线之间的间距，设大了会出现漏作业（skip），设小了会出现重叠（overlap）。',
        enTerm: 'Working width / Swath width',
      },
      {
        label: '农具偏移（Implement Offset）',
        descZh: '当农具中心与拖拉机中心线不重合时必须填写，否则来回两趟交接处会出现明显错位。',
        enTerm: 'Implement offset',
      },
      {
        label: 'ISOBUS 协议',
        descZh: '国际农机通用通信标准，让拖拉机上的显示终端无需额外盒子就能直接操控各品牌兼容农具。',
        enTerm: 'ISOBUS',
      },
      {
        label: '分段控制与变量作业',
        descZh: '自动根据已作业区域开关喷雾机/播种机单个区段，或按处方图自动调节施肥播量。',
        enTerm: 'Section control / Variable rate',
      },
    ],
  },
];

export const TROUBLESHOOT_CASES: TroubleshootCase[] = [
  // ==================== 案例 1：无 RTK 固定解 ====================
  {
    id: 'no-rtk-fix',
    titleZh: '一直无法获得 RTK 固定解',
    titleEn: 'No RTK Fix',
    symptomZh: '德国经销商来电：拖拉机开进田里 15 分钟了，导航图标一直是红色/黄色，无法启用高精度自动驾驶。',
    symptomEn: 'A German dealer calls: The tractor has been in the field for 15 minutes, but the GNSS icon stays red/yellow and will not reach RTK Fix.',
    difficulty: 'medium',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        questionZh: '第一步：先不要猜原因，你应该先问客户哪个最关键的定位状态信息？',
        questionEn: 'Step 1: Before guessing, what is the first key GNSS status question you should ask?',
        customerReplyZh: '（客户等待你的第一个问题）',
        customerReplyEn: '(The dealer is waiting for your first question.)',
        hintZh: '排障铁律：先分清是 Single（没收到差分）、Float（收到差分但不收敛）还是完全没卫星。',
        options: [
          {
            labelZh: '询问 GNSS 页面状态：现在显示 Fix、Float 还是 Single？卫星数和差分龄期是多少？',
            labelEn: 'Ask the GNSS status: does it show Fix, Float, or Single? What are the satellite count and correction age?',
            nextNodeId: 'n2-status',
            isBestPractice: true,
          },
          {
            labelZh: '直接让客户把显示终端恢复出厂设置（Factory Reset）。',
            labelEn: 'Ask the dealer to perform a factory reset on the display immediately.',
            nextNodeId: 'n2-wrong-reset',
          },
          {
            labelZh: '怀疑转向电机故障，让客户检查方向盘保险丝。',
            labelEn: 'Suspect the steering motor and ask them to check the motor fuse.',
            nextNodeId: 'n2-wrong-motor',
          },
        ],
      },
      'n2-wrong-reset': {
        id: 'n2-wrong-reset',
        questionZh: '太草率了！恢复出厂设置会清空客户的车辆参数和田块边界，而且 NTRIP/基站配置没查清依然不会 Fix。请回到正常排查思路：',
        questionEn: 'Too hasty! A factory reset wipes vehicle profiles and boundaries without diagnosing the signal path. Let us get back on track:',
        customerReplyZh: '经销商有点着急：“别急着重置啊，里面存着农户 20 块地的边界呢！我们先看下状态页行吗？”',
        customerReplyEn: 'Dealer sounds worried: "Wait, we have 20 field boundaries saved on this tablet! Can we check the status page first?"',
        hintZh: '恢复出厂设置永远是最后手段，切忌一上来就要求客户重置。',
        options: [
          {
            labelZh: '道歉并先查看 GNSS 状态：显示 Single 还是 Float？差分龄期与卫星数是多少？',
            labelEn: 'Apologize and check GNSS status first: Single or Float, plus satellite count and correction age?',
            nextNodeId: 'n2-status',
            isBestPractice: true,
          },
        ],
      },
      'n2-wrong-motor': {
        id: 'n2-wrong-motor',
        questionZh: '方向偏了！RTK 定位解算只和卫星、天线、差分链路有关，和转向电机保险丝无关。请转向定位链路排查：',
        questionEn: 'Wrong subsystem! RTK positioning depends on satellites, antenna, and correction links—not the steering motor fuse. Pivot back:',
        customerReplyZh: '经销商：“电机是好的，手动标定都能转，就是 GNSS 状态一直不是 Fix 呀。”',
        customerReplyEn: 'Dealer: "The motor is fine—it runs in calibration. The problem is GNSS never reaches RTK Fix."',
        hintZh: '先区分是定位链路问题还是执行机构问题，能省掉大量通话时间。',
        options: [
          {
            labelZh: '转向定位状态排查：请问状态是 Single 还是 Float，差分龄期多少？',
            labelEn: 'Check GNSS status: is it Single or Float, and what is the correction age?',
            nextNodeId: 'n2-status',
            isBestPractice: true,
          },
        ],
      },
      'n2-status': {
        id: 'n2-status',
        questionZh: '客户反馈卫星数 22 颗，但一直显示 Single，差分龄期空白/无数据。接下来排查哪条路径？',
        questionEn: 'The dealer reports 22 satellites, status stuck on Single, and no correction age. What do you check next?',
        customerReplyZh: '经销商：“卫星有 22 颗，头顶全是开阔地，但状态一直是 Single，差分龄期是横杠（无数据）。我们用的是网络 NTRIP。”',
        customerReplyEn: 'Dealer: "We have 22 satellites in an open field, but it stays on Single and correction age shows dashes. We use network NTRIP."',
        hintZh: '卫星充足说明 GNSS 天线和天空视野正常；Single + 无差分龄期 = 差分信号完全没进来！',
        options: [
          {
            labelZh: '先确认 SIM 卡移动网络是否连通（能否打开网页/信号格），再逐项核对 NTRIP 地址、端口、挂载点和账号密码。',
            labelEn: 'Check if the SIM card has active mobile data first, then verify NTRIP caster, port, mountpoint, username, and password.',
            nextNodeId: 'n3-ntrip',
            isBestPractice: true,
          },
          {
            labelZh: '让客户把拖拉机开离大树并检查 UHF 电台信道。',
            labelEn: 'Ask them to move away from trees and check the UHF radio channel.',
            nextNodeId: 'n3-wrong-radio',
          },
        ],
      },
      'n3-wrong-radio': {
        id: 'n3-wrong-radio',
        questionZh: '注意听客户刚说的话！他们用的是网络 NTRIP（4G），不是本地基站电台，且已经有 22 颗卫星。',
        questionEn: 'Listen closely! They are using Network NTRIP over 4G, not a UHF radio base, and they already have 22 satellites.',
        customerReplyZh: '经销商：“我们没装电台啊，我们用的是德国当地的 CORS 网络账号。”',
        customerReplyEn: 'Dealer: "We do not have a radio modem—we are using our local German CORS account via NTRIP."',
        hintZh: '电话排障一定要听清差分来源是 NTRIP 还是 Radio，别套错检查清单。',
        options: [
          {
            labelZh: '立刻切换排查 SIM 卡 4G 流量与 NTRIP 五要素配置。',
            labelEn: 'Switch immediately to checking SIM 4G data and the five NTRIP parameters.',
            nextNodeId: 'n3-ntrip',
            isBestPractice: true,
          },
        ],
      },
      'n3-ntrip': {
        id: 'n3-ntrip',
        questionZh: '核对发现 4G 信号满格且能打开网页，但 NTRIP 状态提示 "Auth Failed / No Mountpoint"。下一步怎么指导？',
        questionEn: '4G signal is strong and websites load fine, but NTRIP shows "Connection/Mountpoint Failed". What is your next step?',
        customerReplyZh: '经销商：“能上网！但我点获取挂载点没刷新，我直接手填了旧车上的挂载点，账号密码好像多复制了个空格……”',
        customerReplyEn: 'Dealer: "Internet works! I typed the mountpoint manually from an old tractor, and maybe there is a space in the password..."',
        hintZh: '海外 NTRIP 报错 80% 来自三件事：首尾空格、挂载点名称区分大小写、同一账号被两台车同时占用。',
        options: [
          {
            labelZh: '请客户清除账号密码空格、确认账号未在其他拖拉机上同时登录，重新点击“获取挂载点”选择 RTCM3 格式挂载点并重连。',
            labelEn: 'Clear any trailing spaces in credentials, confirm the account is not logged in on another tractor, refresh the mountpoint list, pick RTCM3, and reconnect.',
            nextNodeId: 'n4-res-ntrip',
            isBestPractice: true,
          },
          {
            labelZh: '要求客户立刻拆下 4G 模块寄回返修（RMA）。',
            labelEn: 'Ask them to remove the 4G module and submit an RMA right away.',
            nextNodeId: 'n3-wrong-rma',
          },
        ],
      },
      'n3-wrong-rma': {
        id: 'n3-wrong-rma',
        questionZh: '网页都能正常打开，说明 4G 硬件模块完全没坏！盲目 RMA 会耽误客户农时并增加售后成本。',
        questionEn: 'Websites already load fine, proving the 4G hardware is healthy! Never issue an RMA before verifying NTRIP credentials.',
        customerReplyZh: '经销商：“可是 4G 上网是通的呀，真的要拆硬件吗？”',
        customerReplyEn: 'Dealer: "Wait, the 4G internet works fine—do we really need to replace hardware?"',
        hintZh: '网络通 + NTRIP 不通 = 配置/账号/挂载点问题，属于软配置层面。',
        options: [
          {
            labelZh: '修正判断：引导客户检查空格、避免多车共用账号、重新拉取 RTCM3 挂载点并重连。',
            labelEn: 'Correct course: check spaces, ensure no duplicate login, reload the RTCM3 mountpoint list, and reconnect.',
            nextNodeId: 'n4-res-ntrip',
            isBestPractice: true,
          },
        ],
      },
      'n4-res-ntrip': {
        id: 'n4-res-ntrip',
        questionZh: '排查成功！重连后 15 秒内差分龄期变为 1.0s，状态顺利跳绿显示 RTK Fix。',
        questionEn: 'Solved! Within 15 seconds after reconnecting, correction age drops to 1.0s and GNSS status turns green: RTK Fix.',
        customerReplyZh: '经销商：“太棒了！去掉密码末尾空格、重新选了 RTCM3 挂载点后，马上显示绿色 RTK Fix，龄期 1 秒！”',
        customerReplyEn: 'Dealer: "Awesome! After removing the trailing space and picking the RTCM3 mountpoint, it turned green RTK Fix with 1s age!"',
        isResolution: true,
        resolutionSummaryZh:
          '根因定位：NTRIP 密码多出空格且手填挂载点不匹配导致差分未接入（Single）。标准排障路径：看状态与卫星数 → 验证 4G 连通性 → 核对 NTRIP 五要素与挂载点列表 → 确认差分龄期恢复 1–2s 并进入 Fix。',
        resolutionSummaryEn:
          'Root Cause: A trailing space in the NTRIP password and mismatched manual mountpoint blocked corrections (Single). Best Practice: Check GNSS status & satellites -> verify 4G internet -> audit NTRIP credentials & mountpoint list -> confirm 1-2s correction age and RTK Fix.',
      },
    },
  },

  // ==================== 案例 2：拖拉机画龙 / 左右摆 ====================
  {
    id: 'zigzag',
    titleZh: '拖拉机作业“画龙”左右摆',
    titleEn: 'Tractor Zigzag / Steering Oscillation',
    symptomZh: '澳洲经销商反馈：拖拉机已经 RTK Fix，但一启用自动驾驶沿 AB 线跑起来就左右来回画 S 弯，速度越快摆得越厉害。',
    symptomEn: 'An Australian dealer reports: RTK Fix is solid, but once autosteer engages on the A-B line, the tractor oscillates left and right, worse at higher speed.',
    difficulty: 'easy',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        questionZh: '拖拉机已固定解但沿线画龙，你第一优先检查什么？',
        questionEn: 'With RTK Fix confirmed, what is your first priority when the tractor zigzags along the line?',
        customerReplyZh: '经销商：“我们按默认参数装好直接下地干活，车速到 10 km/h 就左右猛摇方向盘。”',
        customerReplyEn: 'Dealer: "We kept the default settings and went straight to the field. Above 10 km/h the wheel rocks back and forth."',
        hintZh: '画龙最常见三大原因：转向增益（Steering Gain）太高、机械间隙/胎压问题、标定未做好。',
        options: [
          {
            labelZh: '先询问当前转向增益/灵敏度数值，并引导客户把 Steering Gain 调低 10–20 个点后在直线上试车。',
            labelEn: 'Ask for the current steering gain value and guide them to reduce Steering Gain by 10-20 points, then test on a straight line.',
            nextNodeId: 'n2-gain',
            isBestPractice: true,
          },
          {
            labelZh: '怀疑 NTRIP 基站问题，让客户切换另一个挂载点。',
            labelEn: 'Suspect the NTRIP base station and ask them to switch mountpoints.',
            nextNodeId: 'n2-wrong-ntrip',
          },
        ],
      },
      'n2-wrong-ntrip': {
        id: 'n2-wrong-ntrip',
        questionZh: '思路偏了！客户已经是稳定 RTK Fix，典型的高频左右规律摆动多半是转向控制回路过调或机械间隙，而不是挂载点问题。',
        questionEn: 'Off track! Steady RTK Fix with rhythmic oscillation points to steering control over-correction or mechanical play, not the mountpoint.',
        customerReplyZh: '经销商：“RTK 信号很稳，横向偏差在 ±10cm 来回对称晃，不像丢信号啊。”',
        customerReplyEn: 'Dealer: "RTK is rock solid—the cross-track error swings symmetrically left and right. Doesn\'t look like a signal drop."',
        hintZh: '看到“对称左右摆、速度越快越明显”，条件反射先查 Steering Gain！',
        options: [
          {
            labelZh: '转向检查转向增益设置：引导客户先调低 Steering Gain 并试跑直线。',
            labelEn: 'Check steering settings: reduce Steering Gain and run a straight-line test.',
            nextNodeId: 'n2-gain',
            isBestPractice: true,
          },
        ],
      },
      'n2-gain': {
        id: 'n2-gain',
        questionZh: '客户把增益从 130 降到 100 后画龙明显减轻，但过坑洼时还是有一点小晃动。接下来还要提醒检查哪两项？',
        questionEn: 'Lowering gain from 130 to 100 significantly reduced oscillation, though minor wobble remains on bumps. What else should you check?',
        customerReplyZh: '经销商：“降到 100 好多了！不过这台拖拉机用了 8 年，遇到田里颠簸还是会轻微来回修方向。”',
        customerReplyEn: 'Dealer: "100 is much better! Still, this tractor is 8 years old and wobbles slightly over rough spots."',
        hintZh: '老车画龙不能只调软件参数，机械转向间隙（steering play）、胎压和轮角传感器松动同样关键。',
        options: [
          {
            labelZh: '检查方向盘及前桥拉杆机械间隙（steering play）、轮胎气压，并确认轮角传感器与电机标定是否准确。',
            labelEn: 'Check mechanical steering play in the column/tie rods, verify tire pressure, and confirm WAS & motor calibration.',
            nextNodeId: 'n3-mech',
            isBestPractice: true,
          },
          {
            labelZh: '直接把转向增益降到最小值 10。',
            labelEn: 'Drop the steering gain all the way down to the minimum value of 10.',
            nextNodeId: 'n3-wrong-lowgain',
          },
        ],
      },
      'n3-wrong-lowgain': {
        id: 'n3-wrong-lowgain',
        questionZh: '增益过低会导致“上线极慢、拉农具跑偏拉不回来”！调参应小步微调，并同步排除机械隐患。',
        questionEn: 'Gain that is too low causes sluggish line acquisition and drifting under load! Always tune in small steps and inspect mechanics.',
        customerReplyZh: '经销商：“调到 10 以后拖拉机根本切不回 AB 线，一直漂在外面！”',
        customerReplyEn: 'Dealer: "At 10, the tractor can barely pull back onto the A-B line—it just drifts wide!"',
        hintZh: '找到不画龙且上线干脆的平衡点，同时检查老车的机械间隙与标定。',
        options: [
          {
            labelZh: '把增益回调至 95–100，并检查前桥机械间隙、胎压与轮角/电机标定。',
            labelEn: 'Set gain back around 95-100, then inspect steering play, tire pressure, and sensor calibration.',
            nextNodeId: 'n3-mech',
            isBestPractice: true,
          },
        ],
      },
      'n3-mech': {
        id: 'n3-mech',
        questionZh: '现场检查发现前轮胎压左右不一且方向盘底座支架有轻微松动。紧固并按 95 增益复测后，拖拉机直线笔直稳定！',
        questionEn: 'Inspection reveals uneven front tire pressure and a slightly loose motor bracket. After tightening and testing at gain 95, the tractor tracks dead straight!',
        customerReplyZh: '经销商：“果然！右前胎压太低，支架螺栓也有点松。拧紧补气后增益设 95，现在横向偏差稳定在 2 厘米内！”',
        customerReplyEn: 'Dealer: "Spot on! The right front tire was low and the bracket bolts were slightly loose. Now at gain 95, cross-track error stays within 2 cm!"',
        isResolution: true,
        resolutionSummaryZh:
          '根因定位：转向增益偏高叠加老车胎压不均与支架松动引起过调振荡。标准排障路径：小步下调转向增益试车 → 检查机械间隙/胎压/支架紧固度 → 必要时复核轮角与电机标定。',
        resolutionSummaryEn:
          'Root Cause: Excessively high steering gain combined with uneven tire pressure and a loose bracket caused over-correction. Best Practice: Reduce gain gradually -> inspect steering play, tire pressure, and mounting rigidity -> verify WAS/motor calibration.',
      },
    },
  },

  // ==================== 案例 3：整体偏一边 ====================
  {
    id: 'offset-drift',
    titleZh: '作业轨迹整体偏一边',
    titleEn: 'Constant Offset / Drift to One Side',
    symptomZh: '波兰经销商来电：拖拉机跑直线非常稳、不画龙，但播完两趟下来发现相邻两趟之间总有 20 厘米的漏播或重叠。',
    symptomEn: 'A Polish dealer calls: The tractor holds a super smooth line with no zigzag, yet adjacent passes show a consistent 20 cm skip or overlap.',
    difficulty: 'medium',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        questionZh: '拖拉机本身走得很稳却出现行距错位，第一句最应该问什么来快速定位根因？',
        questionEn: 'The tractor tracks smoothly yet row spacing is off. What diagnostic question separates offset causes fastest?',
        customerReplyZh: '经销商：“屏幕看着横向偏差才 1 厘米，但农户拿卷尺一量，去一趟回来一趟接茬错开了 20 厘米！”',
        customerReplyEn: 'Dealer: "The screen says 1 cm cross-track error, but when the farmer measures between passes, it is off by 20 cm!"',
        hintZh: '经典灵魂一问：偏的方向是“往返掉头后翻倍/反方向”，还是“永远固定朝地理同一侧偏”？',
        options: [
          {
            labelZh: '询问：这个偏移是每掉头换一趟方向都会反转（导致一趟宽一趟窄），还是始终往坡下/同一地理方向偏？',
            labelEn: 'Ask: Does the offset flip sides on every return pass (creating alternating wide/narrow gaps), or always drift toward one direction/downhill?',
            nextNodeId: 'n2-direction',
            isBestPractice: true,
          },
          {
            labelZh: '让客户立刻调高转向增益（Steering Gain）。',
            labelEn: 'Tell them to raise the steering gain right away.',
            nextNodeId: 'n2-wrong-gain',
          },
        ],
      },
      'n2-wrong-gain': {
        id: 'n2-wrong-gain',
        questionZh: '不对哦！屏幕显示横向偏差仅 1 厘米，说明转向控制已经紧紧咬住计算出的线了，问题是“系统以为的中心”和“实际农具中心”不重合！',
        questionEn: 'Not quite! A 1 cm on-screen error proves steering is tracking tightly—the mismatch is between where the system thinks the implement is and reality.',
        customerReplyZh: '经销商：“可是它根本没偏离屏幕上的线啊，调高增益只怕会开始画龙。”',
        customerReplyEn: 'Dealer: "But it is staying right on the screen line—raising gain might just make it zigzag."',
        hintZh: '屏幕显示精准 + 地面实测偏移 = 几何参数（天线/农具偏移）或 IMU 地形补偿误差。',
        options: [
          {
            labelZh: '转回几何诊断：询问偏移是往返交替出现（宽窄行），还是坡地同向偏移。',
            labelEn: 'Ask whether the gap alternates on return passes or drifts consistently on slopes.',
            nextNodeId: 'n2-direction',
            isBestPractice: true,
          },
        ],
      },
      'n2-direction': {
        id: 'n2-direction',
        questionZh: '客户确认：平地上往返两趟出现“一趟重叠 20cm、下一趟漏播 20cm”的交替宽窄行！这对应哪个典型原因？',
        questionEn: 'The dealer confirms flat ground with alternating 20 cm overlap on one pass and 20 cm skip on the next! What causes this exact 2x error?',
        customerReplyZh: '经销商：“对！地是平的，就是去程和回程一趟重 20 厘米、下一趟空 20 厘米！”',
        customerReplyEn: 'Dealer: "Yes! The field is flat—one pass overlaps by 20 cm, and the next pass skips by 20 cm!"',
        hintZh: '数学规律：10cm 的天线或农具左右偏移（或 IMU 横滚零点偏差）在掉头反跑时会翻倍变成 20cm！',
        options: [
          {
            labelZh: '检查车辆设置中的天线左右偏移（Antenna Offset）与农具偏移（Implement Offset），并核实 IMU 地形补偿标定是否做过。',
            labelEn: 'Check Antenna Left/Right Offset and Implement Offset in settings, and verify if IMU terrain compensation calibration was completed.',
            nextNodeId: 'n3-check-offset',
            isBestPractice: true,
          },
          {
            labelZh: '判断是卫星数不够，要求换一台新接收机。',
            labelEn: 'Blame low satellite count and request a new GNSS receiver.',
            nextNodeId: 'n3-wrong-rx',
          },
        ],
      },
      'n3-wrong-rx': {
        id: 'n3-wrong-rx',
        questionZh: '交替对称的固定 20cm 误差绝不是随机卫星波动，而是 10cm 的系统性左右偏心被往返行程放大成了 2 倍！',
        questionEn: 'A repeatable alternating 20 cm offset is never random satellite noise—it is a 10 cm lateral bias doubled by the 180-degree return pass!',
        customerReplyZh: '经销商：“每一趟都刚好差 20 厘米，太规律了，应该不是卫星信号坏了吧？”',
        customerReplyEn: 'Dealer: "It is exactly 20 cm every single pass—too consistent to be a bad receiver, right?"',
        hintZh: '规律可复现的 2 倍偏差 → 必查 Antenna Offset、Implement Offset 与 IMU 正反跑标定。',
        options: [
          {
            labelZh: '立刻检查天线左右偏移、农具偏移参数以及是否完成了正反趟地形补偿标定。',
            labelEn: 'Inspect Antenna Offset, Implement Offset, and verify two-way terrain compensation calibration.',
            nextNodeId: 'n3-check-offset',
            isBestPractice: true,
          },
        ],
      },
      'n3-check-offset': {
        id: 'n3-check-offset',
        questionZh: '核对发现：车顶天线装在偏右 10cm 处避开警示灯，但软件里 Antenna Offset 填成了 0，且还没做地形补偿标定！',
        questionEn: 'Found it! The roof antenna was mounted 10 cm to the right to clear a beacon light, yet Antenna Offset was left at 0 and terrain compensation was skipped!',
        customerReplyZh: '经销商：“哈哈找到了！为了避开警示灯天线往右挪了 10 厘米，参数忘填了！填上右偏 10 厘米并补做地形补偿后，两趟严丝合缝！”',
        customerReplyEn: 'Dealer: "Found it! We shifted the antenna 10 cm right to clear the beacon and left offset at 0. After entering 10 cm right and calibrating IMU, the passes line up perfectly!"',
        isResolution: true,
        resolutionSummaryZh:
          '根因定位：天线物理偏右 10 cm 但参数未录入，往返两趟误差翻倍表现为 20 cm 交替重叠/漏播。标准排障路径：问清偏移是否随往返反转 → 核对天线左右偏移与农具偏移 → 检查并补做 IMU 地形补偿标定。',
        resolutionSummaryEn:
          'Root Cause: A 10 cm physical antenna shift left at 0 in settings doubled to a 20 cm alternating overlap/skip on return passes. Best Practice: Ask if offset flips per pass -> audit Antenna & Implement Offset -> complete IMU terrain compensation calibration.',
      },
    },
  },

  // ==================== 案例 4：电机不工作 / 无法启用 ====================
  {
    id: 'motor-no-engage',
    titleZh: '转向电机不工作 / 无法启用',
    titleEn: "Motor Won't Engage",
    symptomZh: '巴西经销商报障：显示屏和 RTK Fix 一切正常，但在地里点击“启用自动驾驶（Engage）”后方向盘纹丝不动。',
    symptomEn: 'A Brazilian dealer reports: Display and RTK Fix look normal, but pressing "Engage" in the field does nothing—the steering wheel does not turn.',
    difficulty: 'medium',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        questionZh: '点击 Engage 电机没反应，你第一步应该问哪两个问题快速定位？',
        questionEn: 'When pressing Engage does nothing, what two immediate checks separate software interlocks from power failure?',
        customerReplyZh: '经销商：“我们开在 AB 线上，点绿色的启用按钮，图标闪一下就退出了，方向盘一点力都没有。”',
        customerReplyEn: 'Dealer: "We are on the A-B line, tap Engage, and it either drops out or does nothing—zero torque on the wheel."',
        hintZh: '场景 14 三板斧：听声音 → 读报错码 → 查电源与保险丝！',
        options: [
          {
            labelZh: '询问：按 Engage 时电机有没有任何声音？屏幕上有没有弹出故障码（Error Code）或红色报警？',
            labelEn: 'Ask: Does the motor make any sound when pressing Engage, and is there any error code or alarm shown on the screen?',
            nextNodeId: 'n2-check-alarm',
            isBestPractice: true,
          },
          {
            labelZh: '直接判定电机烧毁，让客户走保修换新电机。',
            labelEn: 'Assume the motor is burned out and start a warranty replacement immediately.',
            nextNodeId: 'n2-wrong-warranty',
          },
        ],
      },
      'n2-wrong-warranty': {
        id: 'n2-wrong-warranty',
        questionZh: '切忌不看报错码和供电就直接换件！很多时候只是保险丝烧了、接头松了、或者车速/标定未满足启用条件。',
        questionEn: 'Never jump straight to hardware replacement before checking alarms and power! Often it is a blown fuse, loose plug, or an interlock condition.',
        customerReplyZh: '经销商：“换新件寄到巴西要一周呢，我们先查一下是不是线或者保险丝的问题吧？”',
        customerReplyEn: 'Dealer: "Shipping a replacement to Brazil takes a week—can we check the alarm, wiring, or fuse first?"',
        hintZh: '远程 FAE 的核心价值就是避免误判换件，先读报错码和听电机响应。',
        options: [
          {
            labelZh: '马上改问：屏幕上有没有报错码，按启用时电机是否有声音？',
            labelEn: 'Ask right away: Is there any error code on screen, and does the motor make any sound?',
            nextNodeId: 'n2-check-alarm',
            isBestPractice: true,
          },
        ],
      },
      'n2-check-alarm': {
        id: 'n2-check-alarm',
        questionZh: '客户反馈：屏幕弹出 "Motor Disconnected / Communication Lost"，且电机完全无声。下一步查什么？',
        questionEn: 'The dealer reads the alarm: "Motor Disconnected / Communication Lost", and the motor is completely silent. What next?',
        customerReplyZh: '经销商：“屏幕上方跳出一行红字：Motor Communication Lost，方向盘电机完全没声音，指示灯也没亮。”',
        customerReplyEn: 'Dealer: "Yes, a red banner says Motor Communication Lost. The motor is silent and its LED is off."',
        hintZh: '电机失联 + 指示灯不亮 = 大概率供电断开（保险丝熔断、主线束接头松脱或电瓶接触不良）。',
        options: [
          {
            labelZh: '请客户先熄火，检查电机供电保险丝（fuse）是否熔断，并拔插锁紧主线束与电机接头（connector）。',
            labelEn: 'Have them turn off the engine, inspect the inline fuse on the power cable, and unplug/re-seat the motor connector until locked.',
            nextNodeId: 'n3-power-connector',
            isBestPractice: true,
          },
          {
            labelZh: '让客户把手动接管阈值（Manual Override）调高。',
            labelEn: 'Ask them to raise the manual override threshold in settings.',
            nextNodeId: 'n3-wrong-override',
          },
        ],
      },
      'n3-wrong-override': {
        id: 'n3-wrong-override',
        questionZh: '注意！“手动接管阈值太低”的表现是能短暂启用但颠簸一下就退出；现在电机指示灯都不亮且报失联，明显是供电/通信链路断了！',
        questionEn: 'Notice the difference: low override threshold engages briefly then drops on bumps. Here the motor LED is off with Communication Lost—it is a power/harness issue!',
        customerReplyZh: '经销商：“电机灯都没亮，进软件设置好像也改不了通信问题吧？”',
        customerReplyEn: 'Dealer: "The motor LED is completely dark—changing override settings won\'t bring power back, right?"',
        hintZh: '先区分“无电失联”和“有电但秒退”。指示灯灭必查供电、保险丝与接头。',
        options: [
          {
            labelZh: '立刻指导熄火检查供电保险丝、电源线与电机主接头。',
            labelEn: 'Guide them to power down and inspect the inline fuse, power cable, and motor harness connector.',
            nextNodeId: 'n3-power-connector',
            isBestPractice: true,
          },
        ],
      },
      'n3-power-connector': {
        id: 'n3-power-connector',
        questionZh: '客户检查发现：方向盘柱下方电机接头没有拧到位锁定，田间震动松开了，保险丝完好。重新插紧锁死后恢复正常！',
        questionEn: 'The dealer inspects under the steering column: the inline fuse is fine, but the motor connector was never fully locked and vibrated loose!',
        customerReplyZh: '经销商：“找到了！电机插头卡扣没拧紧，刚才一碰就掉出来了。重新插到底锁死后，指示灯亮了，现在启用非常顺滑！”',
        customerReplyEn: 'Dealer: "Got it! The locking collar on the motor plug wasn\'t turned all the way and vibrated loose. Plugged and locked it—LED is green and autosteer engages smoothly!"',
        isResolution: true,
        resolutionSummaryZh:
          '根因定位：电机主接头未锁紧，作业震动造成接触不良失联。标准排障路径：听声音看灯 → 读报错码 → 熄火查保险丝与电源线 → 拔插并锁紧线束接头（若供电正常却频繁退出，再排查人工接管阈值与标定）。',
        resolutionSummaryEn:
          'Root Cause: An unlocked motor connector vibrated loose, causing power/CAN loss. Best Practice: Check motor sound & LED -> read error code -> power off to check fuse & power cable -> re-seat and lock harness connectors (if powered but dropping out, check override threshold).',
      },
    },
  },

  // ==================== 案例 5：显示屏不开机或死机 ====================
  {
    id: 'display-freeze',
    titleZh: '显示屏不开机或作业中死机',
    titleEn: 'Display Won\'t Power On or Freezes',
    symptomZh: '美国经销商来电：农户反馈昨天作业还好好的，今天一早启动拖拉机，显示终端要么黑屏不开机，要么卡在启动画面不动。',
    symptomEn: 'A US dealer calls: Everything worked yesterday, but this morning the display either stays black or freezes mid-boot.',
    difficulty: 'easy',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        questionZh: '面对“黑屏或卡死”，先区分是完全没电还是系统卡死，第一步怎么问？',
        questionEn: 'To separate a dead power supply from a frozen OS, what should you ask first?',
        customerReplyZh: '经销商：“我人在车间里看着这台车，按电源键屏幕没有任何反应，或者亮一下又黑了。”',
        customerReplyEn: 'Dealer: "I\'m standing by the tractor—pressing the power button gives no response, or the backlight flickers once."',
        hintZh: '优先确认：有没有电源指示灯亮？电源线直连电瓶和点火线（ACC）是否有 12V 电压？并尝试完整断电重启。',
        options: [
          {
            labelZh: '先看电源指示灯是否亮起；如完全无电，用万用表测电源线、保险丝和点火线（Ignition Wire）电压；如亮屏卡死则做 30 秒断电重启（Power Cycle）。',
            labelEn: 'Check if any power LED is on; if dead, measure voltage on the power cable, fuse, and ignition wire with a multimeter; if frozen on screen, do a 30-second power cycle.',
            nextNodeId: 'n2-power-check',
            isBestPractice: true,
          },
          {
            labelZh: '让客户直接在线刷最新固件。',
            labelEn: 'Tell them to flash the latest firmware over the air immediately.',
            nextNodeId: 'n2-wrong-ota',
          },
        ],
      },
      'n2-wrong-ota': {
        id: 'n2-wrong-ota',
        questionZh: '供电不稳定或不开机时绝不能尝试刷固件，升级中途掉电会把平板彻底变砖！',
        questionEn: 'Never attempt a firmware update on unstable power—losing power mid-flash can brick the terminal!',
        customerReplyZh: '经销商：“它连系统都进不去呀，没法点升级，而且我担心电瓶电压不稳。”',
        customerReplyEn: 'Dealer: "It won\'t even boot into the OS, and I\'m worried the power supply is unstable."',
        hintZh: '供电稳定性永远排在软件操作之前。',
        options: [
          {
            labelZh: '先查电源线、电瓶保险丝与点火线（ACC）电压，确认供电稳定后再做完整断电重启。',
            labelEn: 'Measure power cable, fuse, and ignition wire voltage first, then perform a clean power cycle.',
            nextNodeId: 'n2-power-check',
            isBestPractice: true,
          },
        ],
      },
      'n2-power-check': {
        id: 'n2-power-check',
        questionZh: '测得主电源线 12.6V 正常，但钥匙拧到 ON 时点火线（ACC）只有 0V；或者重启后偶发卡屏。接下来怎么处置？',
        questionEn: 'Main power reads 12.6V, yet the ignition wire reads 0V with key ON (or the unit boots only to freeze on an old firmware). What next?',
        customerReplyZh: '经销商：“抓到了！主电线 12.6V，但取电的驾驶室点烟器保险丝烧了，导致点火线没信号！换掉保险丝后亮屏了，但之前偶尔在田里会卡屏。”',
        customerReplyEn: 'Dealer: "Aha! Main battery line is 12.6V, but the cab accessory fuse feeding the ignition wire was blown! Now it boots—though the farmer said it froze twice last week."',
        hintZh: '电源排查完毕后，针对“偶发卡屏”应检查固件版本、散热环境并导出日志。',
        options: [
          {
            labelZh: '请客户核对“About”页面固件版本、确认平板未在烈日下过热，导出日志文件发邮件留档，必要时在稳定供电下升级到最新稳定版。',
            labelEn: 'Check the firmware version on "About", ensure the tablet is not overheating in direct sun, export the log file for review, and update to the latest stable firmware on clean power.',
            nextNodeId: 'n3-res-display',
            isBestPractice: true,
          },
          {
            labelZh: '告诉客户既然开机了就不用管偶发死机了，直接挂电话。',
            labelEn: 'Tell them since it powered on now, ignore the past freezes and close the ticket.',
            nextNodeId: 'n2-wrong-ignore',
          },
        ],
      },
      'n2-wrong-ignore': {
        id: 'n2-wrong-ignore',
        questionZh: '留下隐患很快会产生二次客诉！花 1 分钟核对版本号并拿一份日志，能把问题彻底闭环。',
        questionEn: 'Ignoring intermittent freezes leads to repeat field failures! Taking 1 minute to check firmware and grab logs closes the loop properly.',
        customerReplyZh: '经销商：“农户明天就要抢收播种了，能不能顺便帮我看下版本是不是太老了？”',
        customerReplyEn: 'Dealer: "The farmer is planting tomorrow—could we also verify if the software version is outdated?"',
        hintZh: '专业 FAE 解决完当前表象后，会顺手检查固件版本并提醒预防措施。',
        options: [
          {
            labelZh: '查看软件版本并指导导出日志，确认散热良好并在稳定电源下升级稳定版本。',
            labelEn: 'Check software version, export logs, verify ventilation, and update firmware on stable power.',
            nextNodeId: 'n3-res-display',
            isBestPractice: true,
          },
        ],
      },
      'n3-res-display': {
        id: 'n3-res-display',
        questionZh: '完美闭环！更换点火线保险丝解决了不开机，同时确认旧版软件存在大田块内存泄漏，升级稳定版并验证重启正常。',
        questionEn: 'Case closed cleanly! Replacing the blown ignition fuse fixed the no-boot issue, and updating old firmware resolved the intermittent freeze.',
        customerReplyZh: '经销商：“太感谢了！点火保险丝换完开机秒进，升级到最新版本后加载大田块也很流畅。”',
        customerReplyEn: 'Dealer: "Thank you so much! Replacing the ignition fuse fixed boot-up, and the new firmware loads large fields smoothly."',
        isResolution: true,
        resolutionSummaryZh:
          '根因定位：驾驶室 ACC 点火回路保险丝熔断导致无法唤醒开机，旧版本固件叠加高温引发偶发卡顿。标准排障路径：分清无电与死机 → 测主电源/保险丝/点火线 → 断电重启 → 查版本、查过热、导日志并按需升级。',
        resolutionSummaryEn:
          'Root Cause: A blown cab ignition (ACC) fuse prevented wake-up, while outdated firmware caused occasional freezes. Best Practice: Separate power loss from OS freeze -> test main power, fuse & ignition wire -> power cycle -> check firmware, overheating & logs.',
      },
    },
  },

  // ==================== 案例 6：固件升级后出现异常 ====================
  {
    id: 'firmware-issue',
    titleZh: '固件升级后出现异常',
    titleEn: 'Issues After Firmware Update',
    symptomZh: '英国经销商紧急来电：昨天把显示终端升级到最新软件后，今天一早开机提示模块不兼容，且原本好好的轮角传感器读数异常。',
    symptomEn: 'A UK dealer calls urgently: After updating the display software yesterday, today it warns of module incompatibility and the WAS readings act erratically.',
    difficulty: 'hard',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        questionZh: '“升级之前一切正常，升级之后出异常”——你的第一判断和第一步提问是什么？',
        questionEn: '"It worked fine before the update, and broke right after"—what is your first hypothesis and question?',
        customerReplyZh: '经销商：“昨天下午我手快只点了平板 App 升级，今天一早去客户地里就报错了，客户急着打药呢！”',
        customerReplyEn: 'Dealer: "Yesterday I updated the display app quickly, and this morning at the farm it threw warnings—the grower needs to spray today!"',
        hintZh: '大概率是“显示终端软件版本”与“底层接收机/电机/IMU 固件版本”不配套，或者升级时部分子模块未同步升级。',
        options: [
          {
            labelZh: '请对方打开“About / Firmware Version”页面拍照或念出显示终端、接收机、电机与 IMU 各自的版本号，核对版本配套表。',
            labelEn: 'Ask them to open the "About / Firmware" page and share the version numbers of the display, receiver, motor, and IMU to check version compatibility.',
            nextNodeId: 'n2-versions',
            isBestPractice: true,
          },
          {
            labelZh: '让客户把轮角传感器拆下来更换新传感器。',
            labelEn: 'Ask them to remove and replace the wheel angle sensor hardware.',
            nextNodeId: 'n2-wrong-hw',
          },
        ],
      },
      'n2-wrong-hw': {
        id: 'n2-wrong-hw',
        questionZh: '逻辑冲突！硬件昨天还好好的，唯独做了一次软件升级就异常，99% 是版本不匹配或升级后参数重置，绝不是硬件刚好巧合坏掉。',
        questionEn: 'Check the timeline! Hardware was healthy yesterday and only changed after a software update—99% chance it is version mismatch or reset settings, not dead hardware.',
        customerReplyZh: '经销商：“昨天升级前轮角传感器读数准得很呢，会不会是新版软件和旧电机固件不兼容？”',
        customerReplyEn: 'Dealer: "The WAS read perfectly right before the update—could the new display software conflict with older module firmware?"',
        hintZh: '记住场景 3 的金句："Did you change anything before it happened?" 变化点就是突破口。',
        options: [
          {
            labelZh: '同意客户判断，立刻核对“About”页面中平板与所有子模块的固件版本号。',
            labelEn: 'Agree and check all module firmware versions on the "About" page immediately.',
            nextNodeId: 'n2-versions',
            isBestPractice: true,
          },
        ],
      },
      'n2-versions': {
        id: 'n2-versions',
        questionZh: '截图显示：平板是最新 v3.5，但电机和 IMU 还停留在旧版 v2.8！同时客户急着今天下午下地喷药。你给什么方案？',
        questionEn: 'Screenshot confirms: Display is on v3.5, while motor and IMU are still on old v2.8! The farmer urgently needs to spray this afternoon. What is your plan?',
        customerReplyZh: '经销商：“确实！平板是 v3.5，电机和 IMU 还是 v2.8。我现在在田边只有 4G 信号，我该怎么处理最稳妥？”',
        customerReplyEn: 'Dealer: "Indeed! Display is v3.5 while motor and IMU are v2.8. I only have 4G here at the field—what is the safest way to fix this?"',
        hintZh: '按官方手册配套升级底层子模块（确保不断电）或安全回退至上一个稳定版本，并在升级后复核车辆参数与标定。',
        options: [
          {
            labelZh: '先导出当前日志并备份参数；按手册同步将电机/IMU 固件升级至与 v3.5 配套版本（强调全程 10 分钟切勿断电），若田间网络不稳则先安全回退至稳定版本应急，完成后复核标定。',
            labelEn: 'Export logs & back up profiles first; sync-update motor/IMU firmware to match v3.5 (warn not to cut power for ~10 min), or roll back safely to the last stable version if field network is weak, then verify calibration.',
            nextNodeId: 'n3-sync',
            isBestPractice: true,
          },
          {
            labelZh: '让客户一边开着拖拉机作业，一边在后台悄悄升级电机固件。',
            labelEn: 'Tell them to keep driving and spraying while updating motor firmware in the background.',
            nextNodeId: 'n3-wrong-drive',
          },
        ],
      },
      'n3-wrong-drive': {
        id: 'n3-wrong-drive',
        questionZh: '严重安全红线！升级转向电机或底层固件时车辆必须静止停放，严禁行驶中刷写固件，也严禁途中断电。',
        questionEn: 'Major safety red line! The tractor must be parked safely during any firmware update—never flash motor firmware while driving or risk power loss.',
        customerReplyZh: '经销商：“等等，作业中途刷电机固件太危险了吧！万一方向盘锁死怎么办？”',
        customerReplyEn: 'Dealer: "Hold on, flashing motor firmware while moving sounds super dangerous! What if steering locks up?"',
        hintZh: '海外现场和远程支持中，安全规范永远第一：停车挂 Park、保持稳定供电、升级期间不断电。',
        options: [
          {
            labelZh: '强调安全：请先将拖拉机停稳挂驻车档、保持稳定供电，再按手册配套升级子模块（或回退稳定版）并复核标定。',
            labelEn: 'Prioritize safety: park the tractor securely on stable power, sync-update module firmware (or roll back per manual), and verify calibration.',
            nextNodeId: 'n3-sync',
            isBestPractice: true,
          },
        ],
      },
      'n3-sync': {
        id: 'n3-sync',
        questionZh: '客户在静止稳定供电下完成了电机与 IMU 配套固件更新，断电重启并复核轮角零点后报警彻底消失！',
        questionEn: 'Parked safely on clean power, the dealer synced motor & IMU firmware, power-cycled, and verified the WAS zero point—all alarms are gone!',
        customerReplyZh: '经销商：“配套固件 8 分钟升完了，重启后版本全部对齐，报错消失，轮角读数也丝滑准确！下午喷药不耽误了！”',
        customerReplyEn: 'Dealer: "Synced in 8 minutes! After a power cycle, all versions match, the warning is gone, and WAS reads smoothly. Ready to spray!"',
        isResolution: true,
        resolutionSummaryZh:
          '根因定位：仅升级显示终端软件未同步升级电机/IMU 固件导致版本不匹配。标准排障路径：核对全模块版本号 → 备份参数与导日志 → 停车不断电配套升级子模块（或按手册回退稳定版）→ 断电重启并复核关键标定；若仍有未知 Bug 则带日志升级研发。',
        resolutionSummaryEn:
          'Root Cause: Updating only the display app left motor/IMU firmware mismatched. Best Practice: Audit all module versions -> back up profiles & logs -> park safely and sync-update submodules without cutting power (or roll back per manual) -> power cycle & verify calibration; escalate logs to R&D if a bug persists.',
      },
    },
  },
];
