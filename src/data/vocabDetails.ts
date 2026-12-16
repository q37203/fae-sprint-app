import type { VocabExplanation } from '../types';

export const VOCAB_DETAILS: Record<string, VocabExplanation> = {
  // ==================== A 组：系统部件（a-01 ~ a-20） ====================
  'a-01': {
    whatIsItZh: '给普通老式拖拉机后装的“自动驾驶外挂套装”，类似给传统汽车加装车道保持硬件包，包含电动方向盘、平板电脑、卫星天线、传感器和线束。',
    purposeZh: '让拖拉机在田里不用人扶方向盘，按厘米级精度的导航线笔直自动驾驶，大幅减轻农忙期连续 12 小时开车的疲劳，并省下种子、化肥和农药。',
    whereOrWhenZh: '整套后装在拖拉机的驾驶室、车顶与前桥上，3–4 小时就能装完，是丰疆智能（FJDynamics AT2）出海最核心的主力产品。',
    faeTipZh: '不同品牌和年份的拖拉机需要配套不同的花键套（spline）和支架，发货或上门安装前务必先确认拖拉机品牌、型号和生产年份。',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '整套农机自动驾驶改装套件全家福：电动方向盘、控制平板、GNSS 天线、IMU、轮角传感器与线束一应俱全。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '装车后在驾驶室内的工作视角：平板实时显示绿田导航线与厘米级偏差，接管直线行驶。',
      },
      {
        image: 'guidance-lines-field.webp',
        captionZh: '装上套件后的实际田间效果：拖拉机自动沿平行直线、曲线或圆形路径精准作业。',
      },
    ],
  },
  'a-02': {
    whatIsItZh: '把拖拉机原装纯机械方向盘拆下来，换成自带高扭矩直流无刷电机的新方向盘总成。',
    purposeZh: '充当整套系统的“手”：接收控制平板算出来的转向指令，直接转动转向柱控制前轮，实现自动对准导航线。',
    whereOrWhenZh: '安装在驾驶室原方向盘的转向柱顶端，底座通过防旋转支架卡紧在仪表台立柱上，开机启用自动驾驶时就开始工作。',
    faeTipZh: '一定要确认防旋转固定销顶死不晃动，否则电机空转不带轮子；另外向客户演示时要强调：任何时候手抓方向盘用力一拧就能立刻人工接管。',
    visuals: [
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '电动方向盘实景特写：盘心下方集成高扭矩伺服电机，直接套在原车转向柱上。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '电机总成在整套改装套件中的位置与配套防旋转支架、供电线束关系。',
      },
    ],
  },
  'a-03': {
    whatIsItZh: '一台加固防水防尘的安卓工业平板电脑，类似车载中控大屏 + 导航仪的结合体。',
    purposeZh: '充当自动驾驶系统的“大脑”和人机交互界面：机手在上面建田块、画导航线、看 RTK 定位精度，平板在后台算偏差并给电机发转向命令。',
    whereOrWhenZh: '用可调球头支架固定在驾驶室右侧 A 柱或扶手旁，方便机手一边看前方田地、一边顺手触屏操作。',
    faeTipZh: '电话排障开场必问“About（关于）”页面的软件版本号和设备序列号（SN）；夏季烈日下避免让平板紧贴前挡风玻璃暴晒，以防过热保护。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '驾驶室控制平板运行画面：清晰展示 RTK 固定解绿标、导航线位置与实时横向偏差条。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '售后排查时常通过该平板查看故障码、核对固件版本或插 U 盘导出日志文件。',
      },
    ],
  },
  'a-04': {
    whatIsItZh: '专门接收天上多国导航卫星并做高精度解算的工业级定位主板/主机，相当于超级增强版的车载 GPS 模块。',
    purposeZh: '把普通卫星信号和 RTK 差分改正数融合计算，实时输出误差仅 2.5 厘米的拖拉机三维坐标给控制平板。',
    whereOrWhenZh: '常见形态为与车顶蘑菇头天线一体化的“智能接收机”，直接装在驾驶室车顶正中央，少数机型单独装在驾驶室内再外接天线。',
    faeTipZh: '如果平板显示定位状态一直卡在 Single 或搜不到星，优先查接收机固件版本、供电指示灯以及车顶射频接头有没有进水氧化。',
    visuals: [
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '装在驾驶室车顶正中央的 GNSS 卫星接收机实景，确保 360° 无金属遮挡接收卫星信号。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '卫星接收机同时汇聚太空卫星信号与地面 RTK 差分改正数，输出厘米级坐标。',
      },
    ],
  },
  'a-05': {
    whatIsItZh: '用来收发无线电波的“耳朵”，在农机套装里通常包含车顶白色的 GNSS 卫星天线、4G 通信天线以及 UHF 数传电台鞭状天线。',
    purposeZh: '捕获微弱的卫星载波信号、手机基站 4G 信号或本地基准站电台信号，直接决定了定位稳不稳、会不会在田边掉星。',
    whereOrWhenZh: 'GNSS 主天线必须装在驾驶室顶部最高且居中的金属底板上；4G 与电台小天线同样装在车顶外侧，远离驾驶室铁皮屏蔽。',
    faeTipZh: '千万别把天线装在警示灯、排气筒旁边或车顶凹槽里，金属反射（多路径效应）会让精度大幅恶化；拧射频接头时切忌过度用钳子拧断内针。',
    visuals: [
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '车顶居中的卫星天线安装示范：位于整车最高处，四周开阔无遮挡。',
      },
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '地面便携基准站顶部同样配有 GNSS 天线与竖直 UHF 电台发射天线。',
      },
    ],
  },
  'a-06': {
    whatIsItZh: '用金属钢板、U 型卡箍或强力吸盘做成的各种固定铁架子，用来把平板、天线、传感器和电机牢牢锁在拖拉机上。',
    purposeZh: '抵抗农田剧烈颠簸和发动机高频震动，保证天线不位移、平板不晃眼、轮角传感器连杆不松脱。',
    whereOrWhenZh: '遍布整车 4 个关键点：驾驶室车顶（天线支架）、仪表台立柱（电机防转支架）、侧柱（平板球头支架）和前桥（轮角支架）。',
    faeTipZh: '拖拉机作业几周后震动极大，如果客户反馈突然画龙或定位莫名偏移，让现场技师用手摇一摇所有安装支架，螺栓松动是极常见的机械隐患。',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '套装内配套的多种金属安装支架、紧固螺栓与球头固定座全览。',
      },
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '前桥轮角传感器的金属安装支架特写：必须刚性固定在车桥非转动部件上。',
      },
    ],
  },
  'a-07': {
    whatIsItZh: '装在拖拉机前轮转向关节上的“角度计”，工作原理类似软件硬件里的旋转编码器或电位计。',
    purposeZh: '以毫秒级速度告诉控制平板“前轮现在向左还是向右偏了多少度”，让系统能像老司机一样细腻微调方向，避免转向过度画龙。',
    whereOrWhenZh: '安装在拖拉机前桥转向节（主销）附近，一端固定在车桥上，另一端通过小连杆跟随转向轮摆动。',
    faeTipZh: '前桥贴近泥土和秸秆，极易被树枝挂弯连杆或被泥水泡坏接头；排障时让客户左右打死方向盘，看屏幕里的轮角数值是否平滑单调变化。',
    visuals: [
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '前桥转向节上的轮角传感器（WAS）与机械连杆实景，实时检测前轮偏转角。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '轮角传感器作为闭环反馈核心部件，经专用防水线束回传角度信号至控制终端。',
      },
    ],
  },
  'a-08': {
    whatIsItZh: '内置陀螺仪和加速度计的姿态小盒子，就像智能手机里感知横竖屏切换和摇一摇的传感器，但精度和抗震等级高得多。',
    purposeZh: '专门解决“坡地作业不准”的痛点：拖拉机在斜坡上车身歪了，车顶天线会横向歪出去十几厘米，IMU 实时测出倾角并把它折算回轮胎实际接地点。',
    whereOrWhenZh: '有的集成在车顶接收机里，有的作为独立小黑盒水平紧固在驾驶室地板下或车架大梁上，标定时必须严格对齐车头朝向。',
    faeTipZh: '独立 IMU 最怕“装歪了没贴紧”或者“箭头朝向装反了”；另外坡地偏移时，除了重做 IMU 标定，务必同步检查天线高度有没有填错！',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '车架 IMU 惯性测量模块实物特写，需严格按外壳方向箭头水平刚性固定。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: 'IMU 在坡地作业时实时监测横滚（Roll）、俯仰（Pitch）和航向（Yaw）实现地形补偿。',
      },
    ],
  },
  'a-09': {
    whatIsItZh: '把供电线、CAN 总线通信线、传感器信号线全部用波纹管和耐磨外皮捆扎在一起的工业“神经网络”。',
    purposeZh: '把电瓶电力和各传感器的数据可靠地串成一张网，在泥浆、高温、油污和剧烈震动的农田里保证不断电、不丢包。',
    whereOrWhenZh: '沿驾驶室立柱、地板穿线孔一路铺设至电瓶仓、车顶天线和前桥转向节，安装走线时通常用扎带固定。',
    faeTipZh: '布线大忌是紧贴排气管高温区，或在前桥转向拉伸处没留活动余量导致打死方向把线扯断；现场巡检优先顺手摸一遍穿线孔边缘有无磨破皮。',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '工业级防护主线束实物，整合电源供电与 CAN/传感器多路信号传输。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '整套改装套件中各分支线束如何分别连接平板、电机、天线与轮角传感器。',
      },
    ],
  },
  'a-10': {
    whatIsItZh: '线束两端带防水胶圈和旋转卡扣的航空级多针插头，类似工业加强版的网线水晶头或电脑电源接口。',
    purposeZh: '实现模块化快拆快装（换拖拉机移机或更换故障件只需拔插），同时防雨水、灰尘和高压洗车水枪渗入引起短路。',
    whereOrWhenZh: '位于平板背面、转向电机下方、车顶天线底座及前桥轮角传感器等每个硬件交界处。',
    faeTipZh: '“接头没拧卡到位、田间震动松脱”是海外报障电机失联的头号元凶！远程指导一定要说出 "fully plugged in and locked"，并排查内部针脚有无歪斜氧化。',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '多针工业防水接头特写：插合时需对准防呆定位槽并旋紧卡扣锁环。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '现场排障时经常拔开接头检查针脚是否弯曲、进水或存在接触不良。',
      },
    ],
  },
  'a-11': {
    whatIsItZh: '带红（正极）黑（负极）粗铜芯和环形接线鼻子的主供电线，直接从拖拉机 12V/24V 电瓶取电。',
    purposeZh: '为大功率转向电机、显示平板和卫星接收机提供持续稳定的大电流供电，避免偷接驾驶室小电线导致压降重启。',
    whereOrWhenZh: '一端直接拧在拖拉机蓄电池的正负极柱上，另一端汇入主线束给整套自动驾驶系统供电。',
    faeTipZh: '遇到开机黑屏或电机一发力平板就重启，十有八九是安装技师偷懒从驾驶室点烟器取电、或者电瓶桩头锈蚀接触电阻太大；务必指导直连电瓶并测压。',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '主线束中粗红黑电源线与串联保险丝座细节，应直接连接拖拉机电瓶。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '使用万用表测量电瓶及主电源线电压是排查不开机、电机无力的首要动作。',
      },
    ],
  },
  'a-12': {
    whatIsItZh: '一根细控制线（常称 ACC 线），用来感知拖拉机钥匙门有没有拧到通电档，类似电脑主板的开机触发脚。',
    purposeZh: '实现“拧钥匙开机、熄火拔钥匙自动关机”，防止自动驾驶套件夜间忘关而把拖拉机电瓶彻底亏电放空。',
    whereOrWhenZh: '一般并接在拖拉机保险丝盒里“受钥匙开关控制（Key-on 12V）”的供电端子上。',
    faeTipZh: '如果主电源测出来 12.6V 正常但屏幕死活点不亮，立刻让技师测点火线在拧开钥匙时有没有 12V！很多老车点烟器保险丝烧了就会导致点火线没唤醒信号。',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '线束分支中的细点火信号线（ACC），负责随拖拉机钥匙开关联动启停系统。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '钥匙拧到 ON 档后，点火信号触发驾驶室内显示终端自动上电启动。',
      },
    ],
  },
  'a-13': {
    whatIsItZh: '串接在电源正极线里的微型过流保护元件（常见汽车插片式保险丝），电流一旦异常飙升就会自己先熔断。',
    purposeZh: '充当电路的“替死鬼”，当线束磨破短路或接反电源时瞬间断电，保住昂贵的控制平板、接收机和电机不烧毁。',
    whereOrWhenZh: '装在紧挨着电瓶正极的防水保险丝盒内，以及拖拉机原车的驾驶室保险丝面板中。',
    faeTipZh: '碰到“屏幕全黑”或“电机彻底无声无灯”，先让客户拆开保险丝盒对着阳光看金属丝断没断；切忌用铜丝短接或换超大安培保险丝糊弄！',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '主电源线上串联的防水保险丝盒位置，方便故障时快速开盖检查是否熔断。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '现场排障检查供电回路时，核查保险丝通断比拆设备省时十倍。',
      },
    ],
  },
  'a-14': {
    whatIsItZh: '一套收发无线电波的工业“对讲机模块”（常见 410–470MHz UHF 频段），专门传二进制数据而不是传人声。',
    purposeZh: '在没有 4G 手机信号的偏远大农场里，把地面基准站算出的 RTK 差分数据通过无线电广播给周围几公里内的拖拉机。',
    whereOrWhenZh: '一端装在地面基准站主机上负责发射，另一端集成在拖拉机车顶接收机内（或外置盒）负责接收，两者靠鞭状天线无线对接。',
    faeTipZh: '电台收不到差分 90% 是配置没对齐：频率、信道号、空中波特率（air baud rate）和传输协议必须四项全一致；另外海外多国对 UHF 发射频段和功率有法规限制。',
    visuals: [
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '田边基准站挂载的数传电台与天线，持续向作业区广播无线差分信号。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '无手机信号农场里，本地基站经 UHF 数传电台直连拖拉机接收机的信号链路。',
      },
    ],
  },
  'a-15': {
    whatIsItZh: '一台固定架在田边空地上、纹丝不动的参考定位站，相当于整片农场的“坐标定海神针”。',
    purposeZh: '因为它自己的位置绝对不动，就能实时算出来此刻天上卫星信号漂移了多少厘米，再把这份“纠偏补丁”发给田里跑动的拖拉机，实现 2.5cm 精度。',
    whereOrWhenZh: '常见于手机信号差的澳洲、巴西、东欧大农场：可以临时架在田头空地上，也可以永久固定在农场主粮仓楼顶。',
    faeTipZh: '如果客户说昨天画好的 AB 线今天一开机整体偏了半米，第一句就问：“基准站是不是被挪动过位置或者没放回原标定点？”移动基站不重新校准坐标会导致全田轨迹偏移。',
    visuals: [
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '便携式 RTK 基准站架设实景：选在农场周边视野开阔无遮挡的高处。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '基准站与拖拉机同时观测同一批卫星，通过实时差分抵消大气与星历误差。',
      },
    ],
  },
  'a-16': {
    whatIsItZh: '用来把便携式 RTK 基准站稳稳支在地面上的重型三脚测量支架，和工地测绘全站仪用的脚架一样。',
    purposeZh: '让基准站天线抬高到远离地面反射干扰的高度，并在整天大风作业中保持纹丝不动、水平居中。',
    whereOrWhenZh: '每次使用移动基准站前，支在田埂开阔平坦、远离树林和高压线的位置，架好后把三只脚深深踩进土里固定。',
    faeTipZh: '提醒海外农户千万别把三脚架支在松软泥地里或田头转弯路边，大风吹歪甚至被农具挂倒，都会导致全农场拖拉机瞬间失准或跳出固定解。',
    visuals: [
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '支在田边的测量级三脚架：支撑基准站主机并确保全天作业期间不晃动不移位。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '稳定的三脚架底座是基准站输出连续高精度差分改正数的物理前提。',
      },
    ],
  },
  'a-17': {
    whatIsItZh: '和插在手机里的流量电话卡完全一样，负责给农机平板提供移动蜂窝数据上网能力。',
    purposeZh: '让拖拉机通过 4G 网络接入云端 NTRIP 服务器获取网络 RTK 差分数据，同时也用于在线固件更新和 FAE 远程协助。',
    whereOrWhenZh: '插入显示终端侧面防水盖下的卡槽，或者插在接收机自带的 4G 卡槽中。',
    faeTipZh: '海外客户常见两大坑：① 当地运营商的 SIM 卡默认带 PIN 码锁，插到平板里没输 PIN 码就死活连不上网；② 物联网卡流量耗尽欠费。排查时先让客户用平板浏览器试开网页。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '显示终端插入激活流量的 SIM 卡后，顶部状态栏会显示 4G 信号并连入网络 RTK。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '依托 SIM 卡的移动数据链路，拖拉机无需自建基站即可实时拉取 NTRIP 差分流。',
      },
    ],
  },
  'a-18': {
    whatIsItZh: '内置在显示终端或接收机主板里的蜂窝通信芯片模块，相当于一台装在农机里的 4G 无线网卡。',
    purposeZh: '读取 SIM 卡并拨号连接当地运营商基站，维持拖拉机在田间作业时低延迟的互联网数据通道。',
    whereOrWhenZh: '集成在显示终端或车顶接收机内部，外接一根 4G 吸盘天线增强偏远农村的弱信号接收能力。',
    faeTipZh: '欧美澳不同地区的 4G 频段不同（如北美、欧洲、澳洲版本差异），发往海外的硬件必须核对对应区域的 4G 模块版本，否则插当地卡会搜不到网或频频掉线。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '4G 通信模块打通云端 CORS/NTRIP 服务器与田间拖拉机之间的网络通道。',
      },
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '外置 4G 天线通常配合车顶模块布设，以在偏远农田获得更稳定的移动信号。',
      },
    ],
  },
  'a-19': {
    whatIsItZh: '现代农场的绝对主力动力车头，本身不直接播种打药，而是像“万能移动引擎”，屁股后面挂什么农具就能干什么农活。',
    purposeZh: '牵引犁、耙、播种机、喷雾机等各种农具下地，也是自动驾驶改装套件安装量最大、覆盖型号最杂的宿主车辆。',
    whereOrWhenZh: '海外常见大牌有 John Deere（绿）、Case IH（红）、New Holland（蓝）、Fendt、Claas、Massey Ferguson 等，遍布耕、种、管、收前三个环节。',
    faeTipZh: '每接一个新工单必问清楚拖拉机品牌、具体系列型号（例如 John Deere 6155M）和转向方式，因为不同车型的轴距、方向盘花键和转向阻尼差别极大。',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '常见拖拉机三大底盘构型（前轮转向、铰接式、履带式）及其关键尺寸标注。',
      },
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '拖拉机牵引各类农具协同作业，是海外精准农业自动驾驶的核心载体。',
      },
    ],
  },
  'a-20': {
    whatIsItZh: '体型庞大的专用收割机器，把割穗、脱粒、清选和粮仓暂存全部集成在一台车上，一次开过去就把粮食收进仓里。',
    purposeZh: '在秋收抢收季节争分夺秒收割小麦、玉米、大豆等作物；装上自动驾驶后割台能始终保持满幅贴边收割，不漏穗不浪费效率。',
    whereOrWhenZh: '集中在夏收与秋收窗口期高强度运转，注意大多数联合收割机是“后轮转向（rear-wheel steer）”，和前轮转向拖拉机正相反！',
    faeTipZh: '给收割机做安装和参数设置时千万别选错车型！它的转向轮在后桥、割台宽度（working width）往往高达 6–12 米，且车顶天线前移位置测量方法要严格按手册来。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '联合收割机与拖拉机农具作业场景对比：宽幅割台极度依赖厘米级贴边导航。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '同一套自动驾驶改装套件可通过更换车型配置适配拖拉机与联合收割机。',
      },
    ],
  },

  // ==================== B 组：定位与信号（b-01 ~ b-17） ====================
  'b-01': {
    whatIsItZh: '天上正在服役的四大全球卫星导航星座：美国 GPS、中国北斗（BeiDou）、俄罗斯 GLONASS、欧洲伽利略（Galileo）。',
    purposeZh: '农机接收机同时锁定这四大星系的几十颗卫星，即使在树边或丘陵遮挡半边天，也能搜到足够多的卫星保证快速固定解。',
    whereOrWhenZh: '在控制平板的“GNSS 卫星星图/状态页”里，你能看到每个星系分别追踪到了多少颗卫星以及信号信噪比。',
    faeTipZh: '排查无固定解时，如果发现客户只勾选了单 GPS 星系，记得引导开启全星系（GPS+BDS+GLO+GAL）；另外注意某些老旧欧美 CORS 挂载点仅播发 GPS+GLO，要匹配对应多星 RTCM3 挂载点。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '四大全球导航星系同时向地面基准站与拖拉机接收机播发多频定位信号。',
      },
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '车顶宽频 GNSS 天线负责同步捕获多星系微弱卫星信号，提升遮挡环境可用性。',
      },
    ],
  },
  'b-02': {
    whatIsItZh: 'Real-Time Kinematic（实时动态差分定位），一套把普通 GPS 2–3 米大误差瞬间压缩到 ±2.5 厘米的高精定位技术。',
    purposeZh: '没有 RTK，手机级 GPS 在田里会飘出两三米，根本没法精准播种；有了 RTK，拖拉机今年种下的垄沟，明年都能一厘米不差地再走一遍。',
    whereOrWhenZh: '只要拖拉机从事精量播种、起垄、中耕除草、喷药等高精度农活，就必须开启 RTK 并等它收敛到固定解。',
    faeTipZh: '向不懂技术的经销商或农户解释 RTK 时，用一句大白话就够了：它需要“天上的卫星 + 地面的已知参照物（基站/网络）”两头配合做减法纠偏。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: 'RTK 实时动态差分核心原理：基准站/网络实时消除大气与轨道误差，精度达 ±2.5 cm。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '有无 RTK 厘米级精度的作业差距：开启 RTK 可彻底杜绝行间漏播与大面积重叠。',
      },
    ],
  },
  'b-03': {
    whatIsItZh: '基准站或 NTRIP 网络每隔 1 秒钟发给拖拉机的“实时纠偏数据包”（行业标准格式叫 RTCM3）。',
    purposeZh: '告诉拖拉机接收机：“此刻大气电离层让卫星信号往东北偏了 1.83 米，快扣掉它！”接收机减掉这份误差就得到了厘米级位置。',
    whereOrWhenZh: '通过 4G 网络或 UHF 电台持续不断流向车顶接收机；在状态页上可以看到差分数据字节流在跳动。',
    faeTipZh: '如果状态一直是 Single（单点解），本质就是“差分改正数根本没流进接收机”，此时别纠结天上有几颗卫星，全力查 4G/NTRIP 或电台链路！',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '差分改正数经由本地电台或 4G 云端服务器，每秒持续推送至拖拉机接收机。',
      },
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '本地便携式基准站是无网络农田里生成并广播差分信号的数据源头。',
      },
    ],
  },
  'b-04': {
    whatIsItZh: '运行在互联网上的网络 RTK 差分数据分发服务器，对软件背景来说就是一个专门推送 RTCM 实时流的流媒体服务器（IP + 端口）。',
    purposeZh: '把一个国家或地区几百座固定 CORS 基站的差分数据集中托管上网，农户买个账号就能用 4G 直接连，省去自己扛三脚架架基站的麻烦。',
    whereOrWhenZh: '在显示终端的“RTK 设置 → 网络 RTK（NTRIP）”页面中，填入运营商提供的服务器域名或 IP 地址。',
    faeTipZh: '海外电话核对 Caster 地址时，最容易出拼写错误（比如字母 O 和数字 0、末尾多敲空格），让客户拍张配置页照片发过来核对比口头拼字母快得多。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: 'NTRIP Caster 位于云端核心，把各地固定基站的差分流按需分发给田间农机。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '在控制平板的网络 RTK 设置页填入 Caster 地址、端口与账号即可建立连接。',
      },
    ],
  },
  'b-05': {
    whatIsItZh: 'Port 是服务器的网络端口号（常见 2101、8001 等）；Mountpoint（挂载点）类似服务器上不同的“频道名/API 路径”，决定给你推哪种格式的差分流。',
    purposeZh: '通过端口号连上服务器后，必须选对支持多星系（如 RTCM3.2 / VRS / MSM）的挂载点，接收机才能听懂并迅速算出固定解。',
    whereOrWhenZh: '紧接在 NTRIP Caster 地址下方配置；正常填好 IP 和端口后点“获取挂载点列表（Get List）”，能刷出列表就证明网络通了。',
    faeTipZh: '挂载点名称严格区分大小写！强烈建议引导客户点“获取列表”直接点选，而不要手敲；如果点获取列表超时，先查端口和 4G 防火墙/流量。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '通过指定端口连入 NTRIP 服务器并订阅正确挂载点（如 RTCM3），差分流即开始下发。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '远程或现场排查无固定解时，核对端口与挂载点格式是核心必查项。',
      },
    ],
  },
  'b-06': {
    whatIsItZh: 'RTK 定位的“满血通关状态”（通常显示绿色），代表接收机已经完美解算出厘米级（±2.5 cm）绝对位置。',
    purposeZh: '只有达到 RTK Fix，自动驾驶系统才允许或建议启用高精度直线/播种作业，保证行距一致、不重不漏。',
    whereOrWhenZh: '显示终端主界面顶部状态栏最醒目的位置；在开阔地接入正常差分后，通常 10–30 秒内就会从 Single → Float → Fix。',
    faeTipZh: '给海外经销商培训时反复强调“绿灯哲学”：看到绿色 RTK Fix 且差分龄期 1–2 秒才下地播种，别在 Float 状态下凑合开工。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '显示终端顶部亮起绿色 RTK Fix 徽标，表示定位已收敛至厘米级、可随时启用自动驾驶。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '卫星信号良好 + 低延迟差分链路正常，才能稳定锁定并维持 RTK 固定解。',
      },
    ],
  },
  'b-07': {
    whatIsItZh: 'RTK 的“半收敛过渡状态”（通常显示黄色），精度只有十几到五十厘米，说明收到了差分数据，但还没算透最终精确解。',
    purposeZh: '用来提示机手“差分链路其实是通的，但当前条件还不够好”，精度不稳定，随时会左右漂移，不适合精准播种。',
    whereOrWhenZh: '刚开机正在收敛的十几秒内、拖拉机开进大树林荫下、或离基准站超过 30 公里太远时，屏幕常会从绿变黄卡在 Float。',
    faeTipZh: '排障区分技巧：卡在 Single 查“差分通不通”；长期卡在 Float 查“质量好不好”——看有没有遮挡、基线是不是太远、挂载点是不是太老只支持单 GPS。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '接收机已收到差分包但受遮挡、干扰或基线过长影响时，解算会停留在浮点解（Float）。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '若强行在分米级浮点解下作业，极易导致相邻两趟产生可见的重叠或漏播带。',
      },
    ],
  },
  'b-08': {
    whatIsItZh: '纯裸奔卫星定位状态（通常显示红色或灰色），相当于只用普通手机 GPS 导航，误差 1–3 米，完全没吃到 RTK 差分纠偏。',
    purposeZh: '明确告警机手和 FAE：“天上卫星能看见，但差分信号彻底断了”，此时只能勉强看个大概地图位置，绝对不能自动播种。',
    whereOrWhenZh: 'NTRIP 账号掉线、SIM 卡没流量、本地基站没开机或电台频道设错时，状态就会立刻跌回 Single。',
    faeTipZh: '电话里一听到客户说 "It shows Single"，立刻把排障范围缩小到差分链路：NTRIP 用户查 4G+五要素+多车抢号；电台用户查基站开机+频道一致。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '当差分链路中断时，拖拉机仅靠卫星自身定位退化为米级单点解（Single）。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '状态停在 Single 时，FAE 应按流程逐项检查 SIM 卡联网、NTRIP 认证或电台频道。',
      },
    ],
  },
  'b-09': {
    whatIsItZh: '当前收到的最新一条差分改正数“距离现在已经过了几秒钟”，相当于软件网络排查里的实时数据延迟（Latency / Heartbeat Age）。',
    purposeZh: '一眼判断差分链路畅不畅通：正常每秒更新，显示 1–2 秒；如果数字一路涨到 10 秒、20 秒甚至变横杠，说明网络卡死或电台断联了。',
    whereOrWhenZh: '位于控制平板的 GNSS 状态详情页，与定位状态、卫星数并列展示，是判断链路健康度的“血压计”。',
    faeTipZh: '遇到客户说“老是掉固定解，一会儿行一会儿不行”，盯住差分龄期看 1 分钟：如果数字在 1s → 8s → 15s 来回跳，基本坐实是田间 4G 信号弱或电台超距干扰。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '差分龄期衡量差分包从基准站/云端到达拖拉机的延迟，健康值应稳定在 1–2 秒。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '结合控制平板 GNSS 页面的差分龄期数字，可秒判掉解是网络延迟还是天空遮挡所致。',
      },
    ],
  },
  'b-10': {
    whatIsItZh: '此时此刻车顶 GNSS 接收机头顶一共稳定追踪并参与定位计算的导航卫星总颗数。',
    purposeZh: '衡量天空视野和天线硬件是否健康：四星系联合通常能搜到 18–30+ 颗星；如果突然掉到个位数，定位一定不稳甚至丢星。',
    whereOrWhenZh: '控制平板顶部状态栏的卫星图标旁边常直接标数字，点进 GNSS 状态页还能看到各星座明细。',
    faeTipZh: '空旷大田里如果卫星数竟然只有 0 颗或不到 8 颗，优先排查车顶天线射频线是否松脱、砸断，或者天线附近加装了强干扰 LED 工作灯！',
    visuals: [
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '开阔环境下车顶天线应轻松捕获 15 颗以上多星系卫星，保障快速固定解。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '足够多的可视卫星与良好的空间分布，是 RTK 厘米级解算的底层基础。',
      },
    ],
  },
  'b-11': {
    whatIsItZh: '作业途中卫星信号或 RTK 差分信号突然中断丢失，导致定位降级、自动驾驶自动报警退出。',
    purposeZh: '描述田间偶发性断链故障的标准术语，方便在工单和日志里准确记录“何时何地掉了信号”。',
    whereOrWhenZh: '常发生在拖拉机驶过田边茂密林带、高压电塔下方、低洼无 4G 信号盲区，或基站电台被山坡挡住时。',
    faeTipZh: '遇到“某块地固定某个角落就掉信号”，99% 是环境遮挡或 4G 盲区而非设备坏了；如果是空旷地毫无规律频繁掉信号，重点查天线接头松动与廉价 LED 车灯电磁干扰。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '卫星链或差分链任一环中断都会触发 signal dropout，导致固定解瞬间丢失。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '导出故障发生时间段的日志文件，可精准还原掉星瞬间是卫星断了还是差分断了。',
      },
    ],
  },
  'b-12': {
    whatIsItZh: '挡在车顶天线和天空卫星之间的实体障碍物，比如田边高大防风林、金属谷仓、高墙、大棚或电线杆。',
    purposeZh: '解释为什么同一台车在空地一切正常、一开到田边树下就掉成浮点解甚至丢星——卫星信号怕实心金属和潮湿树冠遮挡。',
    whereOrWhenZh: '不仅要查拖拉机作业的田块周围，更要查本地便携基准站架设点四周有没有大树或粮仓！',
    faeTipZh: '很多经销商喜欢在维修车间门口屋檐下甚至车间里面做开机调试，然后打电话说“一直不 Fix”。第一句就请他们把拖拉机开到远离屋檐 20 米外的全空旷处！',
    visuals: [
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '车顶天线四周必须保持 360° 净空，远离高大树冠、金属屋檐等遮挡物。',
      },
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '基准站架设点同样严禁紧邻建筑物或树林，否则拖拉机永远难以稳定固定解。',
      },
    ],
  },
  'b-13': {
    whatIsItZh: '看不见的无线电电磁噪声污染，像收音机串台发出的沙沙声一样，把微弱的卫星或电台差分信号给淹没了。',
    purposeZh: '用于定位“头顶万里无云却搜不到星/电台收不到包”的疑难杂症。',
    whereOrWhenZh: '农机上最隐蔽的干扰源是农户自己加装的廉价大功率 LED 照明灯、车载大功率对讲机，以及田边高压输电线和附近同频 UHF 电台。',
    faeTipZh: '现场排障奇招：如果空旷地卫星信噪比极低，试着把拖拉机车顶加装的 LED 射灯全部关掉！如果一关灯卫星数瞬间暴涨，就当场抓住了电磁干扰真凶。',
    visuals: [
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '车顶加装的非屏蔽 LED 射灯或对讲天线若离 GNSS 天线太近，极易引发强烈电磁干扰。',
      },
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '若农田周边存在同频无线电干扰，可通过切换基准站与接收机的 UHF 信道来规避。',
      },
    ],
  },
  'b-14': {
    whatIsItZh: '电台无线通信的“电波频道”，Frequency 是精确频率数值（如 461.125 MHz），Channel 是预设好的频道编号（如频道 1、2、3）。',
    purposeZh: '确保田边基准站发出的差分电波，能被拖拉机上的接收机电台准确对频收听，同时也用于避开邻居农场正在占用的同频电台。',
    whereOrWhenZh: '使用本地基站 + UHF 电台模式时，在基准站配置界面与平板电台设置页里两端逐一核对。',
    faeTipZh: '遇到客户反映“换了个新基站就收不到信号”，先核对两边 Channel 号对应的实际 MHz 频率表是不是一模一样——不同批次或厂家的“信道 1”对应频率可能不同！',
    visuals: [
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '基准站电台发射端：需设定合规且与作业拖拉机完全匹配的频率与信道。',
      },
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '基站发射端与移动站接收端只有频率、信道、协议完全对齐，差分链路才能打通。',
      },
    ],
  },
  'b-15': {
    whatIsItZh: '手机 4G 网络信号或本地基站 UHF 电台无线电波能够稳定触达的地理区域半径。',
    purposeZh: '帮经销商和农户在售前选型时做决定：4G 覆盖好的地区直接用省事的网络 RTK；偏远无网地区必须配本地基站，且大农场要评估电台覆盖半径（通常 3–15 km）。',
    whereOrWhenZh: '在售前方案评估、新农场实地勘察，以及排查“开到地头低洼处就掉差分”时都会用到。',
    faeTipZh: 'UHF 电台最怕“丘陵山包遮挡”，哪怕直线距离只有 2 公里，中间隔个小山头也会断联；解决办法是把基站架到农场最高处或粮仓顶上扩大覆盖。',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '对比网络 RTK（依赖 4G 蜂窝覆盖）与本地基站（依赖 UHF 视距覆盖）两种覆盖模式。',
      },
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '将便携基准站架在开阔制高点，可显著扩大无线电台在整片农场的有效覆盖范围。',
      },
    ],
  },
  'b-16': {
    whatIsItZh: '衡量拖拉机实际走的轨迹和理想导航线之间“偏了多少”的核心指标，厘米级（±2.5 cm）是农机 RTK 自动驾驶的行业黄金标准。',
    purposeZh: '直接对应农业生产价值：精量播种、起垄覆膜、喷药除草都需要趟与趟之间误差不超一根大拇指宽，才能不压苗、不漏种、不重喷。',
    whereOrWhenZh: '贯穿产品宣传、经销商现场演示验车，以及用户投诉“走不直/偏了一点”的验收标准中。',
    faeTipZh: '培训时要向客户分清“静态定位精度”和“动态作业精度”：RTK 定位能到 2.5cm，但若老拖拉机前桥松垮、参数乱填或坡地没标定，实际田间轨迹仍可能偏差十来厘米。',
    visuals: [
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '厘米级精度带来的田间直行表现：相邻作业带紧密衔接、无重叠浪费与漏作业。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '驾驶室平板顶部实时展示当前厘米级横向偏差，让机手一眼确认作业精度达标。',
      },
    ],
  },
  'b-17': {
    whatIsItZh: '直接通过 4G 移动网络接入公共或商业 CORS 基站网的 RTK 方案，不用农场主自己买基站、扛三脚架。',
    purposeZh: '开机联网即得厘米级差分，省硬件投资、省架站时间，且在跨几十公里转场作业时自动切换附近基站，特别受欧美农场欢迎。',
    whereOrWhenZh: '欧洲（德国、波兰、法国、英国）和美国大片农区的主流方案，需在平板上插 SIM 卡并填写 NTRIP 账号。',
    faeTipZh: '海外很多免费/付费 CORS 账号限制“单账号同时只能登录一台设备”，如果经销商拿测试账号同时给两台演示车登，两台车会互相踢下线导致频繁掉解！',
    visuals: [
      {
        image: 'rtk-satellites-ntrip.webp',
        captionZh: '网络 RTK 架构：借助 4G 蜂窝网络直连云端 NTRIP 服务器，免去田边自架基站。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '在控制平板上输入本地 CORS 运营商 NTRIP 账号后，即可实时获取网络差分并进入 Fix。',
      },
    ],
  },

  // ==================== C 组：安装与标定（c-01 ~ c-17） ====================
  'c-01': {
    whatIsItZh: '把整套自动驾驶套件里的电动方向盘、平板、车顶天线、IMU 和轮角传感器用机械方式装到拖拉机上的全过程。',
    purposeZh: '把零散的电子和机械配件稳固集成到农机上，做到“不晃、不蹭、不进水、视野好”，为后续精准标定打牢物理基础。',
    whereOrWhenZh: '通常在经销商维修车间或农场机棚里进行，熟练技师安装一台常规拖拉机约需 3–4 小时。',
    faeTipZh: '动手前一定先做两件事：① 熄火挂驻车档（Park）确保安全；② 先对照装箱单清点花键套和专用支架是否与当前拖拉机匹配，免得拆完方向盘才发现装不上。',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '开工前对照整套改装清单核对电机、支架、传感器与线束是否齐全。',
      },
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '机械安装的核心步骤之一：拆下原车方向盘并套紧电动方向盘总成与防旋转支架。',
      },
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '车顶天线固定安装：确保位于驾驶室顶部中轴线且底座贴合牢靠。',
      },
    ],
  },
  'c-02': {
    whatIsItZh: '按照电气接线图把电源线、点火线、CAN 通信线和各传感器分支线穿管布线、逐一插合锁紧的工序。',
    purposeZh: '给整套自动驾驶系统提供干净稳定的 12V/24V 供电与高速抗干扰通信，防止作业颠簸引起断电重启或丢数据。',
    whereOrWhenZh: '紧接在机械固定之后、通电开机之前完成，重点经过电瓶仓、驾驶室穿线孔、车顶通道和前桥转向区。',
    faeTipZh: '指导接线必查三红线：电源直连电瓶不借杂线、前桥走线留足左右打死方向盘的活动余量、所有防水接头插紧后必须拧动锁环“咔哒”锁死。',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '主线束电气布线细节：清晰区分红黑电瓶电源线、细 ACC 点火线与多针防水接头。',
      },
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '前桥轮角传感器走线需顺着车桥固定，避开转向连杆挤压与秸秆刮扯。',
      },
    ],
  },
  'c-03': {
    whatIsItZh: '在控制平板软件里为当前这台拖拉机新建的“数字身份证档案”，相当于软件里的车辆配置 Config 文件。',
    purposeZh: '把拖拉机的车型种类、轴距、天线高度与偏移量全部写进系统，让控制算法精确知道这台车的体型大小和转向特性。',
    whereOrWhenZh: '首次通电开机后、做任何标定之前，在平板“Settings → Vehicle”页面用卷尺实测并录入。',
    faeTipZh: '如果客户把同一套设备从 A 拖拉机移装到 B 拖拉机，一定要新建一套 Vehicle Profile，千万别直接沿用旧车尺寸，否则上线一定会画龙或偏移！',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '建立车辆参数档案时必须实地卷尺测量的核心几何尺寸：轴距、天线高度与偏移。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '所有实测参数录入平板的车辆配置界面后，系统才能建立准确的运动学模型。',
      },
    ],
  },
  'c-04': {
    whatIsItZh: '拖拉机前轮车轴中心到后轮车轴中心之间的水平直线距离。',
    purposeZh: '告诉控制算法这台拖拉机“有多长、转弯半径有多大”，直接影响系统计算该打多少度方向盘才能丝滑切入导航线。',
    whereOrWhenZh: '拖拉机停在平地上、前轮回正后，拿卷尺紧贴车侧从前轮毂中心拉到后轮毂中心量取，再填入车辆参数页。',
    faeTipZh: '欧美老外常用英寸（inches）而中国工程师习惯厘米（cm）或米（m）！电话核对轴距时务必问清软件里当前单位是公制还是英制，填错单位会直接导致失控画龙。',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '图示清晰标出了标准前轮转向拖拉机前轴中心至后轴中心的轴距（Wheelbase）量法。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '准确的轴距配合姿态角数据，算法才能把车顶定位点精准换算到后桥基准点。',
      },
    ],
  },
  'c-05': {
    whatIsItZh: '车顶 GNSS 天线中心点到拖拉机轮胎所踩地面之间的垂直高度（常见拖拉机约 2.6–3.4 米）。',
    purposeZh: '专门给坡地地形补偿算账用：拖拉机车身越歪、天线越高，车顶偏出去的水平距离就越大（高度 × sin 倾角），必须填准高度才能精准扣掉偏移。',
    whereOrWhenZh: '在平坦硬化地面上拿卷尺垂直测量从地面到车顶接收机/天线安装面的高度，录入车辆参数页。',
    faeTipZh: '如果拖拉机平地作业很准、一上斜坡就严重跑偏，除检查 IMU 标定外，第一反应核对 Antenna Height 是不是错填成了默认 1 米或者漏填了小数点！',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '车辆参数图示中标明的垂直天线高度（从平整地面量至车顶 GNSS 天线相位中心）。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '在斜坡上车身横滚倾斜时，系统正是用天线高度乘以倾角来补偿地面真实位置。',
      },
    ],
  },
  'c-06': {
    whatIsItZh: '车顶天线实际安装点相对拖拉机正中轴线（左右方向）以及相对后桥中心（前后方向）的物理偏离距离。',
    purposeZh: '让软件修正“天线没装在正中央”或“装在后桥偏前位置”带来的几何偏差，避免往返掉头两趟作业出现宽窄行。',
    whereOrWhenZh: '有些拖拉机车顶正中装着警示灯或天窗，天线被迫往左或往右挪了 5–15 厘米，此时就必须如实量出偏心距填进参数页。',
    faeTipZh: '天线偏右 10cm 如果忘填成 0，去程偏右 10cm、掉头返程偏左 10cm，两趟一叠加就会在地上出现整整 20cm 的交替漏播和重叠！填完务必再核对正负号（左负右正规则看手册）。',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '图示展示天线相对车体中心线的左右偏移及相对后桥的前后距离测量基准。',
      },
      {
        image: 'gnss-antenna-roof.webp',
        captionZh: '最推荐的做法是尽量居中安装使左右偏移为 0；若避让附件侧装则须精确录入偏移值。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '天线左右偏移漏填或正负填反，会在田间直接造成往返交替的 2 倍重叠与漏播。',
      },
    ],
  },
  'c-07': {
    whatIsItZh: '像普通家用轿车一样靠前轮左右偏转来控制方向、后轮只负责推进的常规拖拉机构型。',
    purposeZh: '这是全球农场上最常见（占 85% 以上）的车型配置，软件选择它后会启用标准阿克曼前轮转向运动学控制模型。',
    whereOrWhenZh: '新建 Vehicle Profile 选择车型（Vehicle Type）时的默认常用选项，覆盖绝大多数中小及中大型轮式拖拉机。',
    faeTipZh: '注意区分：中耕大马力折腰拖拉机是铰接式，收割机多为后轮转向；装车前花 3 秒看一眼转向轮在哪，能避免选错车型折腾半天标定不过。',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '三类农机底盘对比图中的标准前轮转向（Front-Wheel Steer）拖拉机结构。',
      },
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '前轮转向车型的轮角传感器直接安装在前桥转向节上读取前轮摆角。',
      },
    ],
  },
  'c-08': {
    whatIsItZh: '两种常见于北美、澳洲超大农场的高马力重型农机底盘：铰接式（车身从腰部折弯转向）和履带式（靠左右履带差速转向）。',
    purposeZh: '它们转弯时的轨迹计算逻辑、天线相对铰接点位置和转向响应速度与普通轮式车完全不同，选对专属车型算法才能开得稳。',
    whereOrWhenZh: '在澳洲、巴西、美国千亩级大农场牵引超宽播种机或深松犁时非常常见（如 John Deere 9R 铰接、9RX 四履带、Case Quadtrac）。',
    faeTipZh: '铰接车车顶天线通常装在前半车身，拐弯时天线会先甩出去，测量参数与普通车不同；履带车原地转向力矩大，对转向增益调参更敏感，务必严格按手册对应章节配置。',
    visuals: [
      {
        image: 'tractor-types-params.webp',
        captionZh: '对比展示腰部折弯的铰接式（Articulated）与橡胶履带式（Tracked）重型拖拉机。',
      },
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '大马力铰接与履带拖拉机常牵引超宽幅播种或耕整农具在大面积农田作业。',
      },
    ],
  },
  'c-09': {
    whatIsItZh: '装完硬件并填好尺寸后，让软件通过一系列实车测试“摸清并记住这台车的脾气和零点误差”的初始化校准流程。',
    purposeZh: '消除机械安装公差、前轮中位偏差、电机死区和 IMU 倾角误差；不做标定，就算 RTK 精度再高，拖拉机也走不直。',
    whereOrWhenZh: '每次新装机、移机、拆动过方向盘/前桥/天线支架，或者大版本固件升级后，都必须在平坦开阔地面重新做一遍。',
    faeTipZh: '标定前一定让客户满足三个前提：① 地面绝对平坦开阔；② 已有绿色 RTK Fix；③ 拆掉或升起后方农具避免侧阻力干扰直线行驶。',
    visuals: [
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '系统标定流程示意：校准车辆姿态零点、电机转向特性与传感器中位。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '在控制平板向导页面跟随步骤完成电机、轮角与地形补偿标定，直到提示 Done。',
      },
    ],
  },
  'c-10': {
    whatIsItZh: '让显示终端驱动电动方向盘自动左右试转，测试电机转向极性、最小启动电压（死区）和响应快慢的专项校准。',
    purposeZh: '确保系统往左发指令时车轮真的往左拐（不会反着打死），并消除老拖拉机液压转向阀的滞后空行程。',
    whereOrWhenZh: '车辆启动怠速（确保液压助力油压正常）、停在安全空地，进入标定菜单后双手离开方向盘让电机自动完成左右旋转。',
    faeTipZh: '如果标定时方向盘纹丝不动或报过流，先检查拖拉机是不是没发动（没液压助力方向盘重得掰不动！），再查电机底座防旋转销有没有卡死。',
    visuals: [
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '电机标定时电动方向盘会自动左右转动，测定最小驱动扭矩与转向响应方向。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '若电机标定失败，工程师需在现场核查液压助力状态、供电电压与线束锁紧情况。',
      },
    ],
  },
  'c-11': {
    whatIsItZh: '对轮角传感器（WAS）和姿态传感器进行“读数对齐”的标定：告诉软件“轮子向左打死、向右打死、笔直居中”分别对应什么原始电压/数值。',
    purposeZh: '把传感器冰冷的电信号精准翻译成真实车轮转向度数，确保屏幕上的虚拟车轮和真实前轮动作分毫不差。',
    whereOrWhenZh: '通常按屏幕提示依次操作：向左打满方向盘点记录 → 向右打满点记录 → 开一段直线找准正中位点保存。',
    faeTipZh: '如果客户反映“标定轮角时左右读数完全没变化或跳变”，十有八九是前桥传感器连杆装反卡死、磁铁脱落，或者前桥插头进泥接触不良。',
    visuals: [
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '轮角传感器标定依赖连杆随前轮转向平滑摆动，记录左满舵、右满舵与中位读数。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '同步完成姿态传感器校准，使车辆横滚、俯仰与转向角度全部归零对齐。',
      },
    ],
  },
  'c-12': {
    whatIsItZh: '利用 IMU 实时测出的车身倾斜角度，把斜坡上歪出去的车顶天线坐标“数学投影掰回”地面轮胎真实位置的补偿功能与标定。',
    purposeZh: '解决丘陵坡地作业的致命痛点：3 米高的车顶只要侧倾 5°，天线就会横向歪出 26 厘米！没有地形补偿，坡地播种必然严重重播漏播。',
    whereOrWhenZh: '在平坦开阔地上按屏幕向导正向直线开一段、再掉头 180° 沿原路反向开一段（正反双趟法），自动算出 IMU 安装横滚零点误差。',
    faeTipZh: '很多安装工图省事跳过地形补偿标定，或者在斜坡上做标定导致越补越偏！遇到“平地往返交替偏移”或“上坡必偏”，优先核查是否规规矩矩在平地做了正反趟标定。',
    visuals: [
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '坡地地形补偿原理 3D 图解：通过实时测算车身横滚/俯仰角修正车顶天线投影偏差。',
      },
      {
        image: 'imu-wiring-harness.webp',
        captionZh: 'IMU 姿态模块提供高频倾角数据，是地形补偿算法精准运算的硬件源头。',
      },
    ],
  },
  'c-13': {
    whatIsItZh: '描述拖拉机车身倾斜姿态的两个角度：Roll（横滚角）是车身左右歪斜（像船左右摇晃），Pitch（俯仰角）是车头上下翘起或低头（爬坡/下坡）。',
    purposeZh: '用于判断 IMU 安装平不平、坡地补偿工不工作：横滚角决定左右行距偏移补偿，俯仰角决定前后位置补偿。',
    whereOrWhenZh: '平板的传感器诊断页面会实时刷新 Roll 和 Pitch 度数；把车停在平地上，两项读数通常应在 ±1° 以内。',
    faeTipZh: '远程排查整体偏移时，让客户把拖拉机停在平坦水泥地，拍一张实时 Roll/Pitch 数值照片：如果平地上 Roll 竟然显示 4°–5°，说明 IMU 安装歪了或没做零点标定！',
    visuals: [
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '3D 坐标轴直观展示拖拉机的左右横滚（Roll）与前后俯仰（Pitch）倾斜角定义。',
      },
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '若平地上 Roll/Pitch 静态读数偏差过大，应先检查 IMU 支架是否水平紧固。',
      },
    ],
  },
  'c-14': {
    whatIsItZh: '拖拉机车头当前正指向罗盘的哪一个方向角度（0° 正北、90° 正东、180° 正南、270° 正西），三维姿态里也叫偏航角（Yaw）。',
    purposeZh: '系统既要知道拖拉机“在哪儿”，还要知道车头“朝哪儿指”，才能算准该往左打还是往右打方向盘切回导航线。',
    whereOrWhenZh: '标定或建 A+ 航向线时常见；单天线系统通常需要直线向前开几十米才能锁定精确航向，双天线系统原地就能秒出航向。',
    faeTipZh: '新手常在原地刚启动还没走直线就急着启用自动驾驶，导致航向还没收敛车头乱扭；提醒客户先手动直开几米让航向稳定再点 Engage。',
    visuals: [
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '图示中的航向角（Heading / Yaw）标注拖拉机围绕垂直轴的真实车头朝向。',
      },
      {
        image: 'guidance-lines-field.webp',
        captionZh: '对比拖拉机实时航向角与田间导航线方向，系统即可精准计算转向修正量。',
      },
    ],
  },
  'c-15': {
    whatIsItZh: '控制电动方向盘反应有多“激进/灵敏”的软件调节参数，软件/自控视角来看就相当于 PID 控制器里的比例增益（P-Gain）。',
    purposeZh: '匹配不同拖拉机的液压转向快慢和作业车速：调得恰到好处时，拖拉机既能快速拉回直线，又稳如轨道列车不左右晃。',
    whereOrWhenZh: '在平板“Settings → Steering”里随时微调；增益太高会左右猛摆“画龙”，增益太低则上线慢吞吞、拉重犁时容易被土拽偏。',
    faeTipZh: '这是 FAE 电话排障出镜率最高的参数！听到“画龙/oscillate”先每次降 10–15 点试跑直线；听到“切不上线/拉重农具偏一边”再小步往上加，切忌一口气拉到极端值。',
    visuals: [
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '转向增益过高会导致图中所示的画龙（Zigzag）摆动，适度下调即可恢复笔直轨迹。',
      },
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '转向增益直接决定电动方向盘对厘米级偏差的修正力度与打舵速度。',
      },
    ],
  },
  'c-16': {
    whatIsItZh: '拖拉机目前偏在导航线旁边（比如刚在地头转完弯偏了 1 米），点击启用自动驾驶后它“斜插切回并贴稳导航线”的那一段过程。',
    purposeZh: '调节上线快慢（Line Acquisition Aggressiveness），让拖拉机切入导航线既干脆利落不浪费地头面积，又不至于猛甩方向盘把后面长长的喷杆甩断。',
    whereOrWhenZh: '每次地头掉头准备进入下一趟作业时触发；在转向设置页可以单独调节上线柔和度，区别于线上直行保持增益。',
    faeTipZh: '挂着 24 米宽幅喷雾机或重型播种机时，一定把上线速度调柔和一点，避免拖拉机急切入线把身后昂贵的农具折弯或压坏刚种好的苗！',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '拖拉机完成地头转弯后平滑斜向切入下一条平行导航线的过程即为上线（Line Acquisition）。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '上线过程中可观察平板横向偏差数值快速收敛至 0 厘米附近并保持稳定。',
      },
    ],
  },
  'c-17': {
    whatIsItZh: '前轮笔直指向正前方、拖拉机走绝对直线时，轮角传感器所对应的基准中位零点值（0°）。',
    purposeZh: '给控制算法一个绝对准确的“走直线基准参考”；如果零点偏了 2°，系统以为自己正在直走，其实车一直在偷偷画大圆弧。',
    whereOrWhenZh: '在轮角传感器标定的最后一步设置，或发现系统直行时方向盘总偏着一个小角度反复修舵时进行微调。',
    faeTipZh: '找轮角中位不要只靠眼睛盯着方向盘轮辐看（很多老车方向盘本身就装歪了），一定要在平地上直开一段确认前轮真正直行后再点保存 Zero Point！',
    visuals: [
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '前轮完全回正直行时，记录此时前桥轮角传感器输出作为基准中位（Zero Point）。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '准确的转向零点配合航向校准，保证拖拉机无需反复微调即可沿直线平稳前进。',
      },
    ],
  },

  // ==================== D 组：作业与导航（d-01 ~ d-20） ====================
  'd-01': {
    whatIsItZh: 'Field 指农民正在干活的一整块农田；Boundary（地块边界）指开着拖拉机绕田块最外圈跑一圈录下来的电子围栏轮廓。',
    purposeZh: '自动精确算出这块地有多少公顷/英亩，更重要的是让系统知道“地头在哪”，从而实现自动地头转弯、防越界报警和分段自动关喷头。',
    whereOrWhenZh: '首次进入一块新农田作业前录入，并保存在平板里按客户/农场名称归档，来年直接调出复用。',
    faeTipZh: '录边界时提醒机手在软件里选对“按车左边缘/右边缘/中心记录”，另外田里如果中间有电线杆或水塘，可以顺便录成内部障碍物边界防止碰撞。',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '航拍农田外围闭合轮廓即为地块边界（Boundary），用于面积统计与地头区域划分。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '平板地图界面中记录好田块与边界后，即可在内部自动排布全部导航线与掉头区。',
      },
    ],
  },
  'd-02': {
    whatIsItZh: '平板软件在农田地图上生成的一排排等间距虚拟“隐形铁轨”，拖拉机自动驾驶时就死死咬着这些线走。',
    purposeZh: '替代传统靠肉眼看土垄、插竹竿或划行器的落后方式，即使在黑夜、大雾或扬尘看不清地面的情况下，也能跑出尺子画一样的笔直作业带。',
    whereOrWhenZh: '建好田块后生成，支持 A-B 直线、A+ 航向线、曲线、圆形等多种形态；同一块地的导航线可永久保存供施肥、喷药、收割反复共用。',
    faeTipZh: '向海外农户展示复用导航线的卖点极加分：春天按这条线播种，夏天打药、秋天收割直接调出同一条线，轮胎永远压在固定行间不伤苗！',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '覆盖整块农田的四大类导航线总览：A-B 直线、曲线、中心支轴圆形及地头转弯路径。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '驾驶室平板屏幕中的高亮绿色虚拟导航线，指引拖拉机实时自动纠偏行驶。',
      },
    ],
  },
  'd-03': {
    whatIsItZh: '最经典、使用率超 80% 的直线导航线：在田头打下起点 A，开一段直线打下终点 B，软件立刻以此为基准把全田铺满等距平行直线。',
    purposeZh: '专为规则矩形或近似方正的大田设计，10 秒钟就能建好一整块地的全自动直行轨道。',
    whereOrWhenZh: '开到田块一侧直边准备下地时创建：点击 Set A → 手动直开至少 15 米（越长方向越准） → 点击 Set B，即刻生成。',
    faeTipZh: '提醒机手 A 点和 B 点不要打得太近（例如只开了 3 米就打 B 点），短基线微小的方向误差放大到 1 公里长田块尽头就会偏出好几米！',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '航拍示意 A 点到 B 点构成的基准直线及其自动向两侧拓展的平行作业网格。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '依托精准 A-B 直线自动驾驶，拖拉机能跑出整齐划一、零漏播重叠的笔直行距。',
      },
    ],
  },
  'd-04': {
    whatIsItZh: '只需要打一个起点 A、再直接手动输入精确罗盘航向角（例如 90.0° 正东）就能瞬间生成的直线导航线。',
    purposeZh: '不用先开几十米去打 B 点，特别适合已有精确农场规划角度、需要和相邻另一块地完全保持平行、或田头短不好起步的场景。',
    whereOrWhenZh: '在创建导航线菜单中选择 A+ 模式，点击当前位置为 A 点并输入目标航向度数即可直接启用。',
    faeTipZh: '欧美规范化农场常要求整片农庄所有田块统一走正南北（0°）或正东西（90°），教经销商学会用 A+ 线能帮他们省去大量对线麻烦。',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: 'A+ 航向线同样生成等距平行直线网格，区别在于只需打 A 点加固定罗盘角度。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: 'A+ 模式依赖系统精确的航向角（Heading）基准来确定整片田块的平行方向。',
      },
    ],
  },
  'd-05': {
    whatIsItZh: '沿着不规则田块的弯曲边界（如河岸、公路、梯田等高线）手动开出第一条弯线，软件自动按幅宽向内复制出平行的弧形导航线。',
    purposeZh: '解决非矩形、丘陵梯田和沿河农田的自动驾驶难题，不用硬拉直线把田切得零零碎碎留下大量三角边角料。',
    whereOrWhenZh: '面对欧洲丘陵农田或河畔弯道地块时，选 Curve 模式顺着地边匀速开完第一趟并保存，第二趟起即可交给自动驾驶。',
    faeTipZh: '录第一条基准曲线时提醒机手别拐死急弯（转弯半径不能小于拖拉机+农具最小转弯半径），否则后续复制出来的内圈弧线会越来越急导致过不去！',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '图示中的曲线导航线（Curve Line），紧贴弯曲地边自动平行复制覆盖异形田块。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '平板屏幕实时引导拖拉机顺着预存的平滑曲线轨迹自动调整方向盘转角。',
      },
    ],
  },
  'd-06': {
    whatIsItZh: '一圈套一圈的同心圆导航线，专为装有巨型指针式中心支轴喷灌机（像巨型圆规绕圆心洒水）的圆形农田设计。',
    purposeZh: '让拖拉机顺着圆弧一圈圈精准耕种和喷药，完美避开喷灌机深深的环形车辙印，大幅提升圆形农田作业效率。',
    whereOrWhenZh: '在美国中西部、澳大利亚、巴西和沙特的大型灌溉农场随处可见（坐飞机俯瞰地面全是绿色大圆圈就是它）。',
    faeTipZh: '设置 Pivot 圆形线通常只需沿最外圈喷灌机轮迹开一段圆弧（3 点定圆）或直接输入圆心坐标，海外大农场客户非常看重这个演示亮点。',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '航拍中心支轴圆形农田（Pivot / Circle）的同心圆环状自动驾驶路径图解。',
      },
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '搭配宽幅喷雾机或播种机在圆形灌溉田作业时，Pivot 模式可极大减少地头折返。',
      },
    ],
  },
  'd-07': {
    whatIsItZh: 'Headland 是田块两端专门留出来给拖拉机掉头转弯的“地头区”；Headland Turn / U-turn 就是开到地头自动拐一个 U 型弯切入下一趟的功能。',
    purposeZh: '把机手最后一点重复打方向盘的体力活也解放掉：以前直线自动走、到地头还得自己猛打方向掉头，开启自动地头转弯后全程几乎零手动操作。',
    whereOrWhenZh: '需先录好地块边界并设置合理的地头宽度和最小转弯半径，每次接近田头边界线时自动触发（或按一下确认键执行）。',
    faeTipZh: '海外演示自动 U-turn 前，务必提前确认地头没有电线杆、沟渠和树桩，且牵引农具提升高度与转弯半径设置留足安全余量，安全第一！',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '农田两端地头区域（Headland）清晰标出平滑的自动 U-turn 掉头衔接弧线。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '拖拉机驶近地头边界时，控制平板自动规划转弯曲线并驱动电机完成无缝掉头。',
      },
    ],
  },
  'd-08': {
    whatIsItZh: '拖拉机屁股后面挂着的农具跑一趟能覆盖的有效耕作宽度（例如 6 米播种机、24 米喷杆喷雾机），也叫幅宽（Swath Width）。',
    purposeZh: '直接决定屏幕上相邻两条导航线之间的间距！填得越准，相邻两趟就能严丝合缝，既不浪费种子化肥也不留空白带。',
    whereOrWhenZh: '每次更换不同农具（比如上午换犁、下午换播种机）时，必须在平板“农具设置（Implement）”中切换或核对对应幅宽。',
    faeTipZh: '常见乌龙：农户换了宽幅喷雾机却忘了在平板里切农具配置，结果导航线间距还是昨天 4 米播种机的宽度！排查全田规律重叠/漏播时顺手核查 Working Width。',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '两条相邻平行导航线之间的标准间距，即由当前农具的作业幅宽（Working Width）决定。',
      },
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '不同农具（播种机、宽幅喷杆、重犁、收割机割台）对应截然不同的有效作业幅宽。',
      },
    ],
  },
  'd-09': {
    whatIsItZh: '拖拉机从田这一头顺着一条导航线笔直干到田那一头，完整跑完的“一趟作业行程”。',
    purposeZh: '农机现场沟通和排障最核心的计量单位，用来描述“往返两趟之间的衔接误差（pass-to-pass accuracy）”或统计已干完多少趟。',
    whereOrWhenZh: '和海外经销商通电话排查偏移故障时必用高频词，比如区分“去程那一趟”和“返程那一趟”的现象是否对称。',
    faeTipZh: '背死场景 13 那句排障金句："Is the offset always on the same side, or does it change on each pass?" 只要听懂对方对每一趟的描述，偏移根因瞬间秒破。',
    visuals: [
      {
        image: 'guidance-lines-field.webp',
        captionZh: '航拍农田里每一条笔直贯通田头的平行行道即为拖拉机的一趟（Pass）作业。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '评估自动驾驶质量的核心指标正是相邻两趟之间（pass-to-pass）是否无缝对齐。',
      },
    ],
  },
  'd-10': {
    whatIsItZh: '这一趟作业边缘和上一趟已经干过的地方重合压在一起，造成同一块土被“播了两遍种子、打了两遍农药或施了两遍肥”。',
    purposeZh: '衡量农资浪费程度的反面指标：人工开车为了怕漏总习惯多压半米，装自动驾驶就是为了把重叠压缩到厘米级甚至零重叠，直接帮农场省真金白银。',
    whereOrWhenZh: '在航拍对比图、平板涂色作业轨迹（重涂处常变深色）以及种子化肥用量复盘时一眼可见。',
    faeTipZh: '有时候农户出于保险会在软件里故意设置 2–5 厘米的“刻意重叠量（Intentional Overlap）”；如果出现非预期的几十厘米重叠，优先查作业幅宽、天线偏移和农具偏移。',
    visuals: [
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '重叠（Overlap）对比示意：相邻作业带相互压边，造成双倍种子、化肥与农药浪费。',
      },
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '宽幅喷雾机与播种机配合精准导航及分段控制，可最大限度消除地头与行间重叠。',
      },
    ],
  },
  'd-11': {
    whatIsItZh: '相邻两趟作业带之间没接上，中间留下一条光秃秃没播到种、没喷到药或没耕到的空白缝隙（漏作业）。',
    purposeZh: '农业生产里最让农户心疼的失误——漏播的地方长不出庄稼还狂长杂草，直接造成减产和二次返工。',
    whereOrWhenZh: '多发生在幅宽填得比实际农具大、农具左右偏移填反、或 RTK 退化成浮点解漂移后。',
    faeTipZh: '排查固定宽度漏作业的秘诀：先量出漏缝宽度，如果每两趟固定都漏 15cm，检查 Working Width 是否多填了 15cm；如果一趟漏 15cm 下一趟重 15cm，查天线/农具左右偏移！',
    visuals: [
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '漏作业（Skip）对比示意：两趟之间留出未覆盖缝隙，直接影响出苗率与除草效果。',
      },
      {
        image: 'tractor-types-params.webp',
        captionZh: '复核天线偏移与农具幅宽参数是彻底消除规律性漏作业的治本步骤。',
      },
    ],
  },
  'd-12': {
    whatIsItZh: '此时此刻拖拉机实际位置距离目标导航线垂直偏离了多少厘米（偏左多少或偏右多少），简称 XTE / CTE。',
    purposeZh: '相当于自动驾驶的“实时成绩单”：显示终端每秒钟算出横向偏差，然后驱动电动方向盘拼命把它压回 0 厘米附近。',
    whereOrWhenZh: '始终放大显示在控制平板正上方最醒目的刻度条上（例如 L 1.2 cm 或 R 0.8 cm），机手余光一瞥就能监控走得直不直。',
    faeTipZh: '区分关键排查逻辑：如果屏幕横向偏差一直跳动在 ±15cm，那是控制/转向问题（画龙、增益、机械间隙）；如果屏幕显示稳定 1cm 但地上实测偏 20cm，那是几何偏移或 IMU 标定问题！',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '平板顶部横向偏差栏（Cross-Track Error）实时跳动厘米数，直观反映贴线精度。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '横向偏差长期稳定在 ±2.5 cm 内时，田间航拍轨迹就会呈现完美的笔直平行带。',
      },
    ],
  },
  'd-13': {
    whatIsItZh: 'Engage 是按下按钮“交出方向盘、启动自动驾驶”；Disengage 是退出自动驾驶、把控制权交还给人手。',
    purposeZh: '农机自动驾驶最核心的两个操作动作，控制着“何时机器开、何时人来开”。',
    whereOrWhenZh: '对准导航线、看到绿色 RTK Fix 后点屏幕上的方向盘图标（或按外接脚踏/扶手按键）即可 Engage；手转方向盘、低速停车或点图标立刻 Disengage。',
    faeTipZh: '客户报“点 Engage 启用不了（won\'t engage）”，别只想着电机坏了！还要检查软件联锁条件是否满足：是否已有定位、车速是否在允许范围（如 0.5–25 km/h）、标定是否全部打勾完成。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '屏幕状态就绪后点击绿色自动转向按钮即可 Engage 启用，再点即可安全退出。',
      },
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '启用瞬间电动方向盘伺服锁定并接管转向；随时转动方向盘即可触发退出接管。',
      },
    ],
  },
  'd-14': {
    whatIsItZh: '自动驾驶正在工作时，机手一伸手抓住电动方向盘转动，电机感知到人的扭力瞬间“松手放权”的安全保护机制。',
    purposeZh: '保障田间突发状况的绝对安全：前面突然跑出小动物、石头或水坑，机手不用低头找屏幕按钮，本能一把方向就能立刻接管避险。',
    whereOrWhenZh: '随时待命的安全功能；其触发力度大小（人工接管阈值 / Override Sensitivity）可在转向设置里按车况微调。',
    faeTipZh: '如果客户投诉“田里稍微颠一下自动驾驶就莫名自动退出”，很可能是人工接管阈值设得太灵敏，颠簸传到方向盘被电机误以为是人手接管了！适当调大一点接管阻力阈值即可解决。',
    visuals: [
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '内置扭矩感知的电动方向盘：检测到机手手动转动即刻释放电机阻力完成人工接管。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '遇到颠簸频繁误退自动时，FAE 可在转向设置中微调人工接管（Manual Override）阈值。',
      },
    ],
  },
  'd-15': {
    whatIsItZh: 'Implement 统称挂在拖拉机后面干活的各种农业机具；Implement Offset 是指农具实际作业中心相对拖拉机中心线偏左或偏右的距离（以及前后挂接距离）。',
    purposeZh: '很多农具天生左右不对称（比如侧挂割草机、偏置圆盘耙、单边犁），填好农具偏移量后，系统会自动让拖拉机稍微偏开走，保证后面农具精准压在线上！',
    whereOrWhenZh: '在平板“农具管理（Implement）”页面里为每台农具单独录入作业幅宽、挂接方式（牵引/悬挂）和左右/前后偏移。',
    faeTipZh: '拖拉机天线装在正中、空车跑直线绝对准，一挂上重犁或偏置耙就出现来回一宽一窄？十有八九是农具左右偏移没测准或挂接牵引拉偏，核查 Implement Offset 立竿见影。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '拖拉机后方挂接的各类农具实物场景，非对称或牵引式农具须准确录入农具偏移量。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '农具左右偏移若未设置正确，即使拖拉机走得再直，后方农具仍会在地里留出重播与漏播。',
      },
    ],
  },
  'd-16': {
    whatIsItZh: '往土里撒种子的核心农具：Planter 是“精量点播机”（一粒一粒等距种玉米、大豆、棉花）；Seeder 是“条播机”（均匀成排撒播小麦、油菜）。',
    purposeZh: '农业全年最关键、对精度要求最苛刻的作业环节！行距播歪了，后面中耕除草和联合收割机对行都会全盘受影响。',
    whereOrWhenZh: '春季（欧美 3–5 月）和南半球（巴西/澳洲 9–11 月）的播种高峰季，这是 FAE 全年工单最爆、客户最着急的黄金农时窗口！',
    faeTipZh: '播种季每耽误半天农户都心急如焚！遇到播种机客户报障，优先确认必须达到绿色 RTK Fix（绝不能用 Float 凑合），并给明确回复时限或临时方案稳住局面。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '挂接在拖拉机后方的多行精量播种机（Planter / Seeder），是高精 RTK 刚需场景。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '播种作业对相邻两趟的无缝对齐要求极高，避免重播浪费昂贵种子或漏播减产。',
      },
    ],
  },
  'd-17': {
    whatIsItZh: '背着大药箱、两侧展开像飞机机翼一样十几到三十多米宽长喷杆的打药机（含拖拉机牵引式和自走式高地隙喷雾机）。',
    purposeZh: '大面积高效喷洒除草剂、杀虫剂和叶面肥；由于喷杆极宽，人工根本看不清 15 米外喷杆尖端有没有重喷或漏喷，极度依赖自动驾驶和分段控制。',
    whereOrWhenZh: '贯穿作物生长中后期的植保管理期，作业车速通常较快（12–20 km/h）。',
    faeTipZh: '喷雾机车速快、喷杆惯性大，调参时切记把转向增益和上线速度调得平顺柔和一些，防止高速猛打方向引起宽幅喷杆剧烈甩尾甚至触地折断。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '展开宽幅喷杆的农用喷雾机（Sprayer），通常需要自动驾驶与分段控制协同防重喷。',
      },
      {
        image: 'guidance-lines-field.webp',
        captionZh: '宽幅喷雾机沿大间距平行导航线高速推进，彻底消除人工估距的盲区误差。',
      },
    ],
  },
  'd-18': {
    whatIsItZh: '耕地整地最基础的两类铁家伙：Plow（犁）负责把板结土壤深翻过来透气埋草；Harrow（耙）负责把大土块切碎耙平，整理出松软苗床。',
    purposeZh: '播种前的土地准备工序，虽然不像精播那么苛刻，但装上自动驾驶后耕得直、不重耕漏耕，能省下大把柴油费并减轻机手熬夜耕地疲劳。',
    whereOrWhenZh: '秋收后深翻整地及春播前耙地平整阶段，往往伴随极大的土壤阻力。',
    faeTipZh: '重犁（尤其是单向翻转犁）在土里会产生巨大的横向侧拉阻力（side draft），可能把拖拉机拽偏导航线几厘米；可适当小幅调高转向增益或利用软件抗侧滑补偿。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '重型犁（Plow）与圆盘耙（Harrow）耕整作业场景，高土壤阻力考验系统转向纠偏能力。',
      },
      {
        image: 'tractor-types-params.webp',
        captionZh: '牵引重型耕整农具的大马力拖拉机需匹配准确轴距与转向参数，避免负载下跑偏。',
      },
    ],
  },
  'd-19': {
    whatIsItZh: '国际标准化的农机通用通信总线协议（ISO 11783），你可以把它秒懂成农机界的“USB 即插即用统一接口标准”。',
    purposeZh: '以前每买一台不同牌子的播种机或喷雾机，驾驶室就得塞一块它专属的控制屏，满屋都是屏幕和电线；有了 ISOBUS，一根标准插头插上，直接全在丰疆平板这同一块大屏上控制！',
    whereOrWhenZh: '通过拖拉机车尾标准的 9 针黑色圆形 ISOBUS 防水插座连接拖拉机与智能农具，在平板中启用 UT（通用终端）和 TC（任务控制器）功能。',
    faeTipZh: '欧美高端经销商非常看重 ISOBUS 兼容性！排查 ISOBUS 连不上农具时，先确认客户是否已购买激活 ISOBUS 软件授权码，再检查车尾 9 针线束和终端电阻是否接好。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '拖拉机与兼容播种机/喷雾机通过标准 ISOBUS 协议互联，实现一屏统管各类农具。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '支持 ISOBUS 通用终端（UT）的显示平板可直接呈现农具参数与实时控制按钮。',
      },
    ],
  },
  'd-20': {
    whatIsItZh: '依托 ISOBUS 的两大高阶精准农业功能：Section Control（分段控制）能自动开关喷杆/播种机单个区段；Variable Rate（变量作业）能按农田肥力处方图自动调节撒肥播量。',
    purposeZh: '拖拉机斜着开进已喷过药的地头或楔形田角时，系统自动把压过界的那几段喷头咔哒关掉，肥沃处少施肥、贫瘠处多施肥，平均能帮大农场省下 5%–15% 农资！',
    whereOrWhenZh: '高级植保喷药、精量播种和大型撒肥车作业时使用，需平板导入边界/处方图并通过 ISOBUS 任务控制器（TC-SC / TC-GEO）下发给农具。',
    faeTipZh: '客户反馈分段控制开关慢半拍（提前关或晚关导致留缝），重点核对两项参数：农具前后挂接距离（天线到喷头的真实米数）以及阀门开关延时（valve delay 毫秒数）。',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '搭载 ISOBUS 分段控制的宽幅喷雾机与精播机，可按定位自动精准启停单个区段。',
      },
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '开启自动分段控制后，即使在斜向地头也能彻底消灭重复喷药与重叠播撒浪费。',
      },
    ],
  },

  // ==================== E 组：故障排查（e-01 ~ e-20） ====================
  'e-01': {
    whatIsItZh: '像医生给病人“望闻问切”一样，通过系统化排查步骤一步步排除干扰项、精准锁定农机故障原因的核心工作流程。',
    purposeZh: '避免盲目猜原因或乱拆硬件换件，用最短通话/现场时间把问题拆分成“供电 → 定位 → 机械/参数 → 软件”四层迅速破案。',
    whereOrWhenZh: '贯穿你作为海外 FAE 的每一通远程支持电话、每一个工单邮件和每一次农场现场维修。',
    faeTipZh: '软件技术支持转 FAE 的天生优势就是“二分法排查思维”！记住黄金顺序：先问基础信息与现象 → 确认故障前改过什么 → 先查最易验证的供电/信号/参数，最后再怀疑硬件损坏。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '海外 FAE 在田边手持平板与电脑系统排查农机故障的标准工作实景。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '排障前先在脑中拆分系统四大子链路：供电线束、定位信号、传感器与执行电机。',
      },
    ],
  },
  'e-02': {
    whatIsItZh: '系统自检发现异常后在控制平板顶部弹出的具体报错编号（如 E102）或红色告警横幅，相当于软件里的 Exception Error Code。',
    purposeZh: '直接把抽象的“不好用/没反应”精确指向具体故障模块（如电机失联、轮角超限、电压过低），极大缩短定位时间。',
    whereOrWhenZh: '常在点击启用自动驾驶失败、传感器掉线或电机过载瞬间弹出，历史告警也可在诊断记录页回查。',
    faeTipZh: '遇到客户说“点启用没反应”，立刻用场景 14 话术追问："Is there any error code on the screen? Please read it to me." 拿到精确报错码或拍照截图，胜过聊十分钟！',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '控制平板顶部状态栏与弹窗区会第一时间显示系统故障码与红色报警提示。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '对照官方故障码排查手册核查告警含义，可快速区分软件条件不足还是硬件断路。',
      },
    ],
  },
  'e-03': {
    whatIsItZh: '控制平板后台自动持续记录的系统运行“黑匣子流水账”，里面存着每秒的卫星星历、RTK 差分状态、轮角读数、CAN 通信和报错堆栈。',
    purposeZh: '当远程电话里复现不了偶发故障，或者疑似底层固件 Bug 时，把日志文件发给深圳研发团队，工程师能像回放录像一样还原精确根因。',
    whereOrWhenZh: '在平板“设置 → 诊断/关于 → 导出日志”中插入 U 盘拷出，或联网一键上传至云端工单系统。',
    faeTipZh: '让客户导日志时务必顺口问清“故障大概发生在当地几点几分（精确到小时）”，不然研发面对几百兆整周日志无从下手，会直接打回工单！',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '现场或远程收集控制平板导出的日志文件，是排查偶发疑难与升级研发的必备证据。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '通过显示终端的系统诊断菜单即可一键将完整运行日志导出至 U 盘或邮件附件。',
      },
    ],
  },
  'e-04': {
    whatIsItZh: '现场技师用手机拍下的控制平板关键页面截图（GNSS 状态页、关于版本页、设置页），以及 10–15 秒钟拖拉机作业或方向盘抖动的短视频。',
    purposeZh: '跨越语言和口音障碍的最强利器！一张清晰的状态页截图能同时告诉你卫星数、RTK 状态、差分龄期和版本号，十秒看穿问题。',
    whereOrWhenZh: '海外客户口音太重、田间柴油机噪音太大，或者邮件处理工单的起手第一步。',
    faeTipZh: '索要视频时教对方一个技巧：拍画龙或电机故障时，把手机架在驾驶室里同时拍到“方向盘动作 + 平板屏幕横向偏差数字”，一眼就能看出是电机抖还是定位飘！',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '一张清晰的 GNSS 状态与作业页面截图，能让远程 FAE 瞬间掌握全部关键定位指标。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '通过 WhatsApp 或邮件收集现场照片、截图与短视频，是跨时区高效协作的标准动作。',
      },
    ],
  },
  'e-05': {
    whatIsItZh: 'Software Version 指平板上运行的安卓控制 App 软件版本号；Firmware Version 指烧录在电机、接收机、IMU 等底层硬件芯片里的嵌入式固件版本号。',
    purposeZh: '判断设备是不是太旧缺新功能、有没有踩中已知旧版本 Bug，以及平板软件和底层各硬件模块之间的通信协议版本匹不匹配。',
    whereOrWhenZh: '全套版本号集中列在平板的“Settings → About（关于）”页面里，开单必查。',
    faeTipZh: '极高频踩坑：经销商只升了平板 App，却忘了同步升级电机或 IMU 底层固件，导致开机报模块不兼容！核对版本时务必看全“平板 + 接收机 + 电机 + IMU”四项版本。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '进入显示终端的 About 页面即可同时核对顶层控制软件与底层各模块固件版本号。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '版本不匹配是升级后突发异常的头号原因，对照官方配套矩阵表可快速确认。',
      },
    ],
  },
  'e-06': {
    whatIsItZh: '把平板控制软件或底层硬件模块（接收机、电机、IMU）刷写到更高版本号的操作，就像给手机升级系统修复 Bug 和加新功能。',
    purposeZh: '修复已知定位或转向缺陷、新增对新机型/ISOBUS 农具的兼容支持，或优化控制算法让直线更稳。',
    whereOrWhenZh: '可通过 4G/Wi-Fi 在线 OTA 推送更新，或把官方安装包放进 U 盘带去无网农场本地离线升级。',
    faeTipZh: '三大保命嘱咐每次升级必说：① 先备份田块边界和车辆参数；② 拖拉机必须停稳挂 Park、电瓶电量充足；③ 升级约需 10 分钟，期间绝对不能关钥匙断电，否则会变砖！',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '在农场现场通过 U 盘或电脑执行离线固件升级，全程需确保拖拉机静止与供电稳定。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '显示终端推送升级进度条期间切勿切断电瓶电源，待全部子模块同步刷完再重启。',
      },
    ],
  },
  'e-07': {
    whatIsItZh: '当刚升级的新版本固件在某台特殊拖拉机上闹脾气出现兼容性异常时，把软件或固件降级退回到“之前稳定好用版本”的救急操作。',
    purposeZh: '农忙抢种抢收窗口期一刻值千金！来不及等研发发新补丁时，先安全回退到稳定旧版让农户立刻恢复干活，保住农时和口碑。',
    whereOrWhenZh: '升级后立刻出现以前没有的报错、死机或标定异常，且核对参数无误时按官方降级指引执行。',
    faeTipZh: '千万别盲目强刷旧安装包，不同版本间的数据库结构或底层协议可能有不可逆变更；回退前先确认官方手册的降级步骤，并记得把异常日志留档交研发复盘。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '升级新固件触发农忙突发兼容异常时，按手册安全执行版本回退是最稳妥的应急手段。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '回退至稳定软件与固件组合后，务必做一次断电重启并抽查关键车辆参数是否完好。',
      },
    ],
  },
  'e-08': {
    whatIsItZh: 'Reboot / Restart 是软重启平板软件；Power Cycle（断电重启）则是彻底关钥匙切断整车套件电源、静等 30 秒电容放完电后再重新上电冷启动。',
    purposeZh: '清空死锁的软件进程、重置卡死的 CAN 总线通信节点与 4G 模块，能直接秒杀一大半偶发性的屏幕卡顿、电机失联和模块无响应。',
    whereOrWhenZh: '排障遇到“屏幕卡住、按键没反应、刚换完线束还没识别到设备、或固件刚升完”时第一步就做。',
    faeTipZh: '告诉客户做 Power Cycle 时一定要强调 "wait 30 seconds"！农机主控板和大电机里电容存电不少，秒关秒开根本没彻底断电复位。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '系统界面卡顿或模块通信偶发僵死时，完整断电重启可令终端与底盘节点重新握手。',
      },
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '彻底断电重启需关闭点火开关（必要时断开主电源）等待 30 秒让线束后端模块完全掉电。',
      },
    ],
  },
  'e-09': {
    whatIsItZh: '把控制平板的所有软件设置、参数、缓存甚至本地数据全部清空，恢复成刚出厂拆箱时的纯净空白状态。',
    purposeZh: '当系统配置文件损坏、或者某台演示机被无数人改乱参数怎么调都不对劲时，用来彻底清零重来。',
    whereOrWhenZh: '仅作为排障的最后兜底手段，或者把旧演示机转交新客户前清数据使用。',
    faeTipZh: '千万别一上来就让老客户做 Factory Reset！农户平板里存着几十块地的边界和历史 AB 线，直接重置会气炸客户——执行前必须先导 U 盘或云端备份！',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '执行恢复出厂设置前，务必先确认显示终端内的田块边界与车辆参数档案已完成备份。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '恢复出厂设置仅作兜底方案，重置后需重新录入车辆尺寸并完成整套标定流程。',
      },
    ],
  },
  'e-10': {
    whatIsItZh: '多针航空插头没插到底、锁环没拧死、电瓶接线柱锈蚀松动，或者插头里面进水氧化，造成电路“似连非连、一颠就断”。',
    purposeZh: '解释农机售后里最令人抓狂的“偶发性幽灵故障”——在平地停着好好的，一下地颠两下就报电机失联、轮角跳数或平板重启。',
    whereOrWhenZh: '最高发于三大震动和泥水重灾区：前桥轮角传感器插头、方向盘下方电机主接头、以及电瓶正负极桩头。',
    faeTipZh: '现场排查接触不良最管用的一招叫“抖线测试（wiggle test）”：通电盯着屏幕传感器读数，用手轻轻晃动各个接头，哪个一晃读数就跳或报警，真凶就是它！',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '检查防水多针接头卡扣是否旋紧到位、内部针脚有无歪斜进泥，是排除接触不良的关键。',
      },
      {
        image: 'wheel-angle-sensor.webp',
        captionZh: '前桥轮角传感器接头长期经受泥水与震动，最易出现松动氧化导致角度读数时断时续。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '现场排障通过逐一拔插检查、清洁氧化针脚并重新锁紧接头，常能立竿见影消除故障。',
      },
    ],
  },
  'e-11': {
    whatIsItZh: '电工排障最基础的两个电路病症：Open Circuit（断路）是电线中间磨断/没接通，电流过不去；Short Circuit（短路）是正负极意外碰在一起，瞬间大电流烧爆保险丝。',
    purposeZh: '用万用表通断档和电压档快速锁定线束物理损坏点，分清是换根线束就能解决，还是内部主板真的烧了。',
    whereOrWhenZh: '电源线保险丝一插上就立刻熔断（典型短路），或者传感器供电脚测出来 0 伏特（典型断路）。',
    faeTipZh: '拖拉机线束常在驾驶室铁皮穿线孔边缘或前桥转向拉扯处磨破外皮碰铁搭铁短路！换新保险丝前一定先查清短路点，别换一个烧一个。',
    visuals: [
      {
        image: 'imu-wiring-harness.webp',
        captionZh: '排查主线束外皮有无磨损露铜（防对车架短路）及保险丝与端子通断（防断路）。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '工程师利用万用表测量线束两端阻值与对地导通，快速判定是否存在断路或短路。',
      },
    ],
  },
  'e-12': {
    whatIsItZh: '拖拉机沿直线自动驾驶时不是稳稳走直，而是像喝醉酒一样左扭一下、右扭一下持续“画 S 弯”（画龙 / 左右振荡摆动）。',
    purposeZh: '农机自动驾驶现场投诉率前二的典型运动异常，直接导致种出来的作物歪歪扭扭、机手坐驾驶室里晃得头晕。',
    whereOrWhenZh: '刚装完新机第一次下地试车、车速提快到 10 km/h 以上，或老旧拖拉机前桥间隙变大时高频出现。',
    faeTipZh: '听到画龙按“三板斧”排查：① 首选把 Steering Gain（转向增益）每次调低 10–15 点试车；② 检查前轮机械间隙（steering play）、支架松动和左右胎压；③ 复核轴距与轮角/电机标定。',
    visuals: [
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '航拍对比直觉展示拖拉机画龙（Zigzag / Oscillate）的 S 形摆动轨迹与笔直轨迹差异。',
      },
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '转向增益过高或机械存在虚位时，电动方向盘会频繁左右过调修正引发持续画龙。',
      },
    ],
  },
  'e-13': {
    whatIsItZh: '拖拉机本身走得很平顺不画龙，但整条作业轨迹相对目标位置系统性地歪向左侧或右侧十几二十厘米（整体偏移 / 缓慢漂移）。',
    purposeZh: '区别于左右晃动的“画龙”，用来精准定性“走得直、但位置偏”的故障现象，让排查直奔几何参数或定位源。',
    whereOrWhenZh: '平地往返两趟出现一宽一窄、上斜坡就往下坡偏，或次日复用去年导航线发现整体平移时出现。',
    faeTipZh: '记住判断口诀：往返掉头后偏移翻倍变交替宽窄行 → 查天线/农具左右偏移和 IMU 零点；只在斜坡偏 → 查天线高度和地形补偿；隔夜全田同向整体平移 → 查基站有没有被挪动或换了不同 CORS 坐标系！',
    visuals: [
      {
        image: 'overlap-skip-comparison.webp',
        captionZh: '系统性偏移（Offset / Drift）在田间表现为整条作业带偏离理想位置导致错位重漏。',
      },
      {
        image: 'tractor-types-params.webp',
        captionZh: '核对天线左右偏移与农具偏移测量值，是排查规律性整体偏移的首要步骤。',
      },
      {
        image: 'tractor-calibration-angles.webp',
        captionZh: '坡地出现单向偏移时，须检查天线高度参数并重新执行 IMU 地形补偿标定。',
      },
    ],
  },
  'e-14': {
    whatIsItZh: '控制平板画面彻底定格不动、点触摸屏毫无反应，类似手机或电脑死机卡死（Freeze / Hang）。',
    purposeZh: '准确描述人机界面软件异常，区别于“整机黑屏没电”，便于指导对应恢复和收集崩溃日志。',
    whereOrWhenZh: '加载超大规模复杂田块文件、存储空间爆满、高温暴晒降频，或旧版本软件内存泄漏时可能发生。',
    faeTipZh: '先引导客户做一次完整断电重启（Power Cycle）恢复作业，接着一定要追问“死机前刚点了什么功能”、核查软件版本并导出崩溃日志，避免明天播种时再次死机。',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '触摸屏卡顿无响应时先长按重启或断电重启，恢复后核查软件版本与剩余存储空间。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '如死机反复复现，需及时导出系统崩溃日志供研发分析内存占用或兼容性问题。',
      },
    ],
  },
  'e-15': {
    whatIsItZh: '控制平板或转向电机因为环境暴晒酷热、散热不良或长时间满负荷堵转，温度飙升触发过温降频或自动停机保护。',
    purposeZh: '保护精密电子元件和电机线圈不被高温烧毁，同时也是排查夏季“干两小时就卡顿或电机突然掉线”的常见环境因素。',
    whereOrWhenZh: '夏季澳洲、巴西或美国南部 40℃ 烈日下的敞篷/无空调拖拉机驾驶室内最容易遇到。',
    faeTipZh: '安装平板时尽量别贴着毫无遮阴的前挡风玻璃暴晒，提醒机手开驾驶室空调或给平板配遮阳挡；如果电机烫手报过热，重点查拖拉机原车液压转向是不是太沉重导致电机一直超负荷硬掰！',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '控制平板安装在驾驶室合理遮阴通风处，可避免夏季暴晒引发过热降频或死机。',
      },
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '若电动方向盘外壳异常发烫，需排查原车转向液压阻力过大或电机机械卡滞问题。',
      },
    ],
  },
  'e-16': {
    whatIsItZh: '用来顶替疑似损坏部件的全新/完好替换件（Replacement Part），或经销商仓库常备的备用配件（Spare Part，如备用线束、保险丝、轮角传感器）。',
    purposeZh: '既是售后“交叉替换法（Swap Test）”验证故障最干脆的手段，也是保障海外农场农忙不停工的救命稻草。',
    whereOrWhenZh: '远程排查怀疑某硬件损坏、问经销商手头有没有备件可以替换测试，或确认硬件坏掉准备从深圳/海外仓补发新件时使用。',
    faeTipZh: '给海外新经销商做培训时，强烈建议他们常备几套易损小备件（轮角传感器、主线束、天线和保险丝），农忙季半小时换上比跨国空运等一周口碑好一万倍！',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '套件采用高度模块化设计，电机、传感器、天线与线束均可作为独立备件快速替换。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '现场使用完好备件做“交叉替换测试”，可几分钟内一锤定音锁定坏件。',
      },
    ],
  },
  'e-17': {
    whatIsItZh: '厂商对硬件设备提供的质保期承诺（通常为 1–2 年），在保修期内非人为损坏的硬件故障由公司免费维修或免费补发替换件。',
    purposeZh: '明确售后换件费用归属，快速安抚遇到硬件故障的海外经销商与农户，维护品牌信任度。',
    whereOrWhenZh: '确诊硬件损坏后，根据平板或部件上的序列号（SN）在售后系统查询出厂/激活日期确认是否在保。',
    faeTipZh: '确认在保后第一时间大方告知对方 "This part is under warranty. We\'ll send a replacement."；同时注意区分人为进水、拉断线束或接反电源烧毁这类过保/非质保情形，沟通时保持客气专业。',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '核对套件主控平板、电机与接收机机身序列号（SN），即可在系统内核验质保状态。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '经 FAE 排查实锤硬件故障且在保修期内，即可迅速启动免费替换件发货流程。',
      },
    ],
  },
  'e-18': {
    whatIsItZh: 'Return Merchandise Authorization（退货维修授权），跨国售后里把坏件退回检测维修或申请质保换新必须走的正规单号流程。',
    purposeZh: '让坏件回收、新件补发、海关清关和研发质量追溯全部有账可查，防止发错件或跨国退货被海关扣留征重税。',
    whereOrWhenZh: '确认需要退回故障平板、接收机或电机，或向供应链/售后部申请发替换件时发起填写。',
    faeTipZh: '填 RMA 表单最容易漏掉三样关键信息：① 坏件清晰序列号照片；② 故障现象与排查记录总结；③ 清晰收货地址与联系人电话。一次收齐能省掉来回三四封拉扯邮件！',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '确认硬件失效后收集序列号照片与排障日志，提交规范 RMA 返修单加速换件审批。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '返修通常只需拆下确诊损坏的单个模块寄回，无需将整车其余完好部件全部拆卸。',
      },
    ],
  },
  'e-19': {
    whatIsItZh: 'Root Cause 是引发故障的真正底层“病根”；Workaround 是在彻底治好病根前，先让客户能临时凑合把地种完的“应急绕行方案”。',
    purposeZh: '海外农机支持的核心智慧：查病根可能要研发看两天日志，但先给一个安全可靠的临时方案（如手动重连 NTRIP、回退旧版或切本地基站）能立刻保住客户农时！',
    whereOrWhenZh: '问题复杂需要升级研发分析，或者在给大经销商写事故复盘报告（Root Cause Analysis）时天天用到。',
    faeTipZh: '只要当场无法根治，回复话术一定把两个词成对用："While R&D investigates the root cause, here is a workaround you can use today..." 客户满意度会瞬间拉满。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '面对疑难故障先提供应急临时方案恢复田间作业，再携日志彻底追查底层根因。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '典型临时方案示例：软件偶发断链时先手动重连 NTRIP 或切备用挂载点保障抢收进度。',
      },
    ],
  },
  'e-20': {
    whatIsItZh: '一线 FAE 已经排除了接线、参数、标定和环境问题，确认疑似底层软件 Bug 或硬件设计缺陷，把整理好的完整工单和证据移交给深圳研发团队深挖。',
    purposeZh: '打通“海外一线田间 ↔ 深圳研发总部”的技术闭环，既解决单个客户的疑难杂症，也推动下一版固件永久修复此类问题。',
    whereOrWhenZh: '常规排障手段穷尽仍无法复现或解决，例如特定版本软件崩溃、新品牌拖拉机 ISOBUS 报文不兼容等场景。',
    faeTipZh: '千万别当“甩手传话筒”只丢给研发一句“客户说不好用”！合格的升级单必须打包五件套：设备 SN、各模块版本号、清晰复现步骤、精确到分钟的日志文件、以及现场视频/截图。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '一线排查排除常规配置与接线隐患后，打包日志与复现视频规范升级给研发团队。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '升级研发前务必采集齐显示终端 About 版本截图、报错画面与对应时间点日志。',
      },
    ],
  },

  // ==================== F 组：商务与沟通（f-01 ~ f-11） ====================
  'f-01': {
    whatIsItZh: '丰疆智能在海外各国的本地合作伙伴：Distributor 通常是国家级总代理/大批发商，Dealer 是遍布农业小镇、直接面向农民卖机器和装机的本地经销商。',
    purposeZh: '你是海外 FAE，平时 80% 的电话、邮件、培训和出差对接对象其实不是零散农民，而是这些经销商手下的本地技术员！教会一个经销商，等于帮了上百个农场。',
    whereOrWhenZh: '几乎每天都在和德国、波兰、澳洲、巴西、美国的经销商老板及售后技师打交道。',
    faeTipZh: '和海外经销商打交道要做到“赋能而非包办”：现场装第一台车你亲手示范，第二台车让经销商技师动手你在旁边指导，这样你回国后他们自己就能独立服务当地农民。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '海外 FAE 在当地经销商车间与农场一线手把手带教经销商技师开展装机与排障。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '向海外分销商团队系统讲解自动驾驶套件组成、备件管理与标准售后支持流程。',
      },
    ],
  },
  'f-02': {
    whatIsItZh: '最终真正花钱买设备、每天开着拖拉机在地里干活的终端使用者——农民/农场主（北美、澳洲更常礼貌地尊称大农场主为 Grower“种植户”）。',
    purposeZh: '理解终端用户的真实痛点：他们不在乎复杂算法术语，只关心“好不好上手、能不能走直、农忙时坏了谁能最快帮我修好”。',
    whereOrWhenZh: '陪同经销商上门拜访农场、做田间演示（Demo），或农忙紧急排障三方拉群通话时直接接触。',
    faeTipZh: '直接和农场主说话时尽量少甩英文缩写（如别连说一堆 NTRIP/IMU/WAS），多用动作化大白话（比如 "Wait until the satellite icon turns green"），而且务必尊重大农场里的安全规矩！',
    visuals: [
      {
        image: 'farm-implements-isobus.webp',
        captionZh: '终端农户最关心的是播种、喷药与收割等核心农活是否省力、精准且不耽误农时。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '简洁直观的驾驶室控制界面让一线机手无需深厚技术背景也能迅速上手自动驾驶。',
      },
    ],
  },
  'f-03': {
    whatIsItZh: '每接到一次海外客户报障或技术咨询，在公司售后系统（如 Zendesk / Jira / CRM）里创建的一条带唯一编号（如 Case #12345）的跟踪工单。',
    purposeZh: '防止跨时区多客户并行处理时把谁的车、什么问题、做到哪一步搞混，也让公司团队随时接力跟进、沉淀故障知识库。',
    whereOrWhenZh: '写技术支持邮件时，永远把 `[Case #12345]` 放进邮件标题最前面，形成清晰可检索的沟通记录。',
    faeTipZh: '一封邮件最好只追踪一个 Case，结案前把最终根因和解决步骤完整写进工单备注——半年后再碰到同款拖拉机同样毛病，搜一下工单 10 秒钟就能抄答案！',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '从田间报障、远程采集日志到结案复盘，每个技术支持案例均围绕工单号全链路闭环。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '新建工单时规范登记终端序列号、拖拉机型号与软件版本，可大幅提升后续排查效率。',
      },
    ],
  },
  'f-04': {
    whatIsItZh: '通过远程桌面工具（如 TeamViewer / AnyDesk / 丰疆内置远程协助）或视频通话，你人在深圳办公室却能直接看到甚至操作海外拖拉机上的平板屏幕。',
    purposeZh: '省掉动辄飞十几小时的跨国差旅费，15 分钟内跨越大洋帮波兰或澳洲田里的拖拉机把 NTRIP、车辆参数和转向增益调好。',
    whereOrWhenZh: '接到工单后，纯靠语音/邮件说不清菜单位置或怀疑参数填错时，第一时间邀约开一场远程协助会话。',
    faeTipZh: '开远程会话前先确认拖拉机上的平板连着稳定的 4G 或手机热点；操作对方屏幕时一边点一边用短句英文念出来（如 "Now I\'m tapping Vehicle Settings"），让对方看得明白学得会！',
    visuals: [
      {
        image: 'display-terminal-cab.webp',
        captionZh: '远程协助会话可直接投屏或接入驾驶室平板画面，实时核对参数并逐步引导操作。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '远程支持无法解决的复杂装机或疑难硬件故障，再由 FAE 联动经销商开展现场处置。',
      },
    ],
  },
  'f-05': {
    whatIsItZh: '你亲自背上工具包飞到海外，开车下到客户农场或经销商维修车间里，面对面动手装机、标定、试车和排障的现场技术支持。',
    purposeZh: '攻克远程搞不定的新机型首台适配、大型农机展会装车、重点大客户交付验收，以及和核心经销商建立面对面的铁哥们信任关系。',
    whereOrWhenZh: '这就是招聘 JD 里“每年海外出差约 6 个月”的核心工作形态，常驻欧美澳巴各地农场与经销商基地。',
    faeTipZh: '出发去农场现场前一定要列好“随身百宝箱清单”：万用表、卷尺、常用内六角/扳手、U 盘（存好各版本稳定固件和手册）、转接头、防晒霜和工装鞋！',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '海外 FAE 深入农场现场开展实车安装检查、测试诊断与面对面技术交付实景。',
      },
      {
        image: 'tractor-types-params.webp',
        captionZh: '面对当地特殊或首次适配的新机型拖拉机，现场实地测量尺寸与试车最为直观可靠。',
      },
    ],
  },
  'f-06': {
    whatIsItZh: 'Training Session 是面向经销商技师的系统化产品教学课（通常上午室内讲 PPT，下午车间实操装车）；Demo 是开着装好设备的拖拉机下地跑直线给意向客户看效果的产品演示。',
    purposeZh: 'Training 决定经销商能不能独立做好售后、把你从琐碎工单里解放出来；Demo 的直线稳不稳、U-turn 帅不帅，直接决定客户当场下不下订单！',
    whereOrWhenZh: '新签约海外代理商启动会、新品发布巡演、以及海外大型农机展会和田间开放日（Field Day）。',
    faeTipZh: '铁律：做公开 Demo 前一天务必自己悄悄把演示拖拉机开到那块演示田里完整跑两遍（确认 RTK 秒 Fix、不画龙、U-turn 不撞障碍物），永远不要在几十个客户围观下第一次开机！',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '室内培训课常从拆箱展示全套自动驾驶组件入手，逐一讲清各部件角色与接线逻辑。',
      },
      {
        image: 'guidance-lines-field.webp',
        captionZh: '田间实车 Demo 通过演示笔直 A-B 线与丝滑自动地头转弯，最直观打动海外客户。',
      },
    ],
  },
  'f-07': {
    whatIsItZh: '事情沟通完、调完参数或转给研发之后，你主动按约定时间再发邮件或打电话回来确认进展和最终效果的“闭环跟进”动作。',
    purposeZh: '区分普通客服和顶级海外 FAE 的分水岭：就算问题当下还没彻底解决，定期主动同步一句进度，客户就会觉得非常靠谱安心；反之石沉大海最容易引发投诉。',
    whereOrWhenZh: '挂完排障电话后发一封总结邮件、研发分析日志次日同步进展、换件签收三天后回访确认作业是否一切顺畅。',
    faeTipZh: '把场景 20 的收尾金句养成肌肉记忆："I\'ll follow up with an email. Thanks for your time!" 并在日历里给自己设一个次日提醒，绝不让任何工单烂尾。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '排查完成后通过规范邮件或消息回访确认田间复测结果，是专业 FAE 的标准闭环习惯。',
      },
      {
        image: 'display-terminal-cab.webp',
        captionZh: '跟进回访时顺手确认客户端作业精度、版本状态与剩余小问题，提前化解潜在二次报障。',
      },
    ],
  },
  'f-08': {
    whatIsItZh: 'Schedule 是和跨时区的海外客户提前敲定远程通话、培训或现场拜访的准确日期和时间；Reschedule 是因为下雨泥泞无法下地或航班变动而协商改期。',
    purposeZh: '在横跨欧洲（-6/-7 小时）、澳洲（+2/+3 小时）、北美/巴西（-11/-13 小时）的时差下，高效对齐双方时间，避免放鸽子或半夜白等。',
    whereOrWhenZh: '农田作业极其看老天脸色，一场大雨农田变泥潭就必须立刻把原定田间标定或 Demo 改期。',
    faeTipZh: '约跨国会议时间千万别只写“明天下午 3 点”！永远同时写明双方时区（例如 "15:00 Beijing Time / 08:00 Berlin CET"），一次彻底杜绝时差乌龙。',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '海外农场现场支持高度依赖天气与农时窗口，合理排期与灵活改期是日常必备协调能力。',
      },
      {
        image: 'rtk-base-station-tripod.webp',
        captionZh: '如遇暴雨大风不宜户外架站标定或田间演示，应提前与经销商协商改期或改做室内培训。',
      },
    ],
  },
  'f-09': {
    whatIsItZh: '把整套设备或质保替换件通过国际快递（DHL、FedEx、UPS）或空运海运从中国/海外仓发出，并同步可实时追踪包裹轨迹的物流单号（Tracking Number）。',
    purposeZh: '让焦虑等待备件下地播种的海外经销商心里有底，能自己随时查包裹清关到哪一步了、哪天能送到农场。',
    whereOrWhenZh: '确认质保换件审批通过、仓库打包交给快递承运商后，第一时间在工单邮件里把物流单号发给客户。',
    faeTipZh: '发货前一定让对方二次核对收货人邮编、手机号和公司税号（欧洲常需 EORI/VAT 号用于清关），漏填税号包裹卡在当地海关一周不动最让人头疼！',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '整机套件与独立替换备件发出后，第一时间同步国际快递单号方便海外经销商清关签收。',
      },
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '售后工单不仅止步于技术定位，盯紧备件发货与物流签收同样是完整交付的关键一环。',
      },
    ],
  },
  'f-10': {
    whatIsItZh: '从下单（或提交换件申请）那一刻起，一直到工厂备货、定制生产、打包并具备发货条件为止所需的“准备周期 / 交货时间”。',
    purposeZh: '帮助海外经销商提前规划装机排期和旺季备货，尤其是冷门老拖拉机需要定制方向盘花键或支架时，必须如实告知合理交期。',
    whereOrWhenZh: '经销商催问“我订的 5 套定制支架/替换电机几天能发出来”时用于管理预期。',
    faeTipZh: '海外商务沟通大忌是拍胸脯乱许诺“明天一定发”结果跳票！查准仓库真实排产后留出 1–2 天缓冲报合理 Lead Time（如 5–7 business days），提前发出反而赢得好评。',
    visuals: [
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '标准套件通常现货快发，但特殊车型定制支架与花键套往往需要额外的生产交期（Lead Time）。',
      },
      {
        image: 'steering-wheel-motor.webp',
        captionZh: '不同年份冷门拖拉机的方向盘转接花键如需定制加工，务必提前向经销商同步准确交期。',
      },
    ],
  },
  'f-11': {
    whatIsItZh: 'Estimated Time of Arrival（预计到达时间），国际物流、出差航班和商务沟通里超高频的三字母简称。',
    purposeZh: '用最简洁专业的一句话告诉客户“备件包裹预计哪天送到门口”，或者告诉来机场接你的海外经销商“我的航班预计几点落地”。',
    whereOrWhenZh: '既用于回复备件快递预计送达日（如 "ETA in Brisbane is Friday"），也用于出差赶路通知当地同事你几点能到农场。',
    faeTipZh: '学会在邮件和 WhatsApp 里自然用出 ETA（比如 "Could you share the ETA?" 或 "My ETA at the farm is 9:30 AM"），瞬间自带资深国际工程交付的专业气场！',
    visuals: [
      {
        image: 'fae-diagnostics-field.webp',
        captionZh: '无论是跨国备件物流还是海外出差赴农场支援，及时同步 ETA 能让本地伙伴高效统筹排程。',
      },
      {
        image: 'autosteer-kit-overview.webp',
        captionZh: '结合仓库发货交期与国际快递运输时长，为经销商提供清晰的替换件预计到货时间（ETA）。',
      },
    ],
  },
};
