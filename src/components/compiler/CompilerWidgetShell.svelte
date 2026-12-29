<script lang="ts">
import './compiler-widget.css'
import type { TextSegment } from './interference-graph'

export let badge: string
export let badgeVariant: 'default' | 'ok' = 'default'
export let step: number
export let totalSteps: number
export let explainSegments: TextSegment[]
export let showDegreeToggle = true
export let showDeg = false
export let onReset: () => void
export let onPrev: () => void
export let onNext: () => void
export let onToggleDeg: () => void = () => {}

$: progressPct = totalSteps > 0 ? Math.min(100, Math.max(0, (step / totalSteps) * 100)) : 0
</script>

<div class="compiler-widget not-prose" data-pagefind-ignore>
  <!-- Layer 1: Explanation -->
  <div class="cw-explain">
    <div class="cw-explain-head">
      <span class="cw-badge" class:is-ok={badgeVariant === 'ok'}>{badge}</span>
      <span class="cw-counter">步骤 {step} / {totalSteps}</span>
    </div>
    <p class="cw-explain-text" aria-live="polite">
      {#each explainSegments as seg}
        {#if typeof seg === 'string'}
          {seg}
        {:else if 'code' in seg}
          <code class="cw-code">{seg.code}</code>
        {:else if 'strong' in seg}
          <strong class="cw-strong">{seg.strong}</strong>
        {/if}
      {/each}
    </p>
    <div class="cw-progress-track" aria-hidden="true">
      <div class="cw-progress-fill" style={`width: ${progressPct}%`}></div>
    </div>
  </div>

  <!-- Layer 2: Stage -->
  <div class="cw-stage">
    <slot />
  </div>

  <!-- Layer 3: Controls -->
  <div class="cw-controls">
    <button class="cw-btn" type="button" on:click={onReset}>重置</button>
    <button class="cw-btn" type="button" disabled={step === 0} on:click={onPrev}>
      上一步
    </button>
    <button
      class="cw-btn cw-btn-primary"
      type="button"
      disabled={step === totalSteps}
      on:click={onNext}
    >
      下一步
    </button>
    {#if showDegreeToggle}
      <button
        class="cw-btn cw-btn-toggle"
        class:is-on={showDeg}
        type="button"
        aria-pressed={showDeg}
        on:click={onToggleDeg}
      >
        {showDeg ? '隐藏度数' : '显示度数'}
      </button>
    {/if}
  </div>
</div>
