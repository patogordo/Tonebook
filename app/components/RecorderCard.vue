<!--
  Grava esta aba (com a câmera flutuando no canto, então entram os controles e quem toca) e o som escolhido: o que
  sai do NanoCore pelo USB, o microfone ou os dois misturados. Só no computador: o navegador do celular não grava a tela.
-->
<script setup lang="ts">
import { Camera, CameraOff, Circle, Download, Square } from 'lucide-vue-next'

const supported = !!navigator.mediaDevices?.getDisplayMedia
const camStream = shallowRef<MediaStream>()
const camWidth = ref(320)
const usePedal = ref(true)
const useMic = ref(false)
const recording = ref(false)
const seconds = ref(0)
const error = ref('')
const file = ref<{ url: string, name: string }>()
let recorder: MediaRecorder | undefined
let timer: ReturnType<typeof setInterval> | undefined

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach(track => track.stop())
const clock = computed(() => `${Math.floor(seconds.value / 60)}:${String(seconds.value % 60).padStart(2, '0')}`)
const isPedal = (label: string) => /nanocore/i.test(label)

async function toggleCamera() {
  error.value = ''
  if (camStream.value) {
    stopTracks(camStream.value)
    camStream.value = undefined
    return
  }
  try {
    camStream.value = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
  }
  catch {
    error.value = 'A câmera não foi liberada.'
  }
}

// Abre a primeira entrada de áudio cujo nome passa no filtro. Sem cancelamento de eco, redução de ruído e ganho
// automático: são filtros de voz, que cortam e comprimem a guitarra.
async function openInput(match: (label: string) => boolean, missing: string): Promise<MediaStream> {
  const inputs = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput')
  let list = await inputs()
  if (!list.some(d => d.label)) {
    stopTracks(await navigator.mediaDevices.getUserMedia({ audio: true })) // os nomes só aparecem com a permissão
    list = await inputs()
  }
  const device = list.find(d => match(d.label))
  if (!device) throw new Error(missing)
  return navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: { exact: device.deviceId },
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 2,
    },
  })
}

async function start() {
  error.value = ''
  const inputs: MediaStream[] = []
  let screen: MediaStream
  try {
    if (usePedal.value) inputs.push(await openInput(isPedal, 'Não achei o áudio do NanoCore. Confira o cabo USB.'))
    if (useMic.value) inputs.push(await openInput(label => !isPedal(label), 'Não achei um microfone.'))
    screen = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: false,
      preferCurrentTab: true,
    } as DisplayMediaStreamOptions)
  }
  catch (e) {
    inputs.forEach(stopTracks)
    error.value = e instanceof DOMException ? 'A gravação não foi liberada.' : (e as Error).message
    return
  }
  // As entradas escolhidas viram uma faixa só.
  const mixer = new AudioContext()
  const mix = mixer.createMediaStreamDestination()
  for (const input of inputs) mixer.createMediaStreamSource(input).connect(mix)

  const stream = new MediaStream([...screen.getVideoTracks(), ...mix.stream.getAudioTracks()])
  const mimeType = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type))
  const chunks: Blob[] = []
  const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 256_000 })
  rec.ondataavailable = event => chunks.push(event.data)
  rec.onstop = () => {
    stopTracks(screen)
    inputs.forEach(stopTracks)
    void mixer.close()
    clearInterval(timer)
    recording.value = false
    const blob = new Blob(chunks, { type: rec.mimeType })
    if (file.value) URL.revokeObjectURL(file.value.url)
    const stamp = new Date().toLocaleString('sv').replace(/[: ]/g, '-')
    file.value = { url: URL.createObjectURL(blob), name: `tonebook-${stamp}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}` }
  }
  // Parar pelo aviso de compartilhamento do navegador também encerra a gravação.
  screen.getVideoTracks()[0]!.onended = () => rec.state === 'recording' && rec.stop()
  recorder = rec
  rec.start(1000)
  recording.value = true
  seconds.value = 0
  timer = setInterval(() => seconds.value++, 1000)
}

// Saindo da página (para a IA, por exemplo), nada fica gravando nem com a câmera ligada.
onBeforeUnmount(() => {
  if (recorder?.state === 'recording') recorder.stop()
  if (camStream.value) stopTracks(camStream.value)
  clearInterval(timer)
})
</script>

<template>
  <Card
    v-if="supported"
    class="gap-4"
  >
    <CardHeader>
      <CardTitle>Gravar vídeo</CardTitle>
      <CardDescription>
        Grava esta aba, com a câmera no canto, e o som escolhido. Quando o navegador perguntar, escolha esta aba.
      </CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-x-5 gap-y-2">
        <div class="flex items-center gap-2">
          <Checkbox
            id="rec-pedal"
            :model-value="usePedal"
            :disabled="recording"
            @update:model-value="usePedal = $event === true"
          />
          <Label for="rec-pedal">Som do NanoCore (USB)</Label>
        </div>
        <div class="flex items-center gap-2">
          <Checkbox
            id="rec-mic"
            :model-value="useMic"
            :disabled="recording"
            @update:model-value="useMic = $event === true"
          />
          <Label for="rec-mic">Microfone</Label>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          @click="toggleCamera"
        >
          <CameraOff v-if="camStream" />
          <Camera v-else />
          {{ camStream ? 'Desligar câmera' : 'Ligar câmera' }}
        </Button>
        <Button
          v-if="!recording"
          :disabled="!usePedal && !useMic"
          @click="start"
        >
          <Circle class="fill-current" />
          Gravar
        </Button>
        <Button
          v-else
          variant="destructive"
          @click="recorder?.stop()"
        >
          <Square class="fill-current" />
          Parar · <span class="tabular-nums">{{ clock }}</span>
        </Button>
        <Button
          v-if="file && !recording"
          as-child
          variant="secondary"
        >
          <a
            :href="file.url"
            :download="file.name"
          >
            <Download />
            Baixar vídeo
          </a>
        </Button>
      </div>

      <div
        v-if="camStream"
        class="flex items-center gap-3"
      >
        <Label
          for="rec-size"
          class="shrink-0"
        >Tamanho da câmera</Label>
        <input
          id="rec-size"
          v-model.number="camWidth"
          type="range"
          min="160"
          max="720"
          step="10"
          class="w-full max-w-48 accent-brand"
        >
      </div>

      <p
        v-if="error"
        class="text-sm text-destructive"
        role="alert"
      >
        {{ error }}
      </p>
    </CardContent>
  </Card>
  <Teleport
    v-if="camStream"
    to="body"
  >
    <video
      class="fixed right-4 bottom-4 z-50 aspect-[4/3] max-w-[calc(100vw-2rem)] rounded-xl border-2 bg-black object-cover shadow-lg"
      :style="{ width: `${camWidth}px` }"
      :srcObject.prop="camStream"
      autoplay
      muted
      playsinline
    />
  </Teleport>
</template>
