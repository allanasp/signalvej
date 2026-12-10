import type { Ref } from 'vue'
import { VIEW } from '~/data/rig'

/* On a phone the board keeps a size where every unit is big enough to tap (at least 24 px).
   The frame then scrolls sideways, and two fingers zoom it in or out. */
export const ZOOM_MIN = 0.4
export const ZOOM_MAX = 1.2
const ZOOM_START = 0.68
const STEP = 1.25
/* The frame's left padding, which keeps the units clear of the toolbar */
const PAD = 64

export function useBoardZoom(wrap: Ref<HTMLElement | null>) {
  const narrow = ref(false)
  const zoom = ref(ZOOM_START)
  const moreLeft = ref(false)
  const moreRight = ref(false)

  const clamp = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100))

  /* Only phones get a width set here. Wider screens keep the board as it was */
  const style = computed(() => (narrow.value ? { '--board-w': `${Math.round(VIEW.w * zoom.value)}px`, '--board-min': '0px' } : {}))

  function edges() {
    const el = wrap.value
    if (!el) return
    moreLeft.value = el.scrollLeft > 4
    moreRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
  }

  /* Zooms around a point on screen, so what is under the fingers stays put */
  function zoomTo(next: number, clientX?: number) {
    const el = wrap.value
    const z = clamp(next)
    if (!el || z === zoom.value) return
    const rect = el.getBoundingClientRect()
    const at = (clientX ?? rect.left + el.clientWidth / 2) - rect.left
    const boardX = (el.scrollLeft + at - PAD) / zoom.value
    zoom.value = z
    nextTick(() => {
      el.scrollLeft = boardX * z + PAD - at
      edges()
    })
  }

  const zoomIn = () => zoomTo(zoom.value * STEP)
  const zoomOut = () => zoomTo(zoom.value / STEP)

  /* Two fingers pinch. One finger is left to the browser, so the page and the frame scroll as usual */
  let pinch: { d: number, z: number } | null = null
  const spread = (e: TouchEvent) => Math.hypot(e.touches[0]!.clientX - e.touches[1]!.clientX, e.touches[0]!.clientY - e.touches[1]!.clientY)

  function onTouchStart(e: TouchEvent) {
    if (e.touches.length === 2) pinch = { d: spread(e), z: zoom.value }
  }
  function onTouchMove(e: TouchEvent) {
    if (!pinch || e.touches.length !== 2) return
    e.preventDefault()
    zoomTo(pinch.z * (spread(e) / pinch.d), (e.touches[0]!.clientX + e.touches[1]!.clientX) / 2)
  }
  function onTouchEnd(e: TouchEvent) {
    if (e.touches.length < 2) pinch = null
  }

  function attach(el: HTMLElement) {
    el.addEventListener('scroll', edges, { passive: true })
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd)
    el.addEventListener('touchcancel', onTouchEnd)
  }
  function detach(el: HTMLElement) {
    el.removeEventListener('scroll', edges)
    el.removeEventListener('touchstart', onTouchStart)
    el.removeEventListener('touchmove', onTouchMove)
    el.removeEventListener('touchend', onTouchEnd)
    el.removeEventListener('touchcancel', onTouchEnd)
  }

  /* The frame only appears once the board has loaded, so the listeners follow it */
  watch(wrap, (el, before) => {
    if (before) detach(before)
    if (el) {
      attach(el)
      nextTick(edges)
    }
  })

  let query: MediaQueryList | null = null
  const sync = () => {
    narrow.value = !!query?.matches
    nextTick(edges)
  }

  onMounted(() => {
    query = window.matchMedia('(max-width: 47.99rem)')
    sync()
    query.addEventListener('change', sync)
    if (wrap.value) attach(wrap.value)
    window.addEventListener('resize', edges)
  })

  onBeforeUnmount(() => {
    query?.removeEventListener('change', sync)
    if (wrap.value) detach(wrap.value)
    window.removeEventListener('resize', edges)
  })

  return { narrow, zoom, style, moreLeft, moreRight, zoomIn, zoomOut }
}
