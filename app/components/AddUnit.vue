<script setup lang="ts">
import { CATALOG } from '~/data/catalog'
import { PRESETS } from '~/data/presets'

const emit = defineEmits<{ added: [id: string] }>()

const { board, byId, preset, add, loadPreset } = useBoard()

/* The catalog, grouped the way it is listed */
const typeOptions = computed(() => {
  const groups: { label: string, options: { value: string, label: string }[] }[] = []
  for (const c of CATALOG) {
    let g = groups.find(x => x.label === c.group)
    if (!g) groups.push(g = { label: c.group, options: [] })
    g.options.push({ value: c.type, label: c.name })
  }
  return groups
})

const type = ref('gate')
const where = ref<'into' | 'copy' | 'free'>('into')
const cable = ref('')
const from = ref('')
const msg = ref('')

const WHERE = [
  { value: 'into', label: 'Sæt den ind på et kabel', hint: 'I serie: hele signalet går igennem den' },
  { value: 'copy', label: 'Send en kopi fra en enhed', hint: 'Parallelt: et nyt kabel tager en kopi' },
  { value: 'free', label: 'Læg den løst på tavlen', hint: 'Forbind den selv bagefter' },
]

const cableOptions = computed(() => board.value.edges.map(e => ({
  value: e.id,
  label: `${byId.value.get(e.from)?.name ?? e.from} → ${byId.value.get(e.to)?.name ?? e.to}`,
})))
const fromOptions = computed(() => board.value.nodes
  .filter(n => n.role !== 'sink')
  .map(n => ({ value: n.id, label: n.name })))

const isSource = computed(() => CATALOG.find(c => c.type === type.value)?.role === 'source')

function doAdd() {
  const place = isSource.value || where.value === 'free'
    ? {}
    : where.value === 'into' ? { into: cable.value } : { copyFrom: from.value }
  if (!isSource.value && where.value === 'into' && !cable.value) {
    msg.value = 'Vælg det kabel, enheden skal sidde på.'
    return
  }
  if (!isSource.value && where.value === 'copy' && !from.value) {
    msg.value = 'Vælg den enhed, kopien skal tages fra.'
    return
  }
  const node = add(type.value, place)
  if (!node) return
  msg.value = `${node.name} er sat på tavlen. Den er valgt, så du kan rette den i panelet.`
  cable.value = ''
  emit('added', node.id)
}

const presetId = ref(preset.value.id)
const presetOptions = PRESETS.map(p => ({ value: p.id, label: p.name }))
const presetText = computed(() => PRESETS.find(p => p.id === presetId.value)?.description ?? '')

function doPreset() {
  const p = PRESETS.find(x => x.id === presetId.value)
  if (!p) return
  if (!window.confirm(`Indlæs "${p.name}"? Det, der står på tavlen nu, bliver erstattet.`)) return
  loadPreset(p.id)
  msg.value = `"${p.name}" er indlæst.`
  const first = board.value.nodes[0]
  if (first) emit('added', first.id)
}
</script>

<template>
  <div class="add">
    <fieldset class="group">
      <legend>Tilføj enhed</legend>
      <GTSelect v-model="type" :options="typeOptions" label="Enhed" />
      <template v-if="!isSource">
        <GTRadioGroup v-model="where" name="where" label="Hvor" :options="WHERE" />
        <GTSelect v-if="where === 'into'" v-model="cable" :options="cableOptions" label="Kabel" placeholder="Vælg kabel" />
        <GTSelect v-if="where === 'copy'" v-model="from" :options="fromOptions" label="Kopi fra" placeholder="Vælg enhed" />
      </template>
      <p v-else class="hint">En kilde starter et signal. Den lægges løst på tavlen, og du forbinder den selv.</p>
      <GTButton variant="primary" @click="doAdd">Tilføj</GTButton>
    </fieldset>

    <fieldset class="group">
      <legend>Preset</legend>
      <GTSelect v-model="presetId" :options="presetOptions" label="Opstilling" :help-text="presetText" />
      <GTButton variant="outlined" @click="doPreset">Indlæs</GTButton>
      <p class="hint">Tavlen gemmes i din browser, så den står der, når du kommer tilbage.</p>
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
  padding: var(--space-md);
  border: 1px solid var(--sv-line);
  background: var(--color-background-alt, #121210);
  min-width: 0;
}

.group legend {
  padding: 0 var(--space-xs);
  font-family: 'Staatliches', sans-serif;
  letter-spacing: 0.12em;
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
