<script setup lang="ts">
import { CATALOG } from '~/data/catalog'
import { PRESETS } from '~/data/presets'

const emit = defineEmits<{ added: [id: string] }>()

const { t } = useI18n()
const text = useText()
const { board, byId, preset, add, loadPreset } = useBoard()

/* The catalog, grouped the way it is listed */
const typeOptions = computed(() => {
  const groups: { label: string, options: { value: string, label: string }[] }[] = []
  for (const c of CATALOG) {
    const label = text.groupName(c.group)
    let g = groups.find(x => x.label === label)
    if (!g) groups.push(g = { label, options: [] })
    g.options.push({ value: c.type, label: text.catalogName(c) })
  }
  return groups
})

const type = ref('gate')
const where = ref<'into' | 'copy' | 'free'>('into')
const cable = ref('')
const from = ref('')
const msg = ref('')

const WHERE = computed(() => [
  { value: 'into', label: t('add.into'), hint: t('add.intoHint') },
  { value: 'copy', label: t('add.copy'), hint: t('add.copyHint') },
  { value: 'free', label: t('add.free'), hint: t('add.freeHint') },
])

function nameOf(id: string): string {
  const n = byId.value.get(id)
  return n ? text.unit(n).name : id
}

const cableOptions = computed(() => board.value.edges.map(e => ({
  value: e.id,
  label: `${nameOf(e.from)} → ${nameOf(e.to)}`,
})))
const fromOptions = computed(() => board.value.nodes
  .filter(n => n.role !== 'sink')
  .map(n => ({ value: n.id, label: text.unit(n).name })))

const isSource = computed(() => CATALOG.find(c => c.type === type.value)?.role === 'source')

function doAdd() {
  const place = isSource.value || where.value === 'free'
    ? {}
    : where.value === 'into' ? { into: cable.value } : { copyFrom: from.value }
  if (!isSource.value && where.value === 'into' && !cable.value) {
    msg.value = t('add.needCable')
    return
  }
  if (!isSource.value && where.value === 'copy' && !from.value) {
    msg.value = t('add.needUnit')
    return
  }
  const node = add(type.value, place)
  if (!node) return
  msg.value = t('add.added', { name: text.unit(node).name })
  cable.value = ''
  emit('added', node.id)
}

const presetId = ref(preset.value.id)
const presetOptions = computed(() => PRESETS.map(p => ({ value: p.id, label: text.presetName(p) })))
const presetText = computed(() => {
  const p = PRESETS.find(x => x.id === presetId.value)
  return p ? text.presetDescription(p) : ''
})

function doPreset() {
  const p = PRESETS.find(x => x.id === presetId.value)
  if (!p) return
  const name = text.presetName(p)
  if (!window.confirm(t('add.confirm', { name }))) return
  loadPreset(p.id)
  msg.value = t('add.loaded', { name })
  const first = board.value.nodes[0]
  if (first) emit('added', first.id)
}
</script>

<template>
  <div class="add">
    <fieldset class="group">
      <legend>{{ t('add.legend') }}</legend>
      <GTSelect v-model="type" :options="typeOptions" :label="t('add.unit')" />
      <template v-if="!isSource">
        <GTRadioGroup v-model="where" name="where" :label="t('add.where')" :options="WHERE" />
        <GTSelect v-if="where === 'into'" v-model="cable" :options="cableOptions" :label="t('add.cable')" :placeholder="t('add.chooseCable')" />
        <GTSelect v-if="where === 'copy'" v-model="from" :options="fromOptions" :label="t('add.copyFrom')" :placeholder="t('add.chooseUnit')" />
      </template>
      <p v-else class="hint">{{ t('add.sourceHint') }}</p>
      <GTButton variant="secondary" @click="doAdd">{{ t('add.add') }}</GTButton>
    </fieldset>

    <fieldset class="group">
      <legend>{{ t('add.preset') }}</legend>
      <GTSelect v-model="presetId" :options="presetOptions" :label="t('add.setup')" :help-text="presetText" />
      <GTButton variant="outlined" @click="doPreset">{{ t('add.load') }}</GTButton>
      <p class="hint">{{ t('add.saved') }}</p>
    </fieldset>

    <p class="sr-only" aria-live="polite">{{ msg }}</p>
    <p v-if="msg" class="msg" aria-hidden="true">{{ msg }}</p>
  </div>
</template>

<style scoped>
.add {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--space-md);
}

.group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
  margin: 0;
  padding: var(--space-lg);
  border: 1px solid var(--sv-line);
  background: var(--color-background-alt, #121210);
  min-width: 0;
}

/* Floated, so the legend sits inside the box like the controls above the board */
.group legend {
  float: left;
  width: 100%;
  margin: 0 0 var(--space-xs);
  padding: 0;
  font-size: 0.9375rem;
  color: var(--sv-ink-3);
}

.group :deep(select) {
  min-width: 16rem;
}

.hint {
  margin: 0;
  color: var(--sv-ink-3);
  font-size: 0.9375rem;
}

.msg {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--sv-ink-2);
}
</style>
