# Signalvej

Teaching tool for studio signal flow. A Lab project on allanasp.dk. Sibling of Patchbay (allanasp/patchbay).

## Stack
- Nuxt 4, client only (`ssr: false`), built static with `nuxt generate`, deployed on Vercel via git
- Grundtone (`@grundtone/nuxt`, components prefixed `GT`) for UI and tokens; `@grundtone/design-system/dist/index.css` must stay in `css`
- GSAP (MotionPathPlugin, DrawSVGPlugin) for the board; TresJS for the 3D header
- Bun as package manager

## Structure
- `app/data/rig.ts`: units, segments, routes and the pure `routesFor(rig)` that decides what is live
- `app/components/SignalBoard.vue`: the SVG board and all GSAP animation
- `app/components/UnitPanel.vue`, `TroubleShoot.vue`, `theory/*`: explanations, quiz, theory tabs
- `app/types/signalvej.ts`: shares shapes with Patchbay's `types/patchbay.ts`

## Conventions
- Visible copy is Danish, no dashes as pause marks
- Scoped SFC styles use `/* */` comments. No `any`, no `withDefaults`
- WCAG 2.2 AA: state is never shown by colour alone (text, dashes, shapes); every unit is a keyboard button
- Respect `prefers-reduced-motion` (`useReducedMotion`)
- Only write audio facts we are sure of; mark doubt with `[MANGLER]`
