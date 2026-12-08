<script setup lang="ts">
import { gsap } from 'gsap'
import type { BoardNode, TheoryId } from '~/types/signalvej'
import type { Flow } from '~/data/engine'
import { insOf, outsOf } from '~/data/engine'
import { LEVEL_NAME, THEORY_NAME } from '~/data/rig'

const props = defineProps<{
  node: BoardNode
  flow: Flow
  steps: string[]
  reduced: boolean
}>()

const emit = defineEmits<{
  step: [delta: number]
  theory: [id: TheoryId]
  select: [id: string]
}>()

const { board, byId, connect, removeEdge, removeNode } = useBoard()

const stepIndex = computed(() => props.steps.indexOf(props.node.id))
const live = computed(() => props.flow.live.has(props.node.id))
const warning = computed(() => props.flow.warnings.get(props.node.id))
const incoming = computed(() => props.flow.incoming.get(props.node.id))
const body = ref<HTMLElement | null>(null)

/* The preset's own mute, fader and input are run from the Kanal 1 controls above the board */
const fromControls = computed(() => ['mute', 'fader', 'in', 'pb'].includes(props.node.id))

watch(() => props.node.id, () => {
  if (props.reduced || !body.value) return
  gsap.fromTo(body.value, { opacity: 0, x: 12 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' })
})

function isMissing(text: string): boolean {
  return text.startsWith('[MANGLER]')
}

/* A live reference to the node in the board, so edits are saved */
const target = computed(() => byId.value.get(props.node.id))

const isOn = computed({
  get: () => props.node.on,
  set: (v: boolean) => { if (target.value) target.value.on = v },
})
const isMuted = computed({
  get: () => !!props.node.muted,
  set: (v: boolean) => { if (target.value) target.value.muted = v },
})
const level = computed({
  get: () => props.node.level ?? 75,
  set: (v: number) => { if (target.value) target.value.level = v },
})
const auxMode = computed({
  get: () => props.node.aux ?? 'post',
  set: (v: string) => { if (target.value) target.value.aux = v === 'pre' ? 'pre' : 'post' },
})
const AUX_OPTIONS = [
  { value: 'pre', label: 'Pre-fader', hint: 'Kopien følger ikke faderen' },
  { value: 'post', label: 'Post-fader', hint: 'Kopien følger faderen' },
]

function nameOf(id: string): string {
  return byId.value.get(id)?.name ?? id
}
function portLabel(nodeId: string, port?: string): string {
  const n = byId.value.get(nodeId)
  const p = n ? outsOf(n).find(q => q.id === port) : undefined
  return p?.label ? ` (${p.label.toLowerCase()})` : ''
}

const outgoing = computed(() => board.value.edges.filter(e => e.from === props.node.id))
const ingoing = computed(() => board.value.edges.filter(e => e.to === props.node.id))

/* Connect the output to another unit */
const connectTo = ref('')
const connectPort = ref('')
const outPorts = computed(() => outsOf(props.node))
const targets = computed(() => board.value.nodes
  .filter(n => n.id !== props.node.id && insOf(n).length > 0)
  .map(n => ({ value: n.id, label: n.name })))
const portOptions = computed(() => outPorts.value.map(p => ({ value: p.id, label: p.label ?? p.id })))
const connectMsg = ref('')

watch(() => props.node.id, () => {
  connectTo.value = ''
  connectPort.value = outPorts.value[0]?.id ?? ''
  connectMsg.value = ''
}, { immediate: true })

function doConnect() {
  if (!connectTo.value) {
    connectMsg.value = 'Vælg først, hvor kablet skal hen.'
    return
  }
  const e = connect(props.node.id, connectTo.value, connectPort.value || undefined)
  connectMsg.value = e ? `Kabel lagt fra ${props.node.name} til ${nameOf(connectTo.value)}.` : 'Det kabel findes allerede.'
  connectTo.value = ''
}

function doRemoveNode() {
  const name = props.node.name
  const next = props.steps.find(id => id !== props.node.id)
  removeNode(props.node.id)
  connectMsg.value = `${name} er fjernet.`
  if (next) emit('select', next)
}
</script>

<template>
  <section class="panel" aria-labelledby="panel-title">
    <p class="kicker">
      <span v-if="stepIndex >= 0">Trin {{ stepIndex + 1 }} af {{ steps.length }}</span>
      <span aria-hidden="true">·</span>
      <span>{{ flow.stops.get(node.id) === 'slukket' ? 'Slukket' : live ? 'Har signal' : 'Tavs lige nu' }}</span>
    </p>

    <div ref="body" class="body">
      <h2 id="panel-title" class="title">{{ node.name }}</h2>

      <dl class="levels">
        <div>
          <dt>Før</dt>
          <dd>{{ node.levelIn ? LEVEL_NAME[node.levelIn] : (incoming ? LEVEL_NAME[incoming] : 'Ingen') }}</dd>
        </div>
        <div aria-hidden="true" class="arrow">→</div>
        <div>
          <dt>Efter</dt>
          <dd>{{ node.levelOut ? LEVEL_NAME[node.levelOut] : (incoming ? LEVEL_NAME[incoming] : 'Ingen') }}</dd>
        </div>
      </dl>

      <p v-if="warning" class="warning" role="status">
        <strong>Niveauet passer ikke.</strong>
        <span v-if="incoming"> Der kommer {{ LEVEL_NAME[incoming].toLowerCase() }} ind.</span>
        {{ warning }}
      </p>

      <p class="summary">{{ node.summary }}</p>

      <ul v-if="node.points.length" class="points">
        <li v-for="p in node.points" :key="p" :class="{ missing: isMissing(p) }">{{ p }}</li>
      </ul>

      <div v-if="node.theory.length" class="theory">
        <span class="theory-label">Teori her</span>
        <GTButton v-for="t in node.theory" :key="t" variant="outlined" size="sm" @click="emit('theory', t)">
          {{ THEORY_NAME[t] }}
        </GTButton>
      </div>
    </div>

    <div class="nav">
      <GTButton variant="outlined" :disabled="stepIndex <= 0" @click="emit('step', -1)">Forrige trin</GTButton>
      <GTButton variant="primary" :disabled="stepIndex >= steps.length - 1" @click="emit('step', 1)">Næste trin</GTButton>
    </div>

    <section class="edit" aria-labelledby="edit-title">
      <h3 id="edit-title" class="edit-title">Ret enheden</h3>

      <p v-if="fromControls" class="hint">Den styres også fra knapperne over tavlen.</p>

      <GTToggle v-if="node.role !== 'source'" v-model="isOn" label="Tændt" />
      <GTToggle v-if="node.role === 'mute' && node.id !== 'mute'" v-model="isMuted" label="Mute" />
      <GTSlider
        v-if="node.role === 'fader' && node.id !== 'fader'"
        v-model="level" :min="0" :max="100" :step="1" label="Fader" show-value
      />
      <GTRadioGroup v-if="node.role === 'aux'" v-model="auxMode" :name="`aux-${node.id}`" label="Tap" :options="AUX_OPTIONS" />

      <div class="cables">
        <h4 class="cables-title">Kabler ind</h4>
        <ul v-if="ingoing.length" class="cable-list">
          <li v-for="e in ingoing" :key="e.id">
            <span>Fra {{ nameOf(e.from) }}{{ portLabel(e.from, e.fromPort) }}</span>
            <GTButton variant="unstyled" size="sm" class="link" :aria-label="`Fjern kablet fra ${nameOf(e.from)}`" @click="removeEdge(e.id)">Fjern</GTButton>
          </li>
        </ul>
        <p v-else class="hint">Ingen.</p>

        <h4 class="cables-title">Kabler ud</h4>
        <ul v-if="outgoing.length" class="cable-list">
          <li v-for="e in outgoing" :key="e.id">
            <span>Til {{ nameOf(e.to) }}{{ portLabel(node.id, e.fromPort) }}</span>
            <GTButton variant="unstyled" size="sm" class="link" :aria-label="`Fjern kablet til ${nameOf(e.to)}`" @click="removeEdge(e.id)">Fjern</GTButton>
          </li>
        </ul>
        <p v-else class="hint">Ingen.</p>
      </div>

      <div v-if="outPorts.length" class="connect">
        <GTSelect v-model="connectTo" :options="targets" label="Læg et kabel fra udgangen til" placeholder="Vælg enhed" />
        <GTSelect v-if="outPorts.length > 1" v-model="connectPort" :options="portOptions" label="Fra udgang" />
        <GTButton variant="secondary" size="sm" @click="doConnect">Læg kabel</GTButton>
      </div>
      <p class="hint" aria-live="polite">{{ connectMsg }}</p>

      <GTButton variant="negative" size="sm" @click="doRemoveNode">Fjern {{ node.name }} fra tavlen</GTButton>
    </section>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--color-surface, #141412);
  border: 1px solid var(--sv-line-2);
  min-height: 100%;
  box-sizing: border-box;
}

.kicker {
  margin: 0;
  display: flex;
  gap: var(--space-sm);
  font-family: 'Staatliches', sans-serif;
  font-size: 0.875rem;
  letter-spacing: 0.12em;
  color: var(--sv-ink-3);
  text-transform: uppercase;
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.title {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 2.5rem;
  line-height: 1;
}

.levels {
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.levels > div:not(.arrow) {
  border: 1px solid var(--sv-line-2);
  padding: var(--space-xs) var(--space-sm);
}

.levels dt {
  font-size: 0.75rem;
  color: var(--sv-ink-3);
}

.levels dd {
  margin: 0;
  font-size: 0.9375rem;
}

.arrow {
  color: var(--sv-ink-3);
}

/* Warnings are marked in text and with a dashed border, not by colour alone */
.warning {
  margin: 0;
  padding: var(--space-sm);
  border: 2px dashed var(--sv-warn);
  line-height: 1.5;
}

.summary {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.55;
}

.points {
  margin: 0;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  color: var(--sv-ink-2);
  line-height: 1.5;
}

.points .missing {
  list-style: none;
  margin-left: -1.1rem;
  padding: var(--space-sm);
  border: 1px dashed var(--sv-warn);
  color: var(--sv-ink);
}

.theory {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
}

.theory-label {
  font-size: 0.875rem;
  color: var(--sv-ink-3);
}

.nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.edit {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
  padding-top: var(--space-md);
  border-top: 1px solid var(--sv-line-2);
}

.edit-title {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 1.5rem;
  letter-spacing: 0.04em;
}

.hint {
  margin: 0;
  color: var(--sv-ink-3);
  font-size: 0.9375rem;
}

.hint:empty {
  display: none;
}

.cables {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.cables-title {
  margin: var(--space-xs) 0 0;
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--sv-ink-3);
}

.cable-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.cable-list li {
  display: flex;
  justify-content: space-between;
  gap: var(--space-sm);
  align-items: center;
}

.link {
  text-decoration: underline;
}

.connect {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
}

.connect :deep(.select),
.connect :deep(select) {
  width: 100%;
}
</style>
