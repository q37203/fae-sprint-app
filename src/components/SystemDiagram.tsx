import { useMemo, useState } from 'react';
import {
  Volume2,
  Square,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Radio,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';
import { CORE_PRINCIPLE, SYSTEM_NODES } from '../data';
import { useApp } from '../context/AppContext';
import { speakText, stopSpeaking } from '../lib/speech';
import type { SystemNodeInfo } from '../types';

const NODE_ORDER = [
  'satellites',
  'base',
  'receiver',
  'imu',
  'was',
  'display',
  'motor',
] as const;

type NodeId = (typeof NODE_ORDER)[number];

interface NodeLayout {
  id: NodeId;
  x: number;
  y: number;
  w: number;
  h: number;
  shortZh: string;
  shortEn: string;
  tag: string;
}

const NODE_LAYOUTS: NodeLayout[] = [
  {
    id: 'satellites',
    x: 44,
    y: 18,
    w: 262,
    h: 72,
    shortZh: 'GNSS 卫星',
    shortEn: 'GNSS Satellites',
    tag: 'L1 / L2 / L5',
  },
  {
    id: 'base',
    x: 414,
    y: 18,
    w: 262,
    h: 72,
    shortZh: '基准站 / NTRIP',
    shortEn: 'Base Station / CORS',
    tag: 'RTCM 差分',
  },
  {
    id: 'imu',
    x: 16,
    y: 142,
    w: 204,
    h: 78,
    shortZh: '姿态传感器 IMU',
    shortEn: 'IMU Sensor',
    tag: '地形补偿',
  },
  {
    id: 'receiver',
    x: 238,
    y: 142,
    w: 244,
    h: 78,
    shortZh: 'GNSS 接收机 / 天线',
    shortEn: 'GNSS Receiver',
    tag: 'RTK 解算',
  },
  {
    id: 'was',
    x: 500,
    y: 142,
    w: 204,
    h: 78,
    shortZh: '轮角传感器 WAS',
    shortEn: 'Wheel Angle Sensor',
    tag: '转角反馈',
  },
  {
    id: 'display',
    x: 168,
    y: 274,
    w: 384,
    h: 78,
    shortZh: '显示终端 / 导航控制器',
    shortEn: 'Display Terminal & Controller',
    tag: '核心大脑 · 路径规划',
  },
  {
    id: 'motor',
    x: 188,
    y: 394,
    w: 344,
    h: 64,
    shortZh: '电动转向电机',
    shortEn: 'Electric Steering Motor',
    tag: '执行纠偏',
  },
];

interface EdgeDef {
  id: string;
  from: NodeId;
  to: NodeId;
  d: string;
  label: string;
  labelX: number;
  labelY: number;
  dashed?: boolean;
}

const EDGES: EdgeDef[] = [
  {
    id: 'sat-rec',
    from: 'satellites',
    to: 'receiver',
    d: 'M 175 90 L 175 114 L 315 114 L 315 136',
    label: '卫星信号',
    labelX: 242,
    labelY: 114,
  },
  {
    id: 'base-rec',
    from: 'base',
    to: 'receiver',
    d: 'M 545 90 L 545 114 L 405 114 L 405 136',
    label: 'RTCM 差分',
    labelX: 478,
    labelY: 114,
    dashed: true,
  },
  {
    id: 'imu-disp',
    from: 'imu',
    to: 'display',
    d: 'M 118 220 L 118 247 L 252 247 L 252 268',
    label: '坡度姿态',
    labelX: 184,
    labelY: 247,
  },
  {
    id: 'rec-disp',
    from: 'receiver',
    to: 'display',
    d: 'M 360 220 L 360 268',
    label: '厘米级坐标',
    labelX: 360,
    labelY: 247,
  },
  {
    id: 'was-disp',
    from: 'was',
    to: 'display',
    d: 'M 602 220 L 602 247 L 468 247 L 468 268',
    label: '实时转角',
    labelX: 536,
    labelY: 247,
  },
  {
    id: 'disp-motor',
    from: 'display',
    to: 'motor',
    d: 'M 360 352 L 360 388',
    label: 'CAN 转向指令',
    labelX: 440,
    labelY: 372,
  },
];

export function SystemDiagram() {
  const { state } = useApp();
  const [selectedId, setSelectedId] = useState<string>('receiver');
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [copiedPrinciple, setCopiedPrinciple] = useState(false);

  const nodeMap = useMemo(() => {
    const map = new Map<string, SystemNodeInfo>();
    for (const node of SYSTEM_NODES) {
      map.set(node.id, node);
    }
    return map;
  }, []);

  const orderedNodes = useMemo(() => {
    const list: SystemNodeInfo[] = [];
    for (const id of NODE_ORDER) {
      const found = nodeMap.get(id);
      if (found) list.push(found);
    }
    for (const node of SYSTEM_NODES) {
      if (!NODE_ORDER.includes(node.id as NodeId)) {
        list.push(node);
      }
    }
    return list;
  }, [nodeMap]);

  const activeNode: SystemNodeInfo | undefined =
    nodeMap.get(selectedId) ?? orderedNodes[0];

  const activeIndex = orderedNodes.findIndex((n) => n.id === activeNode?.id);

  const handleSpeak = (key: string, text: string) => {
    if (!text.trim()) return;
    if (speakingKey === key) {
      stopSpeaking();
      setSpeakingKey(null);
      return;
    }
    setSpeakingKey(key);
    speakText(text, {
      accent: state.speech.accent,
      rate: state.speech.rate,
      engine: state.speech.engine,
      onEnd: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
      onError: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
    });
  };

  const handleStep = (delta: number) => {
    if (orderedNodes.length === 0) return;
    const nextIdx =
      (activeIndex + delta + orderedNodes.length) % orderedNodes.length;
    setSelectedId(orderedNodes[nextIdx].id);
  };

  const handleCopyPrinciple = async () => {
    try {
      await navigator.clipboard.writeText(CORE_PRINCIPLE.en);
      setCopiedPrinciple(true);
      window.setTimeout(() => setCopiedPrinciple(false), 1800);
    } catch {
      // 忽略剪贴板权限异常
    }
  };

  return (
    <div className="space-y-5">
      {/* 一句话原理高亮卡 */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-4 sm:p-5 dark:border-emerald-400/25 dark:from-emerald-500/15 dark:via-emerald-950/30 dark:to-zinc-900/60">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              一句话讲清农机自动驾驶原理（背熟这句！）
            </div>
            <p className="text-base font-medium leading-relaxed text-zinc-900 sm:text-lg dark:text-zinc-50">
              {CORE_PRINCIPLE.en}
            </p>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {CORE_PRINCIPLE.zh}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => handleSpeak('core-principle', CORE_PRINCIPLE.en)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                speakingKey === 'core-principle'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
              }`}
            >
              {speakingKey === 'core-principle' ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  停止朗读
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  朗读跟读
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCopyPrinciple}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white/80 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:bg-zinc-800"
              title="复制英文原理"
            >
              {copiedPrinciple ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  复制
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 主体：左侧可交互 SVG 系统图 + 右侧/下方节点详情卡 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* SVG 交互架构图面板 */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs xl:col-span-7 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                农机自动驾驶系统结构图
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                点击任意部件节点查看中英工作原理与现场排查要点
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-4 rounded bg-emerald-500" />
                数据流
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-500" />
                无线差分
              </span>
            </div>
          </div>

          {/* 快捷节点切换条（方便手机端精准点选） */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {NODE_LAYOUTS.map((item) => {
              const isSelected = activeNode?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {item.shortZh}
                </button>
              );
            })}
          </div>

          {/* 工程风响应式 SVG */}
          <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            <svg
              viewBox="0 0 720 472"
              className="h-auto w-full select-none"
              role="img"
              aria-label="农机自动驾驶系统结构图，包含7个可点击部件"
            >
              <defs>
                <pattern
                  id="fae-grid"
                  width="24"
                  height="24"
                  patternUnits="userSpaceOnUse"
                >
                  <circle
                    cx="1"
                    cy="1"
                    r="1"
                    className="fill-zinc-300/60 dark:fill-zinc-700/50"
                  />
                </pattern>
                <marker
                  id="arrow-muted"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1.5 L 9 5 L 0 8.5 z"
                    className="fill-zinc-400 dark:fill-zinc-500"
                  />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1.5 L 9 5 L 0 8.5 z"
                    className="fill-emerald-500 dark:fill-emerald-400"
                  />
                </marker>
              </defs>

              <rect width="720" height="472" fill="url(#fae-grid)" rx="12" />

              {/* 连线与数据流向箭头 */}
              {EDGES.map((edge) => {
                const isConnected =
                  activeNode?.id === edge.from || activeNode?.id === edge.to;
                return (
                  <g key={edge.id}>
                    <path
                      d={edge.d}
                      fill="none"
                      strokeWidth={isConnected ? 2.6 : 1.8}
                      strokeDasharray={edge.dashed ? '6 4' : undefined}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      markerEnd={
                        isConnected ? 'url(#arrow-active)' : 'url(#arrow-muted)'
                      }
                      className={
                        isConnected
                          ? 'stroke-emerald-500 transition-all duration-200 dark:stroke-emerald-400'
                          : 'stroke-zinc-400/80 transition-all duration-200 dark:stroke-zinc-600'
                      }
                    />
                    {/* 连线标签胶囊 */}
                    <rect
                      x={edge.labelX - 38}
                      y={edge.labelY - 10}
                      width="76"
                      height="20"
                      rx="10"
                      className={
                        isConnected
                          ? 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-950 dark:stroke-emerald-500/70'
                          : 'fill-white stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-700'
                      }
                      strokeWidth="1"
                    />
                    <text
                      x={edge.labelX}
                      y={edge.labelY + 3.5}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isConnected ? '600' : '500'}
                      className={
                        isConnected
                          ? 'fill-emerald-700 dark:fill-emerald-300'
                          : 'fill-zinc-500 dark:fill-zinc-400'
                      }
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {/* 7 个可点击部件节点 */}
              {NODE_LAYOUTS.map((node) => {
                const isSelected = activeNode?.id === node.id;
                const cx = node.x + node.w / 2;
                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${node.shortZh} ${node.shortEn}`}
                    onClick={() => setSelectedId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(node.id);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {/* 选中外发光描边 */}
                    {isSelected && (
                      <rect
                        x={node.x - 4}
                        y={node.y - 4}
                        width={node.w + 8}
                        height={node.h + 8}
                        rx="16"
                        fill="none"
                        strokeWidth="2.5"
                        className="stroke-emerald-400/60 dark:stroke-emerald-400/50"
                      />
                    )}

                    {/* 节点主体卡片 */}
                    <rect
                      x={node.x}
                      y={node.y}
                      width={node.w}
                      height={node.h}
                      rx="13"
                      strokeWidth={isSelected ? 2.2 : 1.4}
                      className={
                        isSelected
                          ? 'fill-emerald-600 stroke-emerald-500 transition-colors dark:fill-emerald-500/20 dark:stroke-emerald-400'
                          : 'fill-white stroke-zinc-300 transition-colors hover:stroke-emerald-400 dark:fill-zinc-900 dark:stroke-zinc-700 dark:hover:stroke-emerald-500'
                      }
                    />

                    {/* 左上状态点 */}
                    <circle
                      cx={node.x + 15}
                      cy={node.y + 16}
                      r="4"
                      className={
                        isSelected
                          ? 'fill-emerald-200 dark:fill-emerald-400'
                          : 'fill-emerald-500/80 dark:fill-emerald-500/70'
                      }
                    />

                    {/* 右上功能小标签 */}
                    <text
                      x={node.x + node.w - 12}
                      y={node.y + 19}
                      textAnchor="end"
                      fontSize="10"
                      fontWeight="600"
                      className={
                        isSelected
                          ? 'fill-emerald-100 dark:fill-emerald-300'
                          : 'fill-emerald-700/80 dark:fill-emerald-400/80'
                      }
                    >
                      {node.tag}
                    </text>

                    {/* 中文主标题 */}
                    <text
                      x={cx}
                      y={node.y + (node.h > 68 ? 42 : 38)}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      className={
                        isSelected
                          ? 'fill-white dark:fill-zinc-50'
                          : 'fill-zinc-900 dark:fill-zinc-100'
                      }
                    >
                      {node.shortZh}
                    </text>

                    {/* 英文副标题 */}
                    <text
                      x={cx}
                      y={node.y + (node.h > 68 ? 61 : 54)}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="500"
                      className={
                        isSelected
                          ? 'fill-emerald-100 dark:fill-emerald-300'
                          : 'fill-zinc-500 dark:fill-zinc-400'
                      }
                    >
                      {node.shortEn}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* 右侧 / 下方：选中节点详情面板 */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs xl:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          {activeNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                    <Radio className="h-3 w-3" />
                    NODE {activeIndex + 1}/{orderedNodes.length} ·{' '}
                    {activeNode.id}
                  </div>
                  <h4 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                    {activeNode.zh}
                  </h4>
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    {activeNode.en}
                  </p>
                </div>

                {/* 朗读英文术语按钮 */}
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(`node-en-${activeNode.id}`, activeNode.en)
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    speakingKey === `node-en-${activeNode.id}`
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300'
                  }`}
                  title="朗读英文名称"
                >
                  {speakingKey === `node-en-${activeNode.id}` ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  读术语
                </button>
              </div>

              {/* 工作原理双语说明 */}
              <div className="space-y-2.5 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    核心工作原理（双语）
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeak(
                        `node-role-${activeNode.id}`,
                        `${activeNode.en}. ${activeNode.roleEn}`
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      speakingKey === `node-role-${activeNode.id}`
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:hover:bg-emerald-400/25'
                    }`}
                  >
                    {speakingKey === `node-role-${activeNode.id}` ? (
                      <>
                        <Square className="h-3 w-3 fill-current" />
                        停止
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3" />
                        朗读英文说明
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {activeNode.roleZh}
                </p>
                <p className="border-t border-zinc-200/70 pt-2 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                  {activeNode.roleEn}
                </p>
              </div>

              {/* 现场排查要点 */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  FAE 现场排查要点
                </div>
                <ul className="space-y-2">
                  {activeNode.checkPointsZh.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-zinc-500">
              点击左侧系统节点查看详细原理
            </div>
          )}

          {/* 底部顺序步进导航 */}
          <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" />
              上一个部件
            </button>
            <span className="font-mono text-xs text-zinc-400">
              {activeIndex + 1} / {orderedNodes.length}
            </span>
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
            >
              下一个部件
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SystemDiagram;
