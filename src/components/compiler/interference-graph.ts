export type NodeId = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g'

export interface NodeCoord {
  x: number
  y: number
}

export type TextSegment = string | { code: string } | { strong: string }

export type NodeVisualClass =
  | ''
  | 'is-gray'
  | 'is-potential'
  | 'is-r0'
  | 'is-r1'
  | 'is-r2'
  | 'is-spill'

export interface GreedyStep {
  node: NodeId
  cls: NodeVisualClass
  label: string
  explain: TextSegment[]
}

export interface ChaitinPushStep {
  node: NodeId
  potential?: boolean
  explain: TextSegment[]
}

export interface ChaitinPopStep {
  node: NodeId
  cls: NodeVisualClass
  label: string
  explain: TextSegment[]
}

export interface ComputedNodeState {
  id: NodeId
  x: number
  y: number
  cls: NodeVisualClass
  label: string
  deg: number
  degGray: boolean
  ring: boolean
}

export interface StackEntry {
  id: NodeId
  potential: boolean
}

export const NODE_IDS: readonly NodeId[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

/* Shared conflict graph topology (8 edges, zero crossings, viewBox 560x300) */
export const NODES: Record<NodeId, NodeCoord> = {
  a: { x: 95, y: 95 },
  b: { x: 195, y: 225 },
  c: { x: 225, y: 88 },
  d: { x: 325, y: 225 },
  e: { x: 375, y: 108 },
  f: { x: 485, y: 108 },
  g: { x: 485, y: 225 },
}

export const EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ['a', 'b'],
  ['a', 'c'],
  ['b', 'c'],
  ['b', 'd'],
  ['c', 'd'],
  ['e', 'c'],
  ['e', 'd'],
  ['e', 'f'],
]

export const STATIC_DEG: Record<NodeId, number> = {
  a: 2,
  b: 3,
  c: 4,
  d: 3,
  e: 3,
  f: 1,
  g: 0,
}

export function computeDynamicDegrees(
  removedSet: ReadonlySet<NodeId>,
): Record<NodeId, number> {
  const deg: Record<NodeId, number> = {
    a: 0,
    b: 0,
    c: 0,
    d: 0,
    e: 0,
    f: 0,
    g: 0,
  }
  for (const [u, v] of EDGES) {
    if (!removedSet.has(u) && !removedSet.has(v)) {
      deg[u]++
      deg[v]++
    }
  }
  return deg
}
