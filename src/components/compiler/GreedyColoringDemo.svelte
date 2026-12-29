<script lang="ts">
import CompilerWidgetShell from './CompilerWidgetShell.svelte'
import { EDGES, NODE_IDS, NODES, STATIC_DEG } from './interference-graph'
import type {
  ComputedNodeState,
  GreedyStep,
  NodeId,
  TextSegment,
} from './interference-graph'

export let k: 2 | 3 = 3

interface GreedyConfig {
  badge: string
  ariaLabel: string
  initText: TextSegment[]
  steps: readonly GreedyStep[]
}

const CONFIGS: Record<2 | 3, GreedyConfig> = {
  3: {
    badge: '贪心图着色 · K = 3',
    ariaLabel: '贪心图着色 K=3 冲突图演示',
    initText: [
      '初始状态：所有节点均未着色（空心）。点击“下一步”，按初始度数从高到低分配 ',
      { code: 'r0 / r1 / r2' },
      '。',
    ],
    steps: [
      {
        node: 'c',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '选取度数最高的 ',
          { code: 'c' },
          '（',
          { code: 'd=4' },
          '）：邻居均未着色，分配最小可用寄存器 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'b',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '选取 ',
          { code: 'b' },
          '（',
          { code: 'd=3' },
          '）：邻居 ',
          { code: 'c' },
          ' 已占 ',
          { code: 'r0' },
          '，分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'd',
        cls: 'is-r2',
        label: 'r2',
        explain: [
          '选取 ',
          { code: 'd' },
          '（',
          { code: 'd=3' },
          '）：邻居 ',
          { code: 'c(r0), b(r1)' },
          '，分配 ',
          { code: 'r2' },
          '。',
        ],
      },
      {
        node: 'e',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '选取 ',
          { code: 'e' },
          '（',
          { code: 'd=3' },
          '）：邻居 ',
          { code: 'c(r0), d(r2)' },
          '，最小可用寄存器为 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'a',
        cls: 'is-r2',
        label: 'r2',
        explain: [
          '选取 ',
          { code: 'a' },
          '（',
          { code: 'd=2' },
          '）：邻居 ',
          { code: 'c(r0), b(r1)' },
          '，最小可用寄存器为 ',
          { code: 'r2' },
          '。',
        ],
      },
      {
        node: 'f',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '选取 ',
          { code: 'f' },
          '（',
          { code: 'd=1' },
          '）：邻居 ',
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
          '选取孤立节点 ',
          { code: 'g' },
          '（',
          { code: 'd=0' },
          '）：无冲突邻居，分配最小可用寄存器 ',
          { code: 'r0' },
          '。全部着色完成！',
        ],
      },
    ],
  },
  2: {
    badge: '贪心图着色 · K = 2（仅 r0 / r1）',
    ariaLabel: '贪心图着色 K=2 冲突图演示',
    initText: [
      '初始状态（',
      { strong: 'K = 2' },
      '，仅 ',
      { code: 'r0 / r1' },
      '）：点击“下一步”，观察贪心算法如何先后卡死两个节点。',
    ],
    steps: [
      {
        node: 'c',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '选取 ',
          { code: 'c' },
          '（',
          { code: 'd=4' },
          '），分配 ',
          { code: 'r0' },
          '。',
        ],
      },
      {
        node: 'b',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '选取 ',
          { code: 'b' },
          '（',
          { code: 'd=3' },
          '），避开 ',
          { code: 'c(r0)' },
          '，分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'd',
        cls: 'is-spill',
        label: 'd:spill',
        explain: [
          '选取 ',
          { code: 'd' },
          '（',
          { code: 'd=3' },
          '）：邻居 ',
          { code: 'b(r1), c(r0)' },
          ' 已占满可用寄存器 → ',
          { strong: '溢出（spill）' },
          '！',
        ],
      },
      {
        node: 'e',
        cls: 'is-r1',
        label: 'r1',
        explain: [
          '选取 ',
          { code: 'e' },
          '（',
          { code: 'd=3' },
          '）：',
          { code: 'd' },
          ' 已溢出不占寄存器，只需避开 ',
          { code: 'c(r0)' },
          ' → 分配 ',
          { code: 'r1' },
          '。',
        ],
      },
      {
        node: 'a',
        cls: 'is-spill',
        label: 'a:spill',
        explain: [
          '选取 ',
          { code: 'a' },
          '（',
          { code: 'd=2' },
          '）：邻居 ',
          { code: 'b(r1), c(r0)' },
          ' 已占满 → ',
          { strong: '第 2 个溢出（spill）' },
          '！',
        ],
      },
      {
        node: 'f',
        cls: 'is-r0',
        label: 'r0',
        explain: [
          '选取 ',
          { code: 'f' },
          '（',
          { code: 'd=1' },
          '），避开 ',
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
          '选取孤立节点 ',
          { code: 'g' },
          '（',
          { code: 'd=0' },
          '），分配 ',
          { code: 'r0' },
          '。贪心算法在 ',
          { code: 'K = 2' },
          ' 时共溢出 ',
          { strong: '2 个变量（d、a）' },
          '。',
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
  const maxStep = CONFIGS[k].steps.length
  if (step < maxStep) step += 1
}

function handleToggleDeg() {
  showDeg = !showDeg
}

function computeGreedyNodes(
  steps: readonly GreedyStep[],
  currentStep: number,
): ComputedNodeState[] {
  const byId: Partial<Record<NodeId, { step: GreedyStep; isActive: boolean }>> = {}
  for (let i = 0; i < currentStep; i++) {
    const st = steps[i]
    byId[st.node] = { step: st, isActive: i === currentStep - 1 }
  }

  return NODE_IDS.map(id => {
    const { x, y } = NODES[id]
    const entry = byId[id]
    if (entry) {
      return {
        id,
        x,
        y,
        cls: entry.step.cls,
        label: entry.step.label,
        deg: STATIC_DEG[id],
        degGray: false,
        ring: entry.isActive,
      }
    }
    return {
      id,
      x,
      y,
      cls: '',
      label: id,
      deg: STATIC_DEG[id],
      degGray: false,
      ring: false,
    }
  })
}

$: config = CONFIGS[k]
$: totalSteps = config.steps.length
$: clampedStep = Math.min(step, totalSteps)
$: nodes = computeGreedyNodes(config.steps, clampedStep)
$: explainSegments =
  clampedStep === 0 ? config.initText : config.steps[clampedStep - 1].explain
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
  <div class="cw-graph-only-stage">
    <svg
      class="cw-graph-svg"
      viewBox="0 0 560 300"
      role="img"
      aria-label={config.ariaLabel}
    >
      {#each EDGES as [u, v]}
        <line
          class="cw-edge"
          x1={NODES[u].x}
          y1={NODES[u].y}
          x2={NODES[v].x}
          y2={NODES[v].y}
        />
      {/each}

      {#each nodes as node (node.id)}
        <g>
          <title>变量 {node.id}（状态：{node.label}，初始度数：{node.deg}）</title>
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
          <span class="cw-legend-dot is-spill" aria-hidden="true"></span>
          <span>溢出 (spill)</span>
        </span>
      {/if}
    </div>
  </div>
</CompilerWidgetShell>
