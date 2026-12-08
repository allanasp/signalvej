<script setup lang="ts">
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import { useLoop } from '@tresjs/core'

const props = defineProps<{ reduced: boolean }>()

/* A 1U-style patchbay face: two rows of eight jacks, a label strip over each row */
const COLS = 8
const PITCH = 0.5
const X0 = -((COLS - 1) * PITCH) / 2
const TOP_Y = 0.22
const BTM_Y = -0.22

const jacks = [TOP_Y, BTM_Y].flatMap(y => Array.from({ length: COLS }, (_, i) => [X0 + i * PITCH, y, 0.11] as [number, number, number]))
const screws: [number, number, number][] = [[-2.55, 0.32, 0.11], [-2.55, -0.32, 0.11], [2.55, 0.32, 0.11], [2.55, -0.32, 0.11]]

/* The yellow patch cord, from the first top jack to the second bottom jack, hanging forward */
const from = new Vector3(X0, TOP_Y, 0.2)
const to = new Vector3(X0 + PITCH, BTM_Y, 0.2)
const curve = new CatmullRomCurve3([
  from,
  new Vector3(X0 - 0.05, TOP_Y - 0.1, 0.45),
  new Vector3(X0 + 0.15, -0.75, 0.7),
  new Vector3(X0 + PITCH + 0.05, BTM_Y - 0.15, 0.45),
  to,
])
const cable = new TubeGeometry(curve, 80, 0.035, 12, false)

const group = shallowRef<Group | null>(null)
const pulse = shallowRef<Mesh | null>(null)

const { onBeforeRender } = useLoop()
onBeforeRender(({ elapsed }) => {
  if (props.reduced) return
  if (group.value) {
    group.value.rotation.y = Math.sin(elapsed * 0.35) * 0.14 - 0.1
    group.value.rotation.x = Math.sin(elapsed * 0.25) * 0.05 + 0.12
  }
  if (pulse.value) {
    const p = curve.getPointAt((elapsed * 0.45) % 1)
    pulse.value.position.set(p.x, p.y, p.z)
  }
})
</script>

<template>
  <TresPerspectiveCamera :position="[0, -0.2, 4.6]" :fov="38" />
  <TresAmbientLight :intensity="2.2" />
  <TresDirectionalLight :position="[2, 3, 4]" :intensity="3.5" />
  <TresPointLight :position="[-1.5, -0.6, 1.5]" color="#6b99ff" :intensity="3" :distance="5" />

  <TresGroup ref="group" :position="[0, 0.1, 0]" :rotation="[0.12, -0.1, 0]">
    <!-- Faceplate with rack ears -->
    <TresMesh>
      <TresBoxGeometry :args="[5.4, 0.9, 0.2]" />
      <TresMeshStandardMaterial color="#4a4a42" :metalness="0.4" :roughness="0.5" />
    </TresMesh>
    <TresMesh v-for="(s, i) in screws" :key="`s${i}`" :position="s" :rotation="[Math.PI / 2, 0, 0]">
      <TresCylinderGeometry :args="[0.05, 0.05, 0.03, 16]" />
      <TresMeshStandardMaterial color="#6a675e" :metalness="0.9" :roughness="0.3" />
    </TresMesh>

    <!-- Label strips -->
    <TresMesh :position="[0, TOP_Y + 0.17, 0.105]">
      <TresBoxGeometry :args="[COLS * PITCH, 0.06, 0.01]" />
      <TresMeshStandardMaterial color="#9a9486" :roughness="0.9" />
    </TresMesh>
    <TresMesh :position="[0, BTM_Y - 0.17, 0.105]">
      <TresBoxGeometry :args="[COLS * PITCH, 0.06, 0.01]" />
      <TresMeshStandardMaterial color="#9a9486" :roughness="0.9" />
    </TresMesh>

    <!-- Jacks -->
    <TresGroup v-for="(j, i) in jacks" :key="`j${i}`" :position="j">
      <TresMesh :rotation="[Math.PI / 2, 0, 0]">
        <TresCylinderGeometry :args="[0.11, 0.11, 0.05, 28]" />
        <TresMeshStandardMaterial color="#8a8679" :metalness="0.9" :roughness="0.25" />
      </TresMesh>
      <TresMesh :position="[0, 0, 0.026]" :rotation="[Math.PI / 2, 0, 0]">
        <TresCylinderGeometry :args="[0.045, 0.045, 0.01, 20]" />
        <TresMeshBasicMaterial color="#000000" />
      </TresMesh>
    </TresGroup>

    <!-- Status LED -->
    <TresMesh :position="[2.3, 0.3, 0.11]">
      <TresSphereGeometry :args="[0.035, 16, 16]" />
      <TresMeshBasicMaterial color="#6b99ff" />
    </TresMesh>

    <!-- Patch cord with plugs -->
    <TresMesh :geometry="cable">
      <TresMeshStandardMaterial color="#e8c547" :roughness="0.55" />
    </TresMesh>
    <TresMesh :position="[from.x, from.y, 0.17]" :rotation="[Math.PI / 2, 0, 0]">
      <TresCylinderGeometry :args="[0.07, 0.07, 0.14, 20]" />
      <TresMeshStandardMaterial color="#2a2a25" :metalness="0.4" :roughness="0.5" />
    </TresMesh>
    <TresMesh :position="[to.x, to.y, 0.17]" :rotation="[Math.PI / 2, 0, 0]">
      <TresCylinderGeometry :args="[0.07, 0.07, 0.14, 20]" />
      <TresMeshStandardMaterial color="#2a2a25" :metalness="0.4" :roughness="0.5" />
    </TresMesh>

    <!-- The signal, running along the cord -->
    <TresMesh ref="pulse" :position="[from.x, from.y, from.z]">
      <TresSphereGeometry :args="[0.055, 16, 16]" />
      <TresMeshBasicMaterial color="#93b5ff" />
    </TresMesh>
  </TresGroup>
</template>
