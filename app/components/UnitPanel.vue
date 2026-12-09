<script setup lang="ts">
import { gsap } from 'gsap'
import type { BoardNode, TheoryId } from '~/types/signalvej'
import type { Flow } from '~/data/engine'
import { insOf, outsOf } from '~/data/engine'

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

const { t } = useI18n()
const text = useText()
const { board, byId, connect, removeEdge, removeNode } = useBoard()

const info = computed(() => text.unit(props.node))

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

function isMissing(line: string): boolean {
  return line.startsWith('[MANGLER]') || line.startsWith('[MISSING]')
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
const AUX_OPTIONS = computed(() => [
  { value: 'pre', label: t('panel.pre'), hint: t('panel.preHint') },
  { value: 'post', label: t('panel.post'), hint: t('panel.postHint') },
])

function nameOf(id: string): string {
  const n = byId.value.get(id)
  return n ? text.unit(n).name : id
}
function portLabel(nodeId: string, port?: string): string {
  const n = byId.value.get(nodeId)
  if (!n || outsOf(n).length < 2 || !port) return ''
  return ` (${t(`panel.port.${port}`)})`
}

const outgoing = computed(() => board.value.edges.filter(e => e.from === props.node.id))
const ingoing = computed(() => board.value.edges.filter(e => e.to === props.node.id))

/* Connect the output to another unit */
const connectTo = ref('')
const connectPort = ref('')
const outPorts = computed(() => outsOf(props.node))
const targets = computed(() => board.value.nodes
  .filter(n => n.id !== props.node.id && insOf(n).length > 0)
  .map(n => ({ value: n.id, label: text.unit(n).name })))
const portOptions = computed(() => outPorts.value.map(p => ({ value: p.id, label: t(`panel.port.${p.id}`) })))
const connectMsg = ref('')

watch(() => props.node.id, () => {
  connectTo.value = ''
  connectPort.value = outPorts.value[0]?.id ?? ''
  connectMsg.value = ''
}, { immediate: true })

function doConnect() {
  if (!connectTo.value) {
    connectMsg.value = t('panel.pickFirst')
    return
  }
  const e = connect(props.node.id, connectTo.value, connectPort.value || undefined)
  connectMsg.value = e ? t('panel.laid', { from: info.value.name, to: nameOf(connectTo.value) }) : t('panel.exists')
  connectTo.value = ''
}

function doRemoveNode() {
  const name = info.value.name
  const next = props.steps.find(id => id !== props.node.id)
  removeNode(props.node.id)
  connectMsg.value = t('panel.removed', { name })
  if (next) emit('select', next)
}
</script>

<template>
  <section class="panel" aria-labelledby="panel-title">
    <p class="kicker">
      <span v-if="stepIndex >= 0">{{ t('panel.step', { n: stepIndex + 1, total: steps.length }) }}</span>
      <span aria-hidden="true">·</span>
      <span>{{ flow.stops.get(node.id) === 'slukket' ? t('panel.off') : live ? t('panel.live') : t('panel.silent') }}</span>
    </p>

    <div ref="body" class="body">
      <h2 id="panel-title" class="title">{{ info.name }}</h2>

      <dl class="levels">
        <div>
          <dt>{{ t('panel.before') }}</dt>
          <dd>{{ node.levelIn ? text.levelName(node.levelIn) : (incoming ? text.levelName(incoming) : t('panel.none')) }}</dd>
        </div>
        <div aria-hidden="true" class="arrow">→</div>
        <div>
          <dt>{{ t('panel.after') }}</dt>
          <dd>{{ node.levelOut ? text.levelName(node.levelOut) : (incoming ? text.levelName(incoming) : t('panel.none')) }}</dd>
        </div>
      </dl>

      <p v-if="warning" class="warning" role="status">
        <strong>{{ t('panel.warnTitle') }}</strong>
        <span v-if="incoming"> {{ t('panel.incoming', { level: text.en.value ? text.levelName(incoming) : text.levelName(incoming).toLowerCase() }) }}</span>
        {{ text.warning(warning) }}
      </p>

      <p class="summary">{{ info.summary }}</p>

      <ul v-if="info.points.length" class="points">
        <li v-for="p in info.points" :key="p" :class="{ missing: isMissing(p) }">{{ p }}</li>
      </ul>

      <div v-if="node.theory.length" class="theory">
        <span class="theory-label">{{ t('panel.theoryHere') }}</span>
        <GTButton v-for="th in node.theory" :key="th" variant="outlined" size="sm" @click="emit('theory', th)">
          {{ text.theoryName(th) }}
        </GTButton>
      </div>
    </div>

    <div class="nav">
      <GTButton variant="outlined" :disabled="stepIndex <= 0" @click="emit('step', -1)">{{ t('panel.prev') }}</GTButton>
      <GTButton variant="secondary" :disabled="stepIndex >= steps.length - 1" @click="emit('step', 1)">{{ t('panel.next') }}</GTButton>
    </div>

    <section class="edit" aria-labelledby="edit-title">
      <h3 id="edit-title" class="edit-title">{{ t('panel.edit') }}</h3>

      <p v-if="fromControls" class="hint">{{ t('panel.fromControls') }}</p>

      <GTToggle v-if="node.role !== 'source'" v-model="isOn" :label="t('panel.on')" />
      <GTToggle v-if="node.role === 'mute' && node.id !== 'mute'" v-model="isMuted" :label="t('panel.mute')" />
      <GTSlider
        v-if="node.role === 'fader' && node.id !== 'fader'"
        v-model="level" :min="0" :max="100" :step="1" :label="t('panel.fader')" show-value
      />
      <GTRadioGroup v-if="node.role === 'aux'" v-model="auxMode" :name="`aux-${node.id}`" :label="t('panel.tap')" :options="AUX_OPTIONS" />

      <div class="cables">
        <h4 class="cables-title">{{ t('panel.cablesIn') }}</h4>
        <ul v-if="ingoing.length" class="cable-list">
          <li v-for="e in ingoing" :key="e.id">
            <span>{{ t('panel.from', { name: nameOf(e.from) }) }}{{ portLabel(e.from, e.fromPort) }}</span>
            <GTButton variant="unstyled" size="sm" class="link" :aria-label="t('panel.removeFrom', { name: nameOf(e.from) })" @click="removeEdge(e.id)">{{ t('panel.remove') }}</GTButton>
          </li>
        </ul>
        <p v-else class="hint">{{ t('panel.noCables') }}</p>

        <h4 class="cables-title">{{ t('panel.cablesOut') }}</h4>
        <ul v-if="outgoing.length" class="cable-list">
          <li v-for="e in outgoing" :key="e.id">
            <span>{{ t('panel.to', { name: nameOf(e.to) }) }}{{ portLabel(node.id, e.fromPort) }}</span>
            <GTButton variant="unstyled" size="sm" class="link" :aria-label="t('panel.removeTo', { name: nameOf(e.to) })" @click="removeEdge(e.id)">{{ t('panel.remove') }}</GTButton>
          </li>
        </ul>
        <p v-else class="hint">{{ t('panel.noCables') }}</p>
      </div>

      <div v-if="outPorts.length" class="connect">
        <GTSelect v-model="connectTo" :options="targets" :label="t('panel.connectTo')" :placeholder="t('panel.chooseUnit')" />
        <GTSelect v-if="outPorts.length > 1" v-model="connectPort" :options="portOptions" :label="t('panel.fromPort')" />
        <GTButton variant="secondary" size="sm" @click="doConnect">{{ t('panel.lay') }}</GTButton>
      </div>
      <p class="hint" aria-live="polite">{{ connectMsg }}</p>

      <GTButton variant="negative" size="sm" @click="doRemoveNode">{{ t('panel.removeNode', { name: info.name }) }}</GTButton>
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
  font-size: 0.875rem;
  color: var(--sv-ink-3);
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

/* A label, not a heading in the type sense, so it keeps the body face */
.cables-title {
  margin: var(--space-xs) 0 0;
  font-family: 'Alata', system-ui, sans-serif;
  letter-spacing: 0;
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
