<script setup lang="ts">
import { MousePointer2, Spline, Trash2 } from 'lucide-vue-next'
import type { BoardTool } from '~/components/SignalBoard.vue'
import { CATALOG } from '~/data/catalog'
import { PRESETS } from '~/data/presets'
import { GROUP_ICON, PRESET_ICON, iconFor } from '~/data/icons'

defineProps<{
  canRemove: boolean
}>()

const tool = defineModel<BoardTool>('tool', { required: true })

const emit = defineEmits<{
  add: [type: string]
  drop: [type: string, clientX: number, clientY: number]
  preset: [id: string]
  remove: []
}>()

const { t } = useI18n()
const text = useText()

/* The catalog in its groups, in the order it is written */
const groups = computed(() => {
  const out: { key: string, label: string, items: typeof CATALOG }[] = []
  for (const c of CATALOG) {
    let g = out.find(x => x.key === c.group)
    if (!g) out.push(g = { key: c.group, label: text.groupName(c.group), items: [] })
    g.items.push(c)
  }
  return out
})

/* Which flyout is open: a group key, 'preset' or nothing */
const open = ref<string | null>(null)
const bar = ref<HTMLElement | null>(null)

function toggle(key: string) {
  open.value = open.value === key ? null : key
}

function close() {
  open.value = null
}

function onOutside(e: PointerEvent) {
  if (open.value && bar.value && !bar.value.contains(e.target as Node)) close()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) {
    close()
    e.stopPropagation()
  }
}

/* ---------- Dragging a unit out of a flyout ---------- */

const ghost = ref<{ type: string, x: number, y: number } | null>(null)
let press: { type: string, x: number, y: number, pointer: number } | null = null

function onItemDown(e: PointerEvent, type: string) {
  if (e.button !== 0) return
  press = { type, x: e.clientX, y: e.clientY, pointer: e.pointerId }
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragUp, { once: true })
}

function onDragMove(e: PointerEvent) {
  if (!press || e.pointerId !== press.pointer) return
  if (!ghost.value && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return
  ghost.value = { type: press.type, x: e.clientX, y: e.clientY }
}

function onDragUp(e: PointerEvent) {
  window.removeEventListener('pointermove', onDragMove)
  const p = press
  press = null
  if (!p) return
  if (ghost.value) {
    ghost.value = null
    close()
    emit('drop', p.type, e.clientX, e.clientY)
  }
  /* A press without a drag is a click, which the button handles itself */
}

function onItemClick(type: string) {
  close()
  emit('add', type)
}

function choosePreset(id: string) {
  close()
  emit('preset', id)
}

onMounted(() => document.addEventListener('pointerdown', onOutside))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutside)
  window.removeEventListener('pointermove', onDragMove)
})

const ghostItem = computed(() => (ghost.value ? CATALOG.find(c => c.type === ghost.value!.type) : undefined))
</script>

<template>
  <div ref="bar" class="toolbar" role="toolbar" aria-orientation="vertical" :aria-label="t('canvas.toolbar')" @keydown="onKey">
    <button
      type="button"
      class="tool"
      :class="{ 'is-on': tool === 'select' }"
      :aria-pressed="tool === 'select'"
      :aria-label="t('canvas.select')"
      :title="t('canvas.select')"
      @click="tool = 'select'"
    >
      <MousePointer2 :size="18" :stroke-width="1.5" aria-hidden="true" />
    </button>
    <button
      type="button"
      class="tool"
      :class="{ 'is-on': tool === 'cable' }"
      :aria-pressed="tool === 'cable'"
      :aria-label="t('canvas.cable')"
      :title="t('canvas.cable')"
      @click="tool = 'cable'"
    >
      <Spline :size="18" :stroke-width="1.5" aria-hidden="true" />
    </button>

    <span class="rule" aria-hidden="true" />

    <div v-for="g in groups" :key="g.key" class="slot">
      <button
        type="button"
        class="tool"
        :class="{ 'is-on': open === g.key }"
        :aria-expanded="open === g.key"
        :aria-controls="`flyout-${g.key}`"
        :aria-label="g.label"
        :title="g.label"
        @click="toggle(g.key)"
      >
        <component :is="GROUP_ICON[g.key]" :size="18" :stroke-width="1.5" aria-hidden="true" />
      </button>
      <div v-if="open === g.key" :id="`flyout-${g.key}`" class="flyout">
        <p class="flyout-title">{{ g.label }}</p>
        <ul class="items">
          <li v-for="c in g.items" :key="c.type">
            <button
              type="button"
              class="item"
              @pointerdown="onItemDown($event, c.type)"
              @click="onItemClick(c.type)"
            >
              <component :is="iconFor(c.type)" :size="18" :stroke-width="1.5" class="item-icon" aria-hidden="true" />
              <span>{{ text.catalogName(c) }}</span>
            </button>
          </li>
        </ul>
        <p class="flyout-hint">{{ t('canvas.dragHint') }}</p>
      </div>
    </div>

    <span class="rule" aria-hidden="true" />

    <div class="slot">
      <button
        type="button"
        class="tool"
        :class="{ 'is-on': open === 'preset' }"
        :aria-expanded="open === 'preset'"
        aria-controls="flyout-preset"
        :aria-label="t('canvas.presets')"
        :title="t('canvas.presets')"
        @click="toggle('preset')"
      >
        <component :is="PRESET_ICON" :size="18" :stroke-width="1.5" aria-hidden="true" />
      </button>
      <div v-if="open === 'preset'" id="flyout-preset" class="flyout">
        <p class="flyout-title">{{ t('canvas.presets') }}</p>
        <ul class="items">
          <li v-for="p in PRESETS" :key="p.id">
            <button type="button" class="item item--preset" @click="choosePreset(p.id)">
              <span>{{ text.presetName(p) }}</span>
              <span class="item-note">{{ text.presetDescription(p) }}</span>
            </button>
          </li>
        </ul>
        <p class="flyout-hint">{{ t('canvas.savedHint') }}</p>
      </div>
    </div>
    <button
      type="button"
      class="tool"
      :disabled="!canRemove"
      :aria-label="t('canvas.remove')"
      :title="t('canvas.remove')"
      @click="emit('remove')"
    >
      <Trash2 :size="18" :stroke-width="1.5" aria-hidden="true" />
    </button>
  </div>

  <Teleport to="body">
    <div v-if="ghost && ghostItem" class="ghost" :style="{ left: `${ghost.x}px`, top: `${ghost.y}px` }" aria-hidden="true">
      <component :is="iconFor(ghostItem.type)" :size="16" :stroke-width="1.5" />
      <span>{{ ghostItem.short }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
/* A floating bar on the canvas, like the tool rail of a whiteboard */
.toolbar {
  position: absolute;
  top: var(--space-md);
  left: var(--space-md);
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-xs);
  background: var(--color-surface, #141412);
  border: 1px solid var(--sv-line-2);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}

.slot {
  position: relative;
}

.tool {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid transparent;
  background: transparent;
  color: var(--sv-ink-2);
  cursor: pointer;
  transition: background-color 120ms ease-out, color 120ms ease-out, border-color 120ms ease-out;
}

.tool:hover:not(:disabled) {
  background: var(--color-surface-alt, #1b1b18);
  color: var(--sv-ink);
}

.tool.is-on {
  background: var(--color-surface-raised, #20201d);
  border-color: var(--sv-line-2);
  color: var(--sv-ink);
}

.tool:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.tool:focus-visible,
.item:focus-visible {
  outline: 2px solid var(--sv-signal);
  outline-offset: 1px;
}

.rule {
  height: 1px;
  margin: var(--space-xs) var(--space-xs);
  background: var(--sv-line-2);
}

.flyout {
  position: absolute;
  top: calc(-1 * var(--space-xs) - 1px);
  left: calc(100% + var(--space-sm) + var(--space-xs));
  width: 16rem;
  max-height: min(28rem, 70vh);
  overflow-y: auto;
  padding: var(--space-sm);
  background: var(--color-surface, #141412);
  border: 1px solid var(--sv-line-2);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}

.flyout-title {
  margin: 0;
  padding: var(--space-xs) var(--space-sm) var(--space-sm);
  font-size: 0.875rem;
  color: var(--sv-ink-3);
}

.items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  min-height: 36px;
  padding: var(--space-xs) var(--space-sm);
  border: 0;
  background: transparent;
  color: var(--sv-ink);
  font: inherit;
  font-size: 0.9375rem;
  text-align: left;
  cursor: grab;
  touch-action: none;
}

.item:hover {
  background: var(--color-surface-alt, #1b1b18);
}

.item-icon {
  flex: none;
  color: var(--sv-ink-3);
}

.item--preset {
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding-block: var(--space-sm);
  cursor: pointer;
}

.item-note {
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--sv-ink-3);
}

.flyout-hint {
  margin: var(--space-sm) 0 0;
  padding: var(--space-sm) var(--space-sm) var(--space-xs);
  border-top: 1px solid var(--sv-line);
  font-size: 0.8125rem;
  line-height: 1.45;
  color: var(--sv-ink-3);
}

/* What follows the pointer while a unit is dragged onto the board */
.ghost {
  position: fixed;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  transform: translate(-50%, -50%);
  background: var(--color-surface-raised, #20201d);
  border: 1px solid var(--sv-ink-3);
  color: var(--sv-ink);
  font-family: 'Staatliches', sans-serif;
  font-size: 1.125rem;
  pointer-events: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}
</style>
