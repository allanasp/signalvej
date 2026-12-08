import type { BoardNode, Level, TheoryId } from '~/types/signalvej'
import type { LevelWarning } from '~/data/engine'
import type { CatalogItem } from '~/data/catalog'
import type { Preset } from '~/data/presets'
import type { UnitText } from '~/data/text.en'
import { LEVEL_NAME, THEORY_NAME, UNITS } from '~/data/rig'
import { catalogItem } from '~/data/catalog'
import { BAND_EN, CATALOG_EN, GROUP_EN, LEVEL_NAME_EN, PRESET_EN, THEORY_NAME_EN, UNIT_EN } from '~/data/text.en'

/* Texts from the data files in the page's language. Danish sits next to the data, English in text.en.ts */
export function useText() {
  const { locale, t } = useI18n()
  const en = computed(() => locale.value === 'en')

  function levelName(l: Level): string {
    return en.value ? LEVEL_NAME_EN[l] : LEVEL_NAME[l]
  }

  function theoryName(id: TheoryId): string {
    return en.value ? THEORY_NAME_EN[id] : THEORY_NAME[id]
  }

  /* A unit from the studio preset is found by its id, one the person added by its type */
  function unit(n: BoardNode): UnitText {
    const own: UnitText = { name: n.name, summary: n.summary, points: n.points }
    if (en.value) return (!n.added && UNIT_EN[n.id]) || CATALOG_EN[n.type] || own
    if (!n.added) {
      const u = UNITS.find(x => x.id === n.id)
      if (u) return { name: u.name, summary: u.summary, points: u.points }
    }
    const c = catalogItem(n.type)
    return c ? { name: c.name, summary: c.summary, points: c.points } : own
  }

  function catalogName(c: CatalogItem): string {
    return en.value ? (CATALOG_EN[c.type]?.name ?? c.name) : c.name
  }

  function groupName(g: string): string {
    return en.value ? (GROUP_EN[g] ?? g) : g
  }

  function band(label: string): string {
    return en.value ? (BAND_EN[label] ?? label) : label
  }

  function presetName(p: Preset): string {
    return en.value ? (PRESET_EN[p.id]?.name ?? p.name) : p.name
  }

  function presetDescription(p: Preset): string {
    return en.value ? (PRESET_EN[p.id]?.description ?? p.description) : p.description
  }

  function warning(w: LevelWarning): string {
    return t(`warn.${w.code}`, { got: levelName(w.got), want: levelName(w.want).toLowerCase() })
  }

  return { en, levelName, theoryName, unit, catalogName, groupName, band, presetName, presetDescription, warning }
}
