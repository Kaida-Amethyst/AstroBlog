<script lang="ts">
import './liveness-widget.css'
import CompilerWidgetShell from './CompilerWidgetShell.svelte'
import type { TextSegment } from './interference-graph'

type DagBlockId = 'b0' | 'b1' | 'b2' | 'b3'
type DagEdgeId = 'b0-b1' | 'b0-b2' | 'b1-b3' | 'b2-b3'

interface BlockLine {
  id: string
  code: string
}

interface BlockDef {
  id: DagBlockId
  title: string
  lines: readonly BlockLine[]
}

interface DagStep {
  activeBlock: DagBlockId | null
  activeTarget: string | null
  edges: readonly DagEdgeId[]
  set: Readonly<Record<string, string>>
  explain: TextSegment[]
}

const BADGE = '控制流 DAG · 逆拓扑序扫描'

const BLOCKS: Record<DagBlockId, BlockDef> = {
  b0: {
    id: 'b0',
    title: 'B0 (入口)',
    lines: [
      { id: 'b0-0', code: 'a = 1' },
      { id: 'b0-1', code: 'b = 2' },
      { id: 'b0-2', code: 'cond = a < b' },
      { id: 'b0-3', code: 'if cond goto B1 else goto B2' },
    ],
  },
  b1: {
    id: 'b1',
    title: 'B1',
    lines: [
      { id: 'b1-0', code: 'c = a + 1' },
      { id: 'b1-1', code: 'goto B3' },
    ],
  },
  b2: {
    id: 'b2',
    title: 'B2',
    lines: [
      { id: 'b2-0', code: 'c = b + 2' },
      { id: 'b2-1', code: 'goto B3' },
    ],
  },
  b3: {
    id: 'b3',
    title: 'B3 (出口)',
    lines: [
      { id: 'b3-0', code: 'd = c + a' },
      { id: 'b3-1', code: 'ret d' },
    ],
  },
}

const STEPS: readonly DagStep[] = [
  {
    activeBlock: null,
    activeTarget: null,
    edges: [],
    set: {},
    explain: [
      '初始状态：只有出口块 ',
      { code: 'B3' },
      ' 底部的 ',
      { code: 'live_out(B3) = Empty' },
      ' 已知。点击“下一步”，按逆拓扑序 ',
      { code: 'B3 → B2 → B1 → B0' },
      ' 扫描。',
    ],
  },
  {
    activeBlock: 'b3',
    activeTarget: 'b3-1',
    edges: [],
    set: { 'b3-1': '{ d }' },
    explain: [
      '扫描 ',
      { code: 'B3' },
      ' 的 ',
      { code: 'ret d' },
      '：',
      { code: 'def = ∅, use = { d }' },
      '，得到入口活跃集 ',
      { code: '{ d }' },
      '。',
    ],
  },
  {
    activeBlock: 'b3',
    activeTarget: 'b3-0',
    edges: [],
    set: { 'b3-0': '{ a, c }', 'in-b3': '{ a, c }' },
    explain: [
      '扫描 ',
      { code: 'B3' },
      ' 的 ',
      { code: 'd = c + a' },
      '：去掉 ',
      { code: 'd' },
      '、加入 ',
      { code: 'a, c' },
      '，得到 ',
      { code: 'live_in(B3) = { a, c }' },
      '。',
    ],
  },
  {
    activeBlock: 'b2',
    activeTarget: 'out-b2',
    edges: ['b2-b3'],
    set: { 'out-b2': '{ a, c }', 'b2-1': '{ a, c }' },
    explain: [
      '进入 ',
      { code: 'B2' },
      '：它的唯一后继是 ',
      { code: 'B3' },
      '，所以出口 ',
      { code: 'live_out(B2) = live_in(B3) = { a, c }' },
      '（',
      { code: 'goto B3' },
      ' 不读写变量）。',
    ],
  },
  {
    activeBlock: 'b2',
    activeTarget: 'b2-0',
    edges: [],
    set: { 'b2-0': '{ a, b }', 'in-b2': '{ a, b }' },
    explain: [
      '扫描 ',
      { code: 'B2' },
      ' 的 ',
      { code: 'c = b + 2' },
      '：去掉 ',
      { code: 'c' },
      '、加入 ',
      { code: 'b' },
      '，得到 ',
      { code: 'live_in(B2) = { a, b }' },
      '。注意 ',
      { code: 'a' },
      { strong: ' 在 B2 里没被使用却依然活跃' },
      '，因为 B3 需要它。',
    ],
  },
  {
    activeBlock: 'b1',
    activeTarget: 'out-b1',
    edges: ['b1-b3'],
    set: { 'out-b1': '{ a, c }', 'b1-1': '{ a, c }' },
    explain: [
      '进入 ',
      { code: 'B1' },
      '：它的唯一后继也是 ',
      { code: 'B3' },
      '，所以 ',
      { code: 'live_out(B1) = live_in(B3) = { a, c }' },
      '。',
    ],
  },
  {
    activeBlock: 'b1',
    activeTarget: 'b1-0',
    edges: [],
    set: { 'b1-0': '{ a }', 'in-b1': '{ a }' },
    explain: [
      '扫描 ',
      { code: 'B1' },
      ' 的 ',
      { code: 'c = a + 1' },
      '：去掉 ',
      { code: 'c' },
      '、加入 ',
      { code: 'a' },
      '，得到 ',
      { code: 'live_in(B1) = { a }' },
      '。',
    ],
  },
  {
    activeBlock: 'b0',
    activeTarget: 'out-b0',
    edges: ['b0-b1', 'b0-b2'],
    set: { 'out-b0': '{ a, b }' },
    explain: [
      '进入 ',
      { code: 'B0' },
      ' 出口：取两个后继入口的',
      { strong: '并集' },
      '，',
      { code: 'live_out(B0) = live_in(B1) ∪ live_in(B2) = { a } ∪ { a, b } = { a, b }' },
      '。',
    ],
  },
  {
    activeBlock: 'b0',
    activeTarget: 'b0-3',
    edges: [],
    set: { 'b0-3': '{ cond, a, b }' },
    explain: [
      '扫描 ',
      { code: 'B0' },
      ' 的 ',
      { code: 'if cond goto B1 else goto B2' },
      '：',
      { code: 'use = { cond }' },
      '，加入后得到 ',
      { code: '{ cond, a, b }' },
      '。',
    ],
  },
  {
    activeBlock: 'b0',
    activeTarget: 'b0-2',
    edges: [],
    set: { 'b0-2': '{ a, b }' },
    explain: [
      '扫描 ',
      { code: 'B0' },
      ' 的 ',
      { code: 'cond = a < b' },
      '：去掉 ',
      { code: 'cond' },
      '、加入 ',
      { code: 'a, b' },
      '，得到 ',
      { code: '{ a, b }' },
      '。',
    ],
  },
  {
    activeBlock: 'b0',
    activeTarget: 'b0-1',
    edges: [],
    set: { 'b0-1': '{ a }' },
    explain: [
      '扫描 ',
      { code: 'B0' },
      ' 的 ',
      { code: 'b = 2' },
      '：去掉 ',
      { code: 'b' },
      '，得到 ',
      { code: '{ a }' },
      '。',
    ],
  },
  {
    activeBlock: 'b0',
    activeTarget: 'b0-0',
    edges: [],
    set: { 'b0-0': 'Empty', 'in-b0': 'Empty' },
    explain: [
      '扫描 ',
      { code: 'B0' },
      ' 的 ',
      { code: 'a = 1' },
      '：去掉 ',
      { code: 'a' },
      '，得到 ',
      { code: 'live_in(B0) = Empty' },
      '。全部完成！可以看到 ',
      { code: 'a' },
      ' 跨越 ',
      { code: 'B2' },
      ' 保持活跃，而 ',
      { code: 'b' },
      ' 与 ',
      { code: 'c' },
      ' 并未同时活跃。',
    ],
  },
]

const TOTAL_STEPS = STEPS.length - 1
const MID_BLOCKS: readonly DagBlockId[] = ['b1', 'b2']

let step = 0

function handleReset() {
  step = 0
}

function handlePrev() {
  if (step > 0) step -= 1
}

function handleNext() {
  if (step < TOTAL_STEPS) step += 1
}

function computeVals(currentStep: number): Record<string, string> {
  const vals: Record<string, string> = { 'out-b3': 'Empty' }
  for (let i = 0; i <= currentStep; i++) {
    Object.assign(vals, STEPS[i].set)
  }
  return vals
}

$: cur = STEPS[step]
$: vals = computeVals(step)
$: isB0B1Active = cur.edges.includes('b0-b1')
$: isB0B2Active = cur.edges.includes('b0-b2')
$: isB1B3Active = cur.edges.includes('b1-b3')
$: isB2B3Active = cur.edges.includes('b2-b3')
</script>

<CompilerWidgetShell
  badge={BADGE}
  {step}
  totalSteps={TOTAL_STEPS}
  explainSegments={cur.explain}
  showDegreeToggle={false}
  onReset={handleReset}
  onPrev={handlePrev}
  onNext={handleNext}
>
  <div class="lw-stage">
    <div class="dag-layout">
      <!-- B0 (Entry) -->
      <div class="dag-node-wide">
        <div class="bb-card" class:bb-active={cur.activeBlock === 'b0'}>
          <div class="bb-title"><span>{BLOCKS.b0.title}</span></div>
          <div class="bb-io" class:io-active={cur.activeTarget === 'in-b0'}>
            <span>live_in</span>
            <span
              class="live-cell"
              class:is-hidden={!vals['in-b0']}
              class:is-empty-val={vals['in-b0'] === 'Empty'}
            >
              {vals['in-b0'] || '—'}
            </span>
          </div>
          <div class="bb-lines">
            {#each BLOCKS.b0.lines as line (line.id)}
              {@const lineVal = vals[line.id]}
              <div class="bb-line" class:is-active={cur.activeTarget === line.id}>
                <span class="bb-line-code">{line.code}</span>
                <span
                  class="live-cell"
                  class:is-hidden={!lineVal}
                  class:is-empty-val={lineVal === 'Empty'}
                >
                  {lineVal || '—'}
                </span>
              </div>
            {/each}
          </div>
          <div class="bb-io bb-out" class:io-active={cur.activeTarget === 'out-b0'}>
            <span>live_out</span>
            <span
              class="live-cell"
              class:is-hidden={!vals['out-b0']}
              class:is-empty-val={vals['out-b0'] === 'Empty'}
            >
              {vals['out-b0'] || '—'}
            </span>
          </div>
        </div>
      </div>

      <!-- CFG Split Edges: B0 -> B1, B0 -> B2 -->
      <svg class="dag-arrows" viewBox="0 0 520 36" aria-hidden="true">
        <defs>
          <marker
            id="liveness-dag-top-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" class="cfg-arrowhead" />
          </marker>
          <marker
            id="liveness-dag-top-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" class="cfg-arrowhead edge-active" />
          </marker>
        </defs>
        <path
          class="cfg-edge"
          class:edge-active={isB0B1Active}
          d="M 220 2 L 130 32"
          marker-end={isB0B1Active ? 'url(#liveness-dag-top-active)' : 'url(#liveness-dag-top-muted)'}
        />
        <path
          class="cfg-edge"
          class:edge-active={isB0B2Active}
          d="M 300 2 L 390 32"
          marker-end={isB0B2Active ? 'url(#liveness-dag-top-active)' : 'url(#liveness-dag-top-muted)'}
        />
      </svg>

      <!-- Mid Row: B1 & B2 -->
      <div class="dag-mid-row">
        {#each MID_BLOCKS as bid (bid)}
          {@const block = BLOCKS[bid]}
          {@const inKey = `in-${bid}`}
          {@const outKey = `out-${bid}`}
          <div class="bb-card" class:bb-active={cur.activeBlock === bid}>
            <div class="bb-title"><span>{block.title}</span></div>
            <div class="bb-io" class:io-active={cur.activeTarget === inKey}>
              <span>live_in</span>
              <span
                class="live-cell"
                class:is-hidden={!vals[inKey]}
                class:is-empty-val={vals[inKey] === 'Empty'}
              >
                {vals[inKey] || '—'}
              </span>
            </div>
            <div class="bb-lines">
              {#each block.lines as line (line.id)}
                {@const lineVal = vals[line.id]}
                <div class="bb-line" class:is-active={cur.activeTarget === line.id}>
                  <span class="bb-line-code">{line.code}</span>
                  <span
                    class="live-cell"
                    class:is-hidden={!lineVal}
                    class:is-empty-val={lineVal === 'Empty'}
                  >
                    {lineVal || '—'}
                  </span>
                </div>
              {/each}
            </div>
            <div class="bb-io bb-out" class:io-active={cur.activeTarget === outKey}>
              <span>live_out</span>
              <span
                class="live-cell"
                class:is-hidden={!vals[outKey]}
                class:is-empty-val={vals[outKey] === 'Empty'}
              >
                {vals[outKey] || '—'}
              </span>
            </div>
          </div>
        {/each}
      </div>

      <!-- CFG Merge Edges: B1 -> B3, B2 -> B3 -->
      <svg class="dag-arrows" viewBox="0 0 520 36" aria-hidden="true">
        <defs>
          <marker
            id="liveness-dag-bot-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" class="cfg-arrowhead" />
          </marker>
          <marker
            id="liveness-dag-bot-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" class="cfg-arrowhead edge-active" />
          </marker>
        </defs>
        <path
          class="cfg-edge"
          class:edge-active={isB1B3Active}
          d="M 130 2 L 220 32"
          marker-end={isB1B3Active ? 'url(#liveness-dag-bot-active)' : 'url(#liveness-dag-bot-muted)'}
        />
        <path
          class="cfg-edge"
          class:edge-active={isB2B3Active}
          d="M 390 2 L 300 32"
          marker-end={isB2B3Active ? 'url(#liveness-dag-bot-active)' : 'url(#liveness-dag-bot-muted)'}
        />
      </svg>

      <!-- B3 (Exit) -->
      <div class="dag-node-wide">
        <div class="bb-card" class:bb-active={cur.activeBlock === 'b3'}>
          <div class="bb-title"><span>{BLOCKS.b3.title}</span></div>
          <div class="bb-io" class:io-active={cur.activeTarget === 'in-b3'}>
            <span>live_in</span>
            <span
              class="live-cell"
              class:is-hidden={!vals['in-b3']}
              class:is-empty-val={vals['in-b3'] === 'Empty'}
            >
              {vals['in-b3'] || '—'}
            </span>
          </div>
          <div class="bb-lines">
            {#each BLOCKS.b3.lines as line (line.id)}
              {@const lineVal = vals[line.id]}
              <div class="bb-line" class:is-active={cur.activeTarget === line.id}>
                <span class="bb-line-code">{line.code}</span>
                <span
                  class="live-cell"
                  class:is-hidden={!lineVal}
                  class:is-empty-val={lineVal === 'Empty'}
                >
                  {lineVal || '—'}
                </span>
              </div>
            {/each}
          </div>
          <div class="bb-io bb-out" class:io-active={cur.activeTarget === 'out-b3'}>
            <span>live_out</span>
            <span
              class="live-cell"
              class:is-hidden={!vals['out-b3']}
              class:is-empty-val={vals['out-b3'] === 'Empty'}
            >
              {vals['out-b3'] || '—'}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</CompilerWidgetShell>
