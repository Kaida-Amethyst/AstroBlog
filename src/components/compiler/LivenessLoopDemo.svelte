<script lang="ts">
import './liveness-widget.css'
import CompilerWidgetShell from './CompilerWidgetShell.svelte'
import type { TextSegment } from './interference-graph'

type LoopBlockId = 'b0' | 'b1' | 'b2'
type LoopEdgeId = '01' | '12' | 'back'

interface BlockLine {
  id: string
  code: string
}

interface BlockDef {
  id: LoopBlockId
  title: string
  inKey: string
  outKey: string
  lines: readonly BlockLine[]
}

interface LoopStep {
  round: string
  ok: boolean
  activeBlock: LoopBlockId | null
  activeTarget: string | null
  changedTarget: string | null
  edges: readonly LoopEdgeId[]
  set: Readonly<Record<string, string>>
  explain: TextSegment[]
}

const BLOCKS: Record<LoopBlockId, BlockDef> = {
  b0: {
    id: 'b0',
    title: 'B0 (入口)',
    inKey: 'in-lb0',
    outKey: 'out-lb0',
    lines: [
      { id: 'lb0-0', code: 'sum = 0' },
      { id: 'lb0-1', code: 'i = 0' },
      { id: 'lb0-2', code: 'n = 10' },
      { id: 'lb0-3', code: 'goto B1' },
    ],
  },
  b1: {
    id: 'b1',
    title: 'B1 (循环体)',
    inKey: 'in-lb1',
    outKey: 'out-lb1',
    lines: [
      { id: 'lb1-0', code: 'sum = sum + i' },
      { id: 'lb1-1', code: 'i = i + 1' },
      { id: 'lb1-2', code: 'cond = i < n' },
      { id: 'lb1-3', code: 'if cond goto B1 else goto B2' },
    ],
  },
  b2: {
    id: 'b2',
    title: 'B2 (出口)',
    inKey: 'in-lb2',
    outKey: 'out-lb2',
    lines: [{ id: 'lb2-0', code: 'ret sum' }],
  },
}

const STEPS: readonly LoopStep[] = [
  {
    round: '初始化 · 全为空集',
    ok: false,
    activeBlock: null,
    activeTarget: null,
    changedTarget: null,
    edges: [],
    set: {},
    explain: [
      '初始状态：所有基本块的 ',
      { code: 'live_in' },
      ' / ',
      { code: 'live_out' },
      ' 都为空集 ',
      { code: 'Empty' },
      '。点击“下一步”，开始第 1 轮逆序扫描（',
      { code: 'B2 → B1 → B0' },
      '）。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b2',
    activeTarget: 'lb2-0',
    changedTarget: null,
    edges: [],
    set: { 'out-lb2': 'Empty', 'lb2-0': '{ sum }', 'in-lb2': '{ sum }' },
    explain: [
      '第 1 轮扫描 ',
      { code: 'B2' },
      '：',
      { code: 'ret sum' },
      ' 算出 ',
      { code: 'live_in(B2) = { sum }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: 'out-lb1',
    changedTarget: null,
    edges: ['12'],
    set: { 'out-lb1': '{ sum }' },
    explain: [
      '进入 ',
      { code: 'B1' },
      ' 出口：此时回边带回来的 ',
      { code: 'live_in(B1)' },
      ' 还是空的，所以 ',
      { code: 'live_out(B1) = {} ∪ { sum } = { sum }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: 'lb1-3',
    changedTarget: null,
    edges: [],
    set: { 'lb1-3': '{ sum, cond }' },
    explain: [
      '第 1 轮扫描 ',
      { code: 'if cond goto B1 else goto B2' },
      '：暂只算出 ',
      { code: '{ sum, cond }' },
      '（留意这里，第 2 轮它会发生变化）。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: 'lb1-2',
    changedTarget: null,
    edges: [],
    set: { 'lb1-2': '{ sum, i, n }' },
    explain: [
      '第 1 轮扫描 ',
      { code: 'cond = i < n' },
      '：去掉 ',
      { code: 'cond' },
      '、加入 ',
      { code: 'i, n' },
      '，得到 ',
      { code: '{ sum, i, n }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: 'lb1-1',
    changedTarget: null,
    edges: [],
    set: { 'lb1-1': '{ sum, i, n }' },
    explain: [
      '第 1 轮扫描 ',
      { code: 'i = i + 1' },
      '：',
      { code: 'def = { i }, use = { i }' },
      '，结果仍为 ',
      { code: '{ sum, i, n }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: null,
    changedTarget: 'lb1-0',
    edges: [],
    set: { 'lb1-0': '{ sum, i, n }', 'in-lb1': '{ sum, i, n }' },
    explain: [
      '第 1 轮扫描 ',
      { code: 'sum = sum + i' },
      '：得到 ',
      { code: 'live_in(B1) = { sum, i, n }' },
      '，相比初始空集',
      { strong: '发生变化' },
      '，标记需要进入第 2 轮重算 ',
      { code: 'B1' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b0',
    activeTarget: 'out-lb0',
    changedTarget: null,
    edges: ['01'],
    set: { 'out-lb0': '{ sum, i, n }', 'lb0-3': '{ sum, i, n }' },
    explain: [
      '进入 ',
      { code: 'B0' },
      '：',
      { code: 'live_out(B0) = live_in(B1) = { sum, i, n }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b0',
    activeTarget: 'lb0-2',
    changedTarget: null,
    edges: [],
    set: { 'lb0-2': '{ sum, i }' },
    explain: [
      '扫描 ',
      { code: 'n = 10' },
      '：去掉 ',
      { code: 'n' },
      '，得到 ',
      { code: '{ sum, i }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b0',
    activeTarget: 'lb0-1',
    changedTarget: null,
    edges: [],
    set: { 'lb0-1': '{ sum }' },
    explain: [
      '扫描 ',
      { code: 'i = 0' },
      '：去掉 ',
      { code: 'i' },
      '，得到 ',
      { code: '{ sum }' },
      '。',
    ],
  },
  {
    round: '第 1 轮（B2 → B1 → B0）',
    ok: false,
    activeBlock: 'b0',
    activeTarget: 'lb0-0',
    changedTarget: null,
    edges: [],
    set: { 'lb0-0': 'Empty', 'in-lb0': 'Empty' },
    explain: [
      '扫描 ',
      { code: 'sum = 0' },
      '：得到 ',
      { code: 'live_in(B0) = Empty' },
      '。第 1 轮结束，但因 ',
      { code: 'live_in(B1)' },
      ' 变了，',
      { strong: '必须进入第 2 轮' },
      '。',
    ],
  },
  {
    round: '第 2 轮（重算 B1）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: null,
    changedTarget: 'out-lb1',
    edges: ['back'],
    set: { 'out-lb1': '{ sum, i, n }' },
    explain: [
      '第 2 轮：回边 ',
      { code: 'B1 → B1' },
      ' 将 ',
      { code: 'live_in(B1) = { sum, i, n }' },
      ' 带回出口！更新为 ',
      { code: 'live_out(B1) = { sum, i, n } ∪ { sum } = { sum, i, n }' },
      '。',
    ],
  },
  {
    round: '第 2 轮（重算 B1）',
    ok: false,
    activeBlock: 'b1',
    activeTarget: null,
    changedTarget: 'lb1-3',
    edges: ['back'],
    set: { 'lb1-3': '{ sum, cond, i, n }' },
    explain: [
      '重算 ',
      { code: 'if cond goto B1 else goto B2' },
      '：活跃集合从 ',
      { code: '{ sum, cond }' },
      ' ',
      { strong: '变为' },
      ' ',
      { code: '{ sum, cond, i, n }' },
      '，补全了第 1 轮遗漏的 ',
      { code: 'i' },
      ' 和 ',
      { code: 'n' },
      '。',
    ],
  },
  {
    round: '已收敛（不动点）',
    ok: true,
    activeBlock: 'b1',
    activeTarget: 'in-lb1',
    changedTarget: null,
    edges: [],
    set: {
      'lb1-2': '{ sum, i, n }',
      'lb1-1': '{ sum, i, n }',
      'lb1-0': '{ sum, i, n }',
      'in-lb1': '{ sum, i, n }',
    },
    explain: [
      '继续向上重算，',
      { code: 'live_in(B1)' },
      ' 仍为 ',
      { code: '{ sum, i, n }' },
      '，',
      { strong: '不再变化，达到不动点' },
      '。所有基本块的 ',
      { code: 'live_in' },
      ' / ',
      { code: 'live_out' },
      ' 均已完整准确。',
    ],
  },
]

const TOTAL_STEPS = STEPS.length - 1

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
  const vals: Record<string, string> = {}
  for (let i = 0; i <= currentStep; i++) {
    Object.assign(vals, STEPS[i].set)
  }
  return vals
}

$: cur = STEPS[step]
$: vals = computeVals(step)
$: isEdge01Active = cur.edges.includes('01')
$: isEdge12Active = cur.edges.includes('12')
$: isBackActive = cur.edges.includes('back')
</script>

<CompilerWidgetShell
  badge={cur.round}
  badgeVariant={cur.ok ? 'ok' : 'default'}
  {step}
  totalSteps={TOTAL_STEPS}
  explainSegments={cur.explain}
  showDegreeToggle={false}
  onReset={handleReset}
  onPrev={handlePrev}
  onNext={handleNext}
>
  <div class="lw-stage">
    <div class="loop-layout">
      <!-- B0 (Entry) -->
      <div class="loop-block-wrap loop-b0">
        <div
          class="bb-card"
          class:bb-active={cur.activeBlock === 'b0' && !cur.changedTarget}
          class:bb-changed={cur.activeBlock === 'b0' && Boolean(cur.changedTarget)}
        >
          <div class="bb-title"><span>{BLOCKS.b0.title}</span></div>
          <div
            class="bb-io"
            class:io-active={cur.activeTarget === BLOCKS.b0.inKey}
            class:io-changed={cur.changedTarget === BLOCKS.b0.inKey}
          >
            <span>live_in</span>
            <span
              class="live-cell"
              class:is-hidden={!vals[BLOCKS.b0.inKey]}
              class:is-empty-val={vals[BLOCKS.b0.inKey] === 'Empty'}
            >
              {vals[BLOCKS.b0.inKey] || 'Empty'}
            </span>
          </div>
          <div class="bb-lines">
            {#each BLOCKS.b0.lines as line (line.id)}
              {@const lineVal = vals[line.id]}
              <div
                class="bb-line"
                class:is-active={cur.activeTarget === line.id}
                class:is-changed={cur.changedTarget === line.id}
              >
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
          <div
            class="bb-io bb-out"
            class:io-active={cur.activeTarget === BLOCKS.b0.outKey}
            class:io-changed={cur.changedTarget === BLOCKS.b0.outKey}
          >
            <span>live_out</span>
            <span
              class="live-cell"
              class:is-hidden={!vals[BLOCKS.b0.outKey]}
              class:is-empty-val={vals[BLOCKS.b0.outKey] === 'Empty'}
            >
              {vals[BLOCKS.b0.outKey] || 'Empty'}
            </span>
          </div>
        </div>
      </div>

      <!-- Vertical Arrow: B0 -> B1 -->
      <svg class="loop-v-arrow loop-v-01" viewBox="0 0 40 26" aria-hidden="true">
        <defs>
          <marker
            id="liveness-loop-v01-muted"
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
            id="liveness-loop-v01-active"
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
          class:edge-active={isEdge01Active}
          d="M 20 1 L 20 22"
          marker-end={isEdge01Active ? 'url(#liveness-loop-v01-active)' : 'url(#liveness-loop-v01-muted)'}
        />
      </svg>

      <!-- B1 (Loop Body) -->
      <div class="loop-block-wrap loop-b1">
        <div
          class="bb-card"
          class:bb-active={cur.activeBlock === 'b1' && !cur.changedTarget}
          class:bb-changed={cur.activeBlock === 'b1' && Boolean(cur.changedTarget)}
        >
          <div class="bb-title"><span>{BLOCKS.b1.title}</span></div>
          <div
            class="bb-io"
            class:io-active={cur.activeTarget === BLOCKS.b1.inKey}
            class:io-changed={cur.changedTarget === BLOCKS.b1.inKey}
          >
            <span>live_in</span>
            <span
              class="live-cell"
              class:is-hidden={!vals[BLOCKS.b1.inKey]}
              class:is-empty-val={vals[BLOCKS.b1.inKey] === 'Empty'}
            >
              {vals[BLOCKS.b1.inKey] || 'Empty'}
            </span>
          </div>
          <div class="bb-lines">
            {#each BLOCKS.b1.lines as line (line.id)}
              {@const lineVal = vals[line.id]}
              <div
                class="bb-line"
                class:is-active={cur.activeTarget === line.id}
                class:is-changed={cur.changedTarget === line.id}
              >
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
          <div
            class="bb-io bb-out"
            class:io-active={cur.activeTarget === BLOCKS.b1.outKey}
            class:io-changed={cur.changedTarget === BLOCKS.b1.outKey}
          >
            <span>live_out</span>
            <span
              class="live-cell"
              class:is-hidden={!vals[BLOCKS.b1.outKey]}
              class:is-empty-val={vals[BLOCKS.b1.outKey] === 'Empty'}
            >
              {vals[BLOCKS.b1.outKey] || 'Empty'}
            </span>
          </div>
        </div>
      </div>

      <!-- Curved Right-Side Back-Edge: B1 -> B1 -->
      <div class="loop-backedge-wrap">
        <svg
          class="loop-backedge-svg"
          viewBox="0 0 72 190"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="liveness-loop-back-muted"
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
              id="liveness-loop-back-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" class="cfg-arrowhead edge-back-active" />
            </marker>
          </defs>
          <path
            class="cfg-edge"
            class:edge-back-active={isBackActive}
            d="M 0 166 C 46 166, 46 38, 6 38"
            marker-end={isBackActive ? 'url(#liveness-loop-back-active)' : 'url(#liveness-loop-back-muted)'}
          />
        </svg>
        <span class="loop-back-label" class:edge-active={isBackActive}>回边 B1→B1</span>
      </div>

      <!-- Vertical Arrow: B1 -> B2 -->
      <svg class="loop-v-arrow loop-v-12" viewBox="0 0 40 26" aria-hidden="true">
        <defs>
          <marker
            id="liveness-loop-v12-muted"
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
            id="liveness-loop-v12-active"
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
          class:edge-active={isEdge12Active}
          d="M 20 1 L 20 22"
          marker-end={isEdge12Active ? 'url(#liveness-loop-v12-active)' : 'url(#liveness-loop-v12-muted)'}
        />
      </svg>

      <!-- B2 (Exit) -->
      <div class="loop-block-wrap loop-b2">
        <div
          class="bb-card"
          class:bb-active={cur.activeBlock === 'b2' && !cur.changedTarget}
          class:bb-changed={cur.activeBlock === 'b2' && Boolean(cur.changedTarget)}
        >
          <div class="bb-title"><span>{BLOCKS.b2.title}</span></div>
          <div
            class="bb-io"
            class:io-active={cur.activeTarget === BLOCKS.b2.inKey}
            class:io-changed={cur.changedTarget === BLOCKS.b2.inKey}
          >
            <span>live_in</span>
            <span
              class="live-cell"
              class:is-hidden={!vals[BLOCKS.b2.inKey]}
              class:is-empty-val={vals[BLOCKS.b2.inKey] === 'Empty'}
            >
              {vals[BLOCKS.b2.inKey] || 'Empty'}
            </span>
          </div>
          <div class="bb-lines">
            {#each BLOCKS.b2.lines as line (line.id)}
              {@const lineVal = vals[line.id]}
              <div
                class="bb-line"
                class:is-active={cur.activeTarget === line.id}
                class:is-changed={cur.changedTarget === line.id}
              >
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
          <div
            class="bb-io bb-out"
            class:io-active={cur.activeTarget === BLOCKS.b2.outKey}
            class:io-changed={cur.changedTarget === BLOCKS.b2.outKey}
          >
            <span>live_out</span>
            <span
              class="live-cell"
              class:is-hidden={!vals[BLOCKS.b2.outKey]}
              class:is-empty-val={vals[BLOCKS.b2.outKey] === 'Empty'}
            >
              {vals[BLOCKS.b2.outKey] || 'Empty'}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="loop-footer-meta">
      初始状态：所有基本块的 <code class="cw-code">live_in</code> / <code class="cw-code">live_out</code> 均为 <code class="cw-code">Empty</code>
    </div>
  </div>
</CompilerWidgetShell>
