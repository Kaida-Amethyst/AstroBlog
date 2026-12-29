<script lang="ts">
import CompilerWidgetShell from './CompilerWidgetShell.svelte'
import {
  EDGES,
  NODE_IDS,
  NODES,
  computeDynamicDegrees,
} from './interference-graph'
import type {
  ChaitinPopStep,
  ChaitinPushStep,
  ComputedNodeState,
  NodeId,
  StackEntry,
  TextSegment,
} from './interference-graph'

export let k: 2 | 3 = 2

interface ChaitinConfig {
  badge: string
  ariaLabel: string
  initText: TextSegment[]
  pushSteps: readonly ChaitinPushStep[]
  popSteps: readonly ChaitinPopStep[]
}

const CONFIGS: Record<2 | 3, ChaitinConfig> = {
  3: {
    badge: 'Chaitin-Briggs · K = 3',
    ariaLabel: 'Chaitin-Briggs K=3 冲突图演示',
    initText: [
      '初始状态：栈为空，图上所有节点正常。点击“下一步”，开始移除当前度数 ',
      { code: '< 3' },
      ' 的节点并压栈。',
    ],
    pushSteps: [
      {
        node: 'g',
        explain: [
          '移除 ',
          { code: 'g' },
          '（',
          { code: 'd=0 < 3' },
          '）并压栈；无相连边，其他节点度数不变。',
        ],
      },
      {
        node: 'f',
        explain: [
          '移除 ',
          { code: 'f' },
          '（',
          { code: 'd=1 < 3' },
          '）并压栈；节点 ',
          { code: 'e' },
          ' 的动态度数 ',
          { code: '3 → 2' },
          '。',
        ],
      },
      {
        node: 'e',
        explain: [
          '移除 ',
          { code: 'e' },
          '（',
          { code: 'd=2 < 3' },
          '）并压栈；',
          { code: 'c' },
          ' 的度数 ',
          { code: '4 → 3' },
          '，',
          { code: 'd' },
          ' 的度数 ',
          { code: '3 → 2' },
          '。',
        ],
      },
      {
        node: 'd',
        explain: [
          '移除 ',
          { code: 'd' },
          '（',
          { code: 'd=2 < 3' },
          '）并压栈；',
          { code: 'b' },
          ' 的度数 ',
          { code: '3 → 2' },
          '，',
          { code: 'c' },
          ' 的度数 ',
          { code: '3 → 2' },
          '。',
        ],
      },
      {
        node: 'c',
        explain: [
          '移除 ',
          { code: 'c' },
          '（',
          { code: 'd=2 < 3' },
          '）并压栈；',
          { code: 'a' },
          ' 的度数 ',
          { code: '2 → 1' },
          '，',
          { code: 'b' },
          ' 的度数 ',
          { code: '2 → 1' },
          '。',
        ],
      },
      {
        node: 'b',
        explain: [
          '移除 ',
          { code: 'b' },
          '（',
          { code: 'd=1 < 3' },
          '）并压栈；',
          { code: 'a' },
          ' 的度数 ',
          { code: '1 → 0' },
          '。',
        ],
      },
      {
        node: 'a',
        explain: [
          '移除 ',
          { code: 'a' },
          '（',
          { code: 'd=0 < 3' },
          '）并压栈。第一阶段结束，点击“下一步”进入出栈着色。',
        ],
      },
    ],
    popSteps: [
      {
        node: 'a',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '进入第二阶段：栈顶 ',
          { code: 'a' },
          ' 出栈，无已着色邻居，分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'b',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '栈顶 ',
          { code: 'b' },
          ' 出栈，避开邻居 ',
          { code: 'a(r0)' },
          '，分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'c',
        cls: 'is-r2',
        label: 'r2',
        explain: [
          '栈顶 ',
          { code: 'c' },
          ' 出栈，避开邻居 ',
          { code: 'a(r0), b(r1)' },
          '，分配 ',
          { code: 'r2' },
          '。',
        ],
      },
      {
        node: 'd',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'd' },
          ' 出栈，避开邻居 ',
          { code: 'b(r1), c(r2)' },
          '，分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'e',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '栈顶 ',
          { code: 'e' },
          ' 出栈，避开邻居 ',
          { code: 'c(r2), d(r0)' },
          '，分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'f',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'f' },
          ' 出栈，避开邻居 ',
          { code: 'e(r1)' },
          '，分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'g',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'g' },
          ' 出栈，无冲突邻居，分配 ',
          { code: 'r0' },
          '。全部着色完成！',
        ],
      },
    ],
  },
  2: {
    badge: 'Chaitin-Briggs · K = 2（仅 r0 / r1）',
    ariaLabel: 'Chaitin-Briggs K=2 冲突图演示',
    initText: [
      '初始状态（',
      { strong: 'K = 2' },
      '，仅 ',
      { code: 'r0 / r1' },
      '）：栈为空。优先移除当前度数 ',
      { code: '< 2' },
      ' 的节点。',
    ],
    pushSteps: [
      {
        node: 'g',
        explain: ['移除 ', { code: 'g' }, '（', { code: 'd=0 < 2' }, '）并压栈。'],
      },
      {
        node: 'f',
        explain: [
          '移除 ',
          { code: 'f' },
          '（',
          { code: 'd=1 < 2' },
          '）并压栈；',
          { code: 'e' },
          ' 的动态度数 ',
          { code: '3 → 2' },
          '。',
        ],
      },
      {
        node: 'c',
        potential: true,
        explain: [
          { strong: '卡住了！' },
          '剩余 ',
          { code: 'a:2, b:3, c:4, d:3, e:2' },
          ' 度数全部 ',
          { code: '≥ 2' },
          '。选择最高度数的 ',
          { code: 'c' },
          ' 标记为 ',
          { code: 'c*' },
          '（',
          { strong: 'Potential Spill 潜在溢出' },
          '）并压栈；邻居度数降为 ',
          { code: 'a:1, b:2, d:2, e:1' },
          '。',
        ],
      },
      {
        node: 'e',
        explain: [
          '移除 ',
          { code: 'e' },
          '（',
          { code: 'd=1 < 2' },
          '）并压栈；',
          { code: 'd' },
          ' 的度数 ',
          { code: '2 → 1' },
          '。',
        ],
      },
      {
        node: 'd',
        explain: [
          '移除 ',
          { code: 'd' },
          '（',
          { code: 'd=1 < 2' },
          '）并压栈；',
          { code: 'b' },
          ' 的度数 ',
          { code: '2 → 1' },
          '。',
        ],
      },
      {
        node: 'b',
        explain: [
          '移除 ',
          { code: 'b' },
          '（',
          { code: 'd=1 < 2' },
          '）并压栈；',
          { code: 'a' },
          ' 的度数 ',
          { code: '1 → 0' },
          '。',
        ],
      },
      {
        node: 'a',
        explain: [
          '移除 ',
          { code: 'a' },
          '（',
          { code: 'd=0 < 2' },
          '）并压栈。第一阶段结束，点击“下一步”进入出栈着色。',
        ],
      },
    ],
    popSteps: [
      {
        node: 'a',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'a' },
          ' 出栈，无已着色邻居，分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'b',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '栈顶 ',
          { code: 'b' },
          ' 出栈，避开 ',
          { code: 'a(r0)' },
          '，分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'd',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'd' },
          ' 出栈，避开 ',
          { code: 'b(r1)' },
          '，分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'e',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '栈顶 ',
          { code: 'e' },
          ' 出栈，避开 ',
          { code: 'd(r0)' },
          '，分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'c',
        cls: 'is-spill',
        label: 'c:spill',
        explain: [
          '栈顶 ',
          { code: 'c*' },
          ' 出栈：邻居 ',
          { code: '{a:r0, b:r1, d:r0, e:r1}' },
          ' 占满了 ',
          { code: 'r0' },
          ' 和 ',
          { code: 'r1' },
          ' → 确认为 ',
          { strong: 'Actual Spill（实际溢出）' },
          '。',
        ],
      },
      {
        node: 'f',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'f' },
          ' 出栈，避开 ',
          { code: 'e(r1)' },
          '，分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'g',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '栈顶 ',
          { code: 'g' },
          ' 出栈，分配 ',
          { code: 'r0' },
          '。Chaitin-Briggs 在 ',
          { code: 'K = 2' },
          ' 时仅溢出 ',
          { strong: '1 个变量（c）' },
          '，优于贪心算法的 2 个。',
        ],
      },
    ],
  },
}

let step = 0
let showDeg = false

function handleReset() {
  step = 0
}

function handlePrev() {
  if (step > 0) step -= 1
}

function handleNext() {
  const cfg = CONFIGS[k]
  const maxStep = cfg.pushSteps.length + cfg.popSteps.length
  if (step < maxStep) step += 1
}

function handleToggleDeg() {
  showDeg = !showDeg
}

function computeChaitinState(
  cfg: ChaitinConfig,
  currentStep: number,
  currentPushCount: number,
  currentPopCount: number,
): {
  nodes: ComputedNodeState[]
  grayEdges: Set<string>
  stack: StackEntry[]
} {
  const removed = new Set<NodeId>()
  const stack: StackEntry[] = []

  for (let i = 0; i < currentPushCount; i++) {
    const ps = cfg.pushSteps[i]
    removed.add(ps.node)
    stack.push({ id: ps.node, potential: Boolean(ps.potential) })
  }

  const colored: Partial<Record<NodeId, ChaitinPopStep>> = {}
  for (let i = 0; i < currentPopCount; i++) {
    const po = cfg.popSteps[i]
    removed.delete(po.node)
    colored[po.node] = po
    stack.pop()
  }

  const dynDeg = computeDynamicDegrees(removed)
  const grayEdges = new Set<string>()
  for (const [u, v] of EDGES) {
    if (removed.has(u) || removed.has(v)) {
      grayEdges.add(`${u}-${v}`)
    }
  }

  const activeNode: NodeId | null =
    currentStep === 0
      ? null
      : currentPopCount === 0
        ? cfg.pushSteps[currentPushCount - 1].node
        : cfg.popSteps[currentPopCount - 1].node

  const nodes: ComputedNodeState[] = NODE_IDS.map(id => {
    const { x, y } = NODES[id]
    const coloredStep = colored[id]
    if (coloredStep) {
      return {
        id,
        x,
        y,
        cls: coloredStep.cls,
        label: coloredStep.label,
        deg: dynDeg[id],
        degGray: false,
        ring: id === activeNode,
      }
    }
    if (removed.has(id)) {
      const isPot = cfg.pushSteps.some(p => p.node === id && p.potential)
      return {
        id,
        x,
        y,
        cls: isPot ? 'is-potential' : 'is-gray',
        label: isPot ? `${id}*` : id,
        deg: 0,
        degGray: true,
        ring: id === activeNode,
      }
    }
    return {
      id,
      x,
      y,
      cls: '',
      label: id,
      deg: dynDeg[id],
      degGray: false,
      ring: id === activeNode,
    }
  })

  return { nodes, grayEdges, stack }
}

$: config = CONFIGS[k]
$: totalSteps = config.pushSteps.length + config.popSteps.length
$: clampedStep = Math.min(step, totalSteps)
$: pushCount = Math.min(clampedStep, config.pushSteps.length)
$: popCount = Math.max(0, clampedStep - config.pushSteps.length)
$: isPhase2 = popCount > 0
$: state = computeChaitinState(config, clampedStep, pushCount, popCount)

$: explainSegments =
  clampedStep === 0
    ? config.initText
    : popCount === 0
      ? config.pushSteps[pushCount - 1].explain
      : config.popSteps[popCount - 1].explain
</script>

<CompilerWidgetShell
  badge={config.badge}
  step={clampedStep}
  {totalSteps}
  {explainSegments}
  {showDeg}
  onReset={handleReset}
  onPrev={handlePrev}
  onNext={handleNext}
  onToggleDeg={handleToggleDeg}
>
  <div class="cw-split-stage">
    <!-- Left 3/4: Interference Graph -->
    <div class="cw-graph-pane">
      <div class="cw-pane-topbar">
        <div class="cw-phase-pill" class:is-phase2={isPhase2}>
          <span class="cw-phase-dot" aria-hidden="true"></span>
          <span>{isPhase2 ? '第二阶段：出栈着色' : '第一阶段：移除入栈'}</span>
        </div>
      </div>

      <svg
        class="cw-graph-svg"
        viewBox="0 0 560 300"
        role="img"
        aria-label={config.ariaLabel}
      >
        {#each EDGES as [u, v]}
          <line
            class="cw-edge"
            class:is-gray={state.grayEdges.has(`${u}-${v}`)}
            x1={NODES[u].x}
            y1={NODES[u].y}
            x2={NODES[v].x}
            y2={NODES[v].y}
          />
        {/each}

        {#each state.nodes as node (node.id)}
          <g>
            <title>变量 {node.id}（状态：{node.label}，当前度数：{node.deg}）</title>
            {#if node.ring}
              <circle class="cw-node-halo" cx={node.x} cy={node.y} r="28" />
            {/if}
            <circle
              class={node.cls ? `cw-node-circle ${node.cls}` : 'cw-node-circle'}
              class:is-active-ring={node.ring}
              cx={node.x}
              cy={node.y}
              r="24"
            />
            <text
              class={node.cls ? `cw-node-label ${node.cls}` : 'cw-node-label'}
              x={node.x}
              y={node.y}
            >
              {node.label}
            </text>
            {#if showDeg}
              <text
                class="cw-deg-badge"
                class:is-gray={node.degGray}
                x={node.x}
                y={node.y < 140 ? node.y - 34 : node.y + 36}
              >
                d={node.deg}
              </text>
            {/if}
          </g>
        {/each}
      </svg>

      <div class="cw-legend">
        <span class="cw-legend-item">
          <span class="cw-legend-dot is-r0" aria-hidden="true"></span>
          <span>r0</span>
        </span>
        <span class="cw-legend-item">
          <span class="cw-legend-dot is-r1" aria-hidden="true"></span>
          <span>r1</span>
        </span>
        {#if k === 3}
          <span class="cw-legend-item">
            <span class="cw-legend-dot is-r2" aria-hidden="true"></span>
            <span>r2</span>
          </span>
        {:else}
          <span class="cw-legend-item">
            <span class="cw-legend-dot is-pot" aria-hidden="true"></span>
            <span>潜在溢出 *</span>
          </span>
          <span class="cw-legend-item">
            <span class="cw-legend-dot is-spill" aria-hidden="true"></span>
            <span>实际溢出</span>
          </span>
        {/if}
      </div>
    </div>

    <!-- Right 1/4: Stack Panel -->
    <div class="cw-stack-pane">
      <div class="cw-stack-title">栈（Stack）</div>
      <div class="cw-stack-body">
        {#if state.stack.length === 0}
          <div class="cw-stack-empty">（空栈）</div>
        {:else}
          {#each state.stack as item, idx (item.id)}
            <div
              class="cw-stack-item"
              class:is-top={idx === state.stack.length - 1}
              class:is-potential={item.potential}
            >
              {item.potential ? `${item.id}*` : item.id}
            </div>
          {/each}
        {/if}
      </div>
      <div class="cw-stack-foot">
        <span class="cw-stack-foot-desktop">栈底在下 · 栈顶在上</span>
        <span class="cw-stack-foot-mobile">栈底在左 · 栈顶在右</span>
      </div>
    </div>
  </div>
</CompilerWidgetShell>
