import type { Board, BoardEdge, BoardNode } from '~/types/signalvej'
import { PRESETS, presetById } from '~/data/presets'
import { catalogItem, nodeFromCatalog } from '~/data/catalog'
import { freeSpot, insOf, outsOf } from '~/data/engine'

const KEY = 'signalvej:tavle:v1'

/* The saved board, if there is one that can be read */
function saved(): Board | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const b = JSON.parse(raw) as Board
    return Array.isArray(b.nodes) && Array.isArray(b.edges) ? b : null
  }
  catch {
    /* A broken save falls back to the preset */
    return null
  }
}

let counter = 0
function newId(prefix: string, board: Board): string {
  let id = ''
  do id = `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}`
  while (board.nodes.some(n => n.id === id) || board.edges.some(e => e.id === id))
  return id
}

/* The board the person is working on, saved in the browser between visits */
export function useBoard() {
  const board = useState<Board>('board', () => PRESETS[0]!.build())
  const restored = useState('board-restored', () => false)

  /* The page is rendered with the preset. In the browser the saved board takes over, once */
  if (import.meta.client && !restored.value) {
    restored.value = true
    onMounted(() => {
      const b = saved()
      if (b) board.value = b
      /* Outside the page's own scope, so saving keeps going when the language is switched */
      effectScope(true).run(() => watch(board, v => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true }))
    })
  }

  const byId = computed(() => new Map(board.value.nodes.map(n => [n.id, n])))
  const preset = computed(() => presetById(board.value.preset))

  function loadPreset(id: string) {
    board.value = presetById(id).build()
  }

  function connect(from: string, to: string, fromPort?: string, groups: BoardEdge['groups'] = []): BoardEdge | null {
    if (from === to) return null
    const a = byId.value.get(from)
    const b = byId.value.get(to)
    if (!a || !b || !outsOf(a).length || !insOf(b).length) return null
    const port = fromPort ?? outsOf(a)[0]!.id
    if (board.value.edges.some(e => e.from === from && e.to === to && (e.fromPort ?? outsOf(a)[0]!.id) === port)) return null
    const edge: BoardEdge = { id: newId('kabel', board.value), from, to, kind: 'cable', groups: [...groups] }
    if (outsOf(a).length > 1) edge.fromPort = port
    board.value.edges.push(edge)
    return edge
  }

  /*
   * Adds a unit. "into" puts it in series on a cable, "copyFrom" takes a parallel copy from a unit.
   * "at" is where it was dropped, in board units: the unit is centred there
   */
  function add(type: string, place: { into?: string, copyFrom?: string, at?: { x: number, y: number }, near?: { x: number, y: number } }): BoardNode | null {
    const item = catalogItem(type)
    if (!item) return null
    let tx = 1300
    let ty = 120
    let groups: BoardEdge['groups'] = []
    const cut = place.into ? board.value.edges.find(e => e.id === place.into) : undefined
    const src = place.copyFrom ? byId.value.get(place.copyFrom) : undefined
    if (cut) {
      const a = byId.value.get(cut.from)
      const b = byId.value.get(cut.to)
      if (a && b) {
        tx = (a.x + a.w / 2 + b.x + b.w / 2) / 2
        ty = (a.y + a.h / 2 + b.y + b.h / 2) / 2 + 90
      }
      groups = [...cut.groups]
    }
    else if (src) {
      tx = src.x + src.w + 120
      ty = src.y + src.h + 80
    }
    else if (place.near) {
      tx = place.near.x
      ty = place.near.y
    }
    const spot = place.at
      ? { x: Math.max(0, Math.round((place.at.x - item.w / 2) / 10) * 10), y: Math.max(0, Math.round((place.at.y - item.h / 2) / 10) * 10) }
      : freeSpot(board.value, item.w, item.h, tx, ty)
    const node = nodeFromCatalog(item, newId(type, board.value), spot.x, spot.y)
    node.groups = groups
    board.value.nodes.push(node)
    if (cut) {
      board.value.edges = board.value.edges.filter(e => e.id !== cut.id)
      const first = connect(cut.from, node.id, cut.fromPort, groups)
      if (first && cut.fromPort) first.fromPort = cut.fromPort
      connect(node.id, cut.to, undefined, groups)
    }
    else if (src) {
      connect(src.id, node.id)
    }
    return node
  }

  function removeNode(id: string) {
    board.value.nodes = board.value.nodes.filter(n => n.id !== id)
    board.value.edges = board.value.edges.filter(e => e.from !== id && e.to !== id)
  }

  function removeEdge(id: string) {
    board.value.edges = board.value.edges.filter(e => e.id !== id)
  }

  function move(id: string, x: number, y: number) {
    const n = byId.value.get(id)
    if (!n) return
    n.x = Math.max(0, Math.round(x / 10) * 10)
    n.y = Math.max(0, Math.round(y / 10) * 10)
  }

  return { board, byId, preset, loadPreset, connect, add, removeNode, removeEdge, move }
}
