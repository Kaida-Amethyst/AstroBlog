<script lang="ts">
import './liveness-widget.css'
import CompilerWidgetShell from './CompilerWidgetShell.svelte'
import type { TextSegment } from './interference-graph'

interface StraightInstr {
  code: string
  live: string
  explain: TextSegment[]
}

const BADGE = '直叙指令流 · 后向扫描'

const INIT_EXPLAIN: TextSegment[] = [
  '初始状态：程序末尾出口的活跃集合为 ',
  { code: 'Empty' },
  '，上方各行尚未计算。点击“下一步”，开始自底向上逐行扫描。',
]

const INSTRS: readonly StraightInstr[] = [
  {
    code: 'a = 1',
    live: 'Empty',
    explain: [
      '处理 ',
      { code: 'a = 1' },
      '：',
      { code: 'def = { a }' },
      '，',
      { code: 'use = ∅' },
      '。从 ',
      { code: '{ a }' },
      ' 中去掉 ',
      { code: 'a' },
      '，入口 ',
      { code: 'live_in = Empty' },
      '。全部指令扫描完毕。',
    ],
  },
  {
    code: 'b = 2',
    live: '{ a }',
    explain: [
      '处理 ',
      { code: 'b = 2' },
      '：',
      { code: 'def = { b }' },
      '，',
      { code: 'use = ∅' },
      '。从 ',
      { code: '{ a, b }' },
      ' 中去掉 ',
      { code: 'b' },
      '，得到 ',
      { code: 'live_in = { a }' },
      '。',
    ],
  },
  {
    code: 'c = a + b',
    live: '{ a, b }',
    explain: [
      '处理 ',
      { code: 'c = a + b' },
      '：',
      { code: 'def = { c }' },
      '，',
      { code: 'use = { a, b }' },
      '。去掉 ',
      { code: 'c' },
      '、加入 ',
      { code: 'a, b' },
      '，得到 ',
      { code: 'live_in = { a, b }' },
      '。',
    ],
  },
  {
    code: 'd = a * 2',
    live: '{ a, b, c }',
    explain: [
      '处理 ',
      { code: 'd = a * 2' },
      '：',
      { code: 'def = { d }' },
      '，',
      { code: 'use = { a }' },
      '。去掉 ',
      { code: 'd' },
      '、加入 ',
      { code: 'a' },
      '，得到 ',
      { code: 'live_in = { a, b, c }' },
      '。注意 ',
      { code: 'a' },
      ' 在此之后不再活跃，它的生命周期到此结束。',
    ],
  },
  {
    code: 'e = b + d',
    live: '{ b, c, d }',
    explain: [
      '处理 ',
      { code: 'e = b + d' },
      '：',
      { code: 'def = { e }' },
      '，',
      { code: 'use = { b, d }' },
      '。去掉 ',
      { code: 'e' },
      '、加入 ',
      { code: 'b, d' },
      '，得到 ',
      { code: 'live_in = { b, c, d }' },
      '。',
    ],
  },
  {
    code: 'f = c + d',
    live: '{ e, c, d }',
    explain: [
      '处理 ',
      { code: 'f = c + d' },
      '：',
      { code: 'def = { f }' },
      '，',
      { code: 'use = { c, d }' },
      '。去掉 ',
      { code: 'f' },
      '、加入 ',
      { code: 'c, d' },
      '，得到 ',
      { code: 'live_in = { e, c, d }' },
      '。',
    ],
  },
  {
    code: 'g = e + f',
    live: '{ e, f }',
    explain: [
      '处理 ',
      { code: 'g = e + f' },
      '：',
      { code: 'def = { g }' },
      '，',
      { code: 'use = { e, f }' },
      '。去掉 ',
      { code: 'g' },
      '、加入 ',
      { code: 'e, f' },
      '，得到 ',
      { code: 'live_in = { e, f }' },
      '。',
    ],
  },
  {
    code: 'ret g',
    live: '{ g }',
    explain: [
      '处理 ',
      { code: 'ret g' },
      '：',
      { code: 'def = ∅' },
      '，',
      { code: 'use = { g }' },
      '。从底部 ',
      { code: 'Empty' },
      ' 加入 ',
      { code: 'g' },
      '，得到 ',
      { code: 'live_in = { g }' },
      '。',
    ],
  },
]

const TOTAL_STEPS = INSTRS.length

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

$: activeIdx = step === 0 ? -1 : TOTAL_STEPS - step
$: explainSegments = step === 0 ? INIT_EXPLAIN : INSTRS[activeIdx].explain
</script>

<CompilerWidgetShell
  badge={BADGE}
  {step}
  totalSteps={TOTAL_STEPS}
  {explainSegments}
  showDegreeToggle={false}
  onReset={handleReset}
  onPrev={handlePrev}
  onNext={handleNext}
>
  <div class="lw-stage">
    <div class="stage-header">
      <span>指令流</span>
      <span>入口活跃集 live_in</span>
    </div>

    <div class="stage-rows">
      {#each INSTRS as item, idx}
        {@const isComputed = step > 0 && idx >= TOTAL_STEPS - step}
        {@const isActive = idx === activeIdx}
        <div class="stage-row" class:is-active={isActive}>
          <span>{item.code}</span>
          <span
            class="live-cell"
            class:is-hidden={!isComputed}
            class:is-empty-val={isComputed && item.live === 'Empty'}
          >
            {isComputed ? item.live : '—'}
          </span>
        </div>
      {/each}

      <div class="stage-row is-boundary">
        <span>（指令流结束）</span>
        <span class="live-cell is-empty-val">live_out = Empty</span>
      </div>
    </div>
  </div>
</CompilerWidgetShell>
