<script lang="ts">
import './compiler-widget.css'
import { EDGES, NODE_IDS, NODES, STATIC_DEG } from './interference-graph'
</script>

<div class="compiler-widget not-prose" data-pagefind-ignore>
  <div class="cw-stage is-standalone cw-graph-only-stage">
    <svg
      class="cw-graph-svg"
      viewBox="0 0 560 300"
      role="img"
      aria-label="冲突图静态示意图"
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

      {#each NODE_IDS as id (id)}
        <g>
          <title>变量 {id}（初始度数：{STATIC_DEG[id]}）</title>
          <circle
            class="cw-node-circle"
            cx={NODES[id].x}
            cy={NODES[id].y}
            r="24"
          />
          <text class="cw-node-label" x={NODES[id].x} y={NODES[id].y}>
            {id}
          </text>
          <text
            class="cw-deg-badge"
            x={NODES[id].x}
            y={NODES[id].y < 140 ? NODES[id].y - 34 : NODES[id].y + 36}
          >
            d={STATIC_DEG[id]}
          </text>
        </g>
      {/each}
    </svg>

    <div class="cw-static-caption">
      初始度数：c(4), b(3), d(3), e(3), a(2), f(1), g(0)
    </div>
  </div>
</div>
