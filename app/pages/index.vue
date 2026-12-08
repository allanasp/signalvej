<script setup lang="ts">
import type { RigState, TheoryId, ViewMode } from '~/types/signalvej'
import type { TryOut } from '~/components/TroubleShoot.vue'
import { DEFAULT_RIG, THEORY_NAME, gainState } from '~/data/rig'
import { computeFlow, walkOrder } from '~/data/engine'

const reduced = useReducedMotion()
const { board, byId, move, loadPreset } = useBoard()

const rig = reactive<RigState>({ ...DEFAULT_RIG })
const view = ref<ViewMode>('all')
const playing = ref(false)
const selected = ref<string>('mic')
const theoryTab = ref<TheoryId>('niveauer')

const flow = computed(() => computeFlow(board.value, rig))
const steps = computed(() => walkOrder(board.value))
const node = computed(() => byId.value.get(selected.value) ?? board.value.nodes[0] ?? null)
const has = (id: string) => byId.value.has(id)

const VIEWS: { id: ViewMode, label: string }[] = [
  { id: 'all', label: 'Hele vejen' },
  { id: 'insert', label: 'Kun insert' },
  { id: 'send', label: 'Kun send og return' },
]
const NORMALS = [
  { value: 'half', label: 'Half-normalled', hint: 'Et stik i øverste jack tager en kopi' },
  { value: 'full', label: 'Fuldt normalled', hint: 'Et stik i en af dem bryder forbindelsen' },
]
const THEORY_TABS = (Object.keys(THEORY_NAME) as TheoryId[]).map(id => ({ id, label: THEORY_NAME[id] }))

function step(delta: number) {
  const list = steps.value
  if (!list.length) return
  const i = list.indexOf(selected.value)
  const next = Math.min(list.length - 1, Math.max(0, (i < 0 ? 0 : i) + delta))
  selected.value = list[next]!
}

function openTheory(id: TheoryId) {
  theoryTab.value = id
  nextTick(() => {
    document.getElementById('teori')?.scrollIntoView({ behavior: reduced.value ? 'auto' : 'smooth', block: 'start' })
    document.getElementById(`tab-${id}`)?.focus({ preventScroll: true })
  })
}

const notice = ref('')

function tryOut(t: TryOut) {
  /* The questions are about the studio preset. If its units are gone, it is loaded again */
  const needed = ['in', 'mute', 'fader', 'aux1', 'aux2', t.select]
  notice.value = ''
  if (board.value.preset !== 'studie' || !needed.every(has)) {
    loadPreset('studie')
    notice.value = 'Studiepresettet er indlæst igen, så opgaven kan vises.'
  }
  Object.assign(rig, t.rig)
  view.value = t.view
  selected.value = t.select
  playing.value = true
  nextTick(() => document.getElementById('tavle')?.scrollIntoView({ behavior: reduced.value ? 'auto' : 'smooth', block: 'start' }))
}

function reset() {
  Object.assign(rig, DEFAULT_RIG)
  view.value = 'all'
}

/* A short sentence for screen readers whenever the setup changes what is heard */
const status = computed(() => {
  const parts: string[] = []
  if (has('pb')) {
    if (!rig.cable) parts.push('Intet patchkabel. Signalet går via normallen til preamp 1.')
    else if (rig.normal === 'half') parts.push('Patchkabel i, half-normalled. Signalet deles til preamp 1 og preamp 2.')
    else parts.push('Patchkabel i, fuldt normalled. Forbindelsen til preamp 1 er brudt, og alt efter den er tavst.')
  }
  if (has('mute') && rig.mute) parts.push('Kanal 1 er muted.')
  else if (has('fader') && rig.fader === 0) parts.push('Faderen er helt nede.')
  const g = gainState(rig.gain)
  if (has('in') && g === 'klip') parts.push('Gain er for højt, signalet klipper.')
  if (has('in') && g === 'lav') parts.push('Gain er for lavt, støjen fylder.')
  const w = flow.value.warnings.size
  if (w) parts.push(`${w} ${w === 1 ? 'enhed får' : 'enheder får'} et niveau, der ikke passer.`)
  return parts.join(' ')
})

const silentCount = computed(() => board.value.nodes.filter(n => n.role === 'sink' && !flow.value.live.has(n.id)).length)

useHead({ title: 'Signalvej · lær signalveje i studiet' })
</script>

<template>
  <div class="page">
    <GTSkipLink href="#tavle">Gå til signalvejen</GTSkipLink>

    <header class="head">
      <div class="head-text">
        <p class="kicker">Lab · undervisning</p>
        <h1 class="title">Signalvej</h1>
        <p class="lead">
          Følg lyden fra mikrofonen gennem stageboks, patchbay og kanalstrip ud til højttalerne og musikerens hovedtelefoner.
          Klik på en enhed for at se, hvad der sker med signalet, og hvilket niveau det har før og efter.
          Opstillingen er en preset: tilføj dine egne enheder, træk dem rundt, og læg kablerne, som du vil.
        </p>
      </div>
      <RackHero class="head-3d" />
    </header>

    <main>
      <section id="tavle" class="board-section" aria-labelledby="tavle-title">
        <h2 id="tavle-title" class="sr-only">Signalvejen</h2>

        <div class="controls">
          <div class="control-group">
            <GTButton :variant="playing ? 'secondary' : 'primary'" :aria-pressed="playing" @click="playing = !playing">
              {{ playing ? 'Stop signal' : 'Afspil signal' }}
            </GTButton>
            <div class="seg" role="group" aria-label="Vis">
              <span class="seg-label">Vis</span>
              <GTButton
                v-for="v in VIEWS"
                :key="v.id"
                size="sm"
                :variant="view === v.id ? 'primary' : 'outlined'"
                :aria-pressed="view === v.id"
                @click="view = v.id"
              >
                {{ v.label }}
              </GTButton>
            </div>
          </div>

          <fieldset v-if="has('pb')" class="control-group">
            <legend>Patchbay</legend>
            <GTToggle v-model="rig.cable" label="Patchkabel fra stageboks 1 til preamp 2" />
            <GTRadioGroup v-model="rig.normal" name="normal" label="Normalling" :options="NORMALS" />
          </fieldset>

          <fieldset v-if="has('in') || has('fader') || has('mute')" class="control-group">
            <legend>Kanal 1</legend>
            <GTSlider v-if="has('in')" v-model="rig.gain" :min="0" :max="100" :step="1" label="Gain" show-value />
            <GTSlider v-if="has('fader')" v-model="rig.fader" :min="0" :max="100" :step="1" label="Fader" show-value />
            <GTToggle v-if="has('mute')" v-model="rig.mute" label="Mute" />
            <GTButton variant="unstyled" size="sm" class="reset" @click="reset">Nulstil</GTButton>
          </fieldset>
        </div>

        <p class="sr-only" aria-live="polite">{{ status }}</p>
        <p v-if="notice" class="note" role="status">{{ notice }}</p>

        <div class="stage">
          <div class="board-wrap" tabindex="0" role="region" aria-label="Diagram over signalvejen. Træk enhederne for at flytte dem. Rul vandret på små skærme.">
            <ClientOnly>
              <SignalBoard
                :board="board"
                :flow="flow"
                :rig="rig"
                :view="view"
                :playing="playing"
                :selected="selected"
                :reduced="reduced"
                @select="selected = $event"
                @move="move"
              />
              <template #fallback>
                <div class="board-fallback">Tegner signalvejen …</div>
              </template>
            </ClientOnly>
          </div>
          <UnitPanel
            v-if="node"
            class="panel"
            :node="node"
            :flow="flow"
            :steps="steps"
            :reduced="reduced"
            @step="step"
            @theory="openTheory"
            @select="selected = $event"
          />
        </div>

        <ul class="legend" aria-label="Signaturer">
          <li><span class="sym sym--dry" aria-hidden="true" />Tørt signal</li>
          <li><span class="sym sym--pre" aria-hidden="true" />Pre-fader kopi til medhør</li>
          <li><span class="sym sym--post" aria-hidden="true" />Post-fader kopi til rumklang</li>
          <li><span class="sym sym--wet" aria-hidden="true" />Efterklang</li>
          <li><span class="sym sym--patch" aria-hidden="true" />Patchkabel</li>
          <li><span class="sym sym--dead" aria-hidden="true" />Stiplet linje: intet signal</li>
          <li><span class="sym sym--warn" aria-hidden="true" />Stiplet ramme og NIVEAU!: forkert niveau</li>
          <li v-if="silentCount > 0" class="legend-note">{{ silentCount }} {{ silentCount === 1 ? 'udgang er' : 'udgange er' }} tavse lige nu. Se TAVS på enhederne.</li>
        </ul>
        <section class="build" aria-labelledby="byg-title">
          <h3 id="byg-title" class="h3">Byg videre på tavlen</h3>
          <AddUnit @added="selected = $event" />
        </section>
        <p v-if="reduced" class="note">Animationer er slået fra, fordi din computer beder om mindre bevægelse. Afspil viser i stedet pile på de kabler, der har signal.</p>
      </section>

      <section class="section" aria-labelledby="fejl-title">
        <h2 id="fejl-title" class="h2">Fejlsøgning fra tavlen</h2>
        <p class="section-lead">Tre spørgsmål, der løser de fleste problemer. Svar, og prøv det bagefter i diagrammet.</p>
        <TroubleShoot @try="tryOut" />
      </section>

      <section id="teori" class="section" aria-labelledby="teori-title">
        <h2 id="teori-title" class="h2">Teori</h2>
        <GTTabs v-model="theoryTab" :tabs="THEORY_TABS" aria-label="Teoriemner">
          <GTTabPanel id="niveauer"><TheoryLevels /></GTTabPanel>
          <GTTabPanel id="decibel"><TheoryDecibel /></GTTabPanel>
          <GTTabPanel id="balanceret"><TheoryBalanced /></GTTabPanel>
          <GTTabPanel id="impedans"><TheoryImpedance /></GTTabPanel>
          <GTTabPanel id="serie"><TheorySeries /></GTTabPanel>
          <GTTabPanel id="fase"><TheoryPhase /></GTTabPanel>
          <GTTabPanel id="digital"><TheoryDigital /></GTTabPanel>
        </GTTabs>
      </section>
    </main>

    <footer class="foot">
      <p>Pulte er forskellige. Signalvej følger én almindelig rækkefølge i kanalen, og den øverste jack i patchbayen følger den almindelige konvention for half-normalled.</p>
      <p>Et Lab-projekt fra allanasp.dk. Bruger samme datamodel for udstyr og stik som Patchbay.</p>
    </footer>
  </div>
</template>

<style scoped>
.page {
  max-width: 1760px;
  margin: 0 auto;
  padding: var(--space-xl) var(--space-lg) var(--space-3xl);
  display: flex;
  flex-direction: column;
  gap: var(--space-2xl);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-lg);
}

.head-text {
  flex: 1 1 30rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  max-width: 52rem;
}

.head-3d {
  flex: 1 1 26rem;
  height: 16rem;
}

.kicker {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  letter-spacing: 0.14em;
  color: var(--sv-ink-3);
}

.title {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: clamp(3.5rem, 9vw, 6.5rem);
  line-height: 0.9;
}

.lead {
  margin: 0;
  font-size: 1.1875rem;
  line-height: 1.55;
  color: var(--sv-ink-2);
}

main {
  display: flex;
  flex-direction: column;
  gap: var(--space-3xl);
}

.board-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--space-md);
  align-items: stretch;
}

.control-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
  margin: 0;
  padding: var(--space-md);
  border: 1px solid var(--sv-line);
  background: var(--color-background-alt, #121210);
  min-width: 0;
}

.control-group legend {
  padding: 0 var(--space-xs);
  font-family: 'Staatliches', sans-serif;
  letter-spacing: 0.12em;
  color: var(--sv-ink-3);
}

.seg {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs);
}

.seg-label {
  margin-right: var(--space-xs);
  color: var(--sv-ink-3);
}

.reset {
  text-decoration: underline;
}

.control-group :deep(.slider) {
  flex: 1 1 11rem;
  width: auto;
  min-width: 11rem;
}

.stage {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  align-items: flex-start;
}

.board-wrap {
  flex: 999 1 1100px;
  background: var(--sv-board);
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--sv-line);
}

.board-wrap:focus-visible {
  outline: 2px solid var(--sv-signal);
  outline-offset: 2px;
}

.board-fallback {
  aspect-ratio: 1620 / 715;
  display: grid;
  place-items: center;
  color: var(--sv-ink-3);
}

.panel {
  flex: 1 1 20rem;
  min-width: 18rem;
}

.legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm) var(--space-lg);
  font-size: 0.9375rem;
  color: var(--sv-ink-2);
}

.legend li {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.legend-note {
  color: var(--sv-ink);
}

.sym {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--sv-signal);
}

.sym--pre {
  border-radius: 0;
  width: 10px;
  height: 10px;
  transform: rotate(45deg);
  background: var(--sv-ink);
}

.sym--post {
  background: transparent;
  border: 2.5px solid var(--sv-signal);
  box-sizing: border-box;
}

.sym--wet {
  width: 18px;
  height: 18px;
  opacity: 0.75;
  filter: blur(2px);
}

.sym--patch {
  width: 22px;
  height: 5px;
  border-radius: 3px;
  background: var(--sv-patch);
}

.sym--dead {
  width: 22px;
  height: 0;
  border-radius: 0;
  background: none;
  border-top: 3px dashed var(--sv-ink-3);
}

.sym--warn {
  width: 18px;
  height: 12px;
  border-radius: 0;
  background: none;
  border: 2px dashed var(--sv-warn);
}

.build {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.h3 {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 1.75rem;
}

.note {
  margin: 0;
  color: var(--sv-ink-3);
}

.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  scroll-margin-top: var(--space-lg);
}

.h2 {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 2.75rem;
  line-height: 1;
}

.section-lead {
  margin: 0;
  color: var(--sv-ink-2);
}

.foot {
  border-top: 1px solid var(--sv-line);
  padding-top: var(--space-lg);
  color: var(--sv-ink-3);
  font-size: 0.9375rem;
  line-height: 1.5;
}

.foot p {
  margin: 0 0 var(--space-xs);
}
</style>
