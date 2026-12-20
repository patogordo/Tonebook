/**
 * Estado do editor e a conversa com a pedaleira: o patch na tela, a conexão (Web MIDI, Bluetooth
 * ou simulador), o que se lê do pedal e a biblioteca de presets no navegador. Uma instância só, na
 * memória da aba: o editor (/) e a IA (/ia) mexem no mesmo pedal sem reconectar.
 *
 * Porte da store do editor da Livtra (zustand) para Vue. O que o Tonebook acrescenta:
 * `applyPatch` (música e proposta da IA vão para o pedal de uma vez) e `saveToPedal` (grava o
 * preset de destino e confere lendo a memória, em `@nanocore/protocol`'s `savePatchToSlot`).
 */
import {
  ACTIVE_PRESET_SLOT,
  NanoCoreDevice,
  applySnapshotToPatch,
  buildDefaultPatch,
  findBlock,
  findKnownDeviceOutput,
  findType,
  nanocoreSpec,
  remapParamsForType,
  resolveParamPush,
  savePatchToSlot,
  validatePatch,
} from '@nanocore/protocol'
import type {
  FirmwareCapabilitySignature,
  GlobalSettings,
  MidiPortInfo,
  MidiTransport,
  OutgoingMessage,
  PatchState,
  PresetEntry,
  ProfileCatalogRecord,
  SavePresetResult,
  SavePresetStep,
  UploadPhase,
  UploadResult,
} from '@nanocore/protocol'
import { BleMidiTransport, SimulatorTransport, WebMidiTransport } from '~/midi'

export type TransportKind = 'webmidi' | 'simulator' | 'bluetooth'

export interface UploadState {
  status: 'idle' | 'running' | 'done' | 'error'
  phase?: UploadPhase
  slot?: number
  sent: number
  total: number
  failure?: Extract<UploadResult, { ok: false }>
  /** Leitura do slot depois do envio, comparada byte a byte com o que foi mandado. */
  verified?: 'ok' | 'mismatch' | 'unavailable'
}

export interface SaveState {
  running: boolean
  step: SavePresetStep | null
  result: SavePresetResult | null
}

const MAX_LOG = 300
/** Tempo para o pedal carregar um preset antes de ler de volta. */
const RECALL_SETTLE_MS = 250
const PRESETS_KEY = 'tonebook.presets.v1'
const NAMES_KEY = 'tonebook.device-preset-names.v1'
const TARGET_KEY = 'tonebook.target-slot.v1'

function readJson<T>(key: string, fallback: T): T {
  if (import.meta.server) return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  }
  catch {
    return fallback
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  }
  catch {
    // Armazenamento cheio ou bloqueado (aba anônima): exportar e importar continuam funcionando.
  }
}

const transports = {
  webmidi: new WebMidiTransport(),
  bluetooth: new BleMidiTransport(),
  simulator: new SimulatorTransport(),
} satisfies Record<TransportKind, MidiTransport>

/** Erro do navegador em texto para a pessoa. Cancelar o seletor ou a permissão não é erro (`null`). */
function friendlyTransportError(error: unknown): string | null {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  if (/cancel|abort|dismiss|user gesture/i.test(raw)) return null
  if (/not allowed|permission|denied|SecurityError/i.test(raw)) return 'O navegador bloqueou o MIDI. Libere o acesso para este site nas configurações do navegador e recarregue a página.'
  if (/not (available|supported)|no such|undefined is not/i.test(raw)) return 'Este navegador não tem essa conexão. Use o Chrome, o Edge ou o Brave, ou o simulador.'
  return 'Não deu para abrir a conexão. Tente de novo, escolha outra conexão ou use o simulador.'
}

const state = reactive({
  patch: buildDefaultPatch() as PatchState,
  chainOrder: nanocoreSpec.blocks.map(block => block.id),
  activeSlot: ACTIVE_PRESET_SLOT,
  activeSlotName: null as string | null,
  firmwareCapability: null as FirmwareCapabilitySignature | null,
  profileCatalog: null as ProfileCatalogRecord[] | null,
  irCatalog: null as ProfileCatalogRecord[] | null,
  presetNames: readJson<(string | null)[] | null>(NAMES_KEY, null),
  presetNamesLoading: false,
  presetSwitchingTo: null as number | null,
  profileUpload: { status: 'idle', sent: 0, total: 0 } as UploadState,
  irUpload: { status: 'idle', sent: 0, total: 0 } as UploadState,
  globalSettings: null as GlobalSettings | null,
  connection: {
    transportKind: 'simulator' as TransportKind,
    outputId: null as string | null,
    /** Só depois do "Conectar" (ou de achar um NanoCore pelo nome). Sem isso nada vai para o pedal. */
    connected: false,
    autoConnected: false,
    /** Canal MIDI de envio, de 1 a 16. */
    channel: 1,
    outputs: [] as MidiPortInfo[],
    ready: false,
    initializing: false,
    error: null as string | null,
  },
  log: [] as OutgoingMessage[],
  presets: readJson<PresetEntry[]>(PRESETS_KEY, []),
  activePresetId: null as string | null,
  activePresetDirty: false,
  /** Preset do pedal que recebe as músicas e as propostas da IA (0–63). Padrão: 64. */
  targetSlot: readJson<number>(TARGET_KEY, 63),
  /** Nome no pedal do que está na tela (até 8 caracteres). */
  pedalName: '',
  save: { running: false, step: null, result: null } as SaveState,
})

let stopLive: (() => void) | null = null
let unsubPorts: (() => void) | null = null
let unsubMessages: (() => void) | null = null
let generation = 0

const transportOf = () => transports[state.connection.transportKind]
const outputId = () => (state.connection.connected ? state.connection.outputId : null)
/** O pedal da conexão atual, ou `null` sem conexão: todo envio sem pedal vira nada. */
function device(): NanoCoreDevice | null {
  const id = outputId()
  return id ? new NanoCoreDevice(transportOf(), id, state.connection.channel) : null
}
const isHardware = () => state.connection.connected && state.connection.transportKind !== 'simulator'

function setPresetName(slot: number, name: string) {
  const names = state.presetNames
  if (!names || slot >= names.length || names[slot] === name) return
  names[slot] = name
  writeJson(NAMES_KEY, names)
}

async function verifyUpload(pedal: NanoCoreDevice, slot: number, data: Uint8Array, ir: boolean): Promise<UploadState['verified']> {
  const result = await pedal.readProfileData(slot, ir)
  if (!result.ok) return 'unavailable'
  if (result.body.length !== data.length) return 'mismatch'
  for (let i = 0; i < data.length; i++) if (result.body[i] !== data[i]) return 'mismatch'
  return 'ok'
}

function startLive(transport: MidiTransport, id: string) {
  stopLive?.()
  stopLive = new NanoCoreDevice(transport, id, state.connection.channel).startLive({
    onSlotChanged: (slot) => {
      state.activeSlot = slot
      void readPresetFromDevice()
    },
    onBlockOn: ({ blockId, on }) => {
      const block = state.patch[blockId]
      if (block) block.on = on
    },
    onGlobalSettings: settings => (state.globalSettings = settings),
    onParamChanged: (change) => {
      const block = state.patch[change.blockId]
      if (!block) return
      const resolved = resolveParamPush(block.typeId, change)
      if (resolved) block.params[resolved.paramId] = resolved.value
    },
  })
}

/** O que se lê do pedal ao conectar: o preset ativo primeiro, depois os nomes, os catálogos e a configuração. */
function readOnConnect() {
  void readPresetFromDevice()
    .then(() => readPresetNames())
    .then(() => readProfileCatalog())
    .then(() => readIrCatalog())
  void pollGlobalSettings()
  void pollFirmwareCapability()
}

function clearDeviceState() {
  state.activeSlotName = null
  state.firmwareCapability = null
  state.profileCatalog = null
  state.irCatalog = null
  state.globalSettings = null
}

// --- Conexão ---

async function initTransport(kind: TransportKind) {
  const mine = ++generation
  unsubPorts?.()
  unsubMessages?.()
  stopLive?.()
  unsubPorts = unsubMessages = stopLive = null
  Object.assign(state.connection, { transportKind: kind, connected: false, autoConnected: false, initializing: true, error: null })
  const transport = transports[kind]
  try {
    await transport.init()
    if (mine !== generation) return
    const outputs = transport.listOutputs()
    const nanocore = findKnownDeviceOutput(outputs)
    // Só conecta sozinho com uma porta chamada NanoCore (ou Mosaic): com várias, chutar a primeira manda MIDI para o aparelho errado.
    const connected = kind === 'simulator' || nanocore !== null
    const id = nanocore?.id ?? outputs[0]?.id ?? null
    Object.assign(state.connection, { ready: true, initializing: false, outputs, outputId: id, connected, autoConnected: kind !== 'simulator' && nanocore !== null })
    unsubPorts = transport.onPortsChanged(() => (state.connection.outputs = transport.listOutputs()))
    unsubMessages = transport.onMessageSent((message) => {
      state.log.unshift(message)
      if (state.log.length > MAX_LOG) state.log.length = MAX_LOG
    })
    if (connected && kind !== 'simulator' && id) {
      startLive(transport, id)
      readOnConnect()
    }
  }
  catch (error) {
    if (mine !== generation) return
    Object.assign(state.connection, { ready: false, initializing: false, error: friendlyTransportError(error) })
  }
}

function refreshOutputs() {
  state.connection.outputs = transportOf().listOutputs()
}

function setOutput(id: string) {
  stopLive?.()
  stopLive = null
  Object.assign(state.connection, { outputId: id, connected: state.connection.transportKind === 'simulator', autoConnected: false })
}

function setChannel(channel: number) {
  state.connection.channel = Math.min(16, Math.max(1, Math.round(channel) || 1))
}

function connectDevice() {
  const id = state.connection.outputId
  if (!id) return
  Object.assign(state.connection, { connected: true, autoConnected: false })
  if (state.connection.transportKind !== 'simulator') {
    startLive(transportOf(), id)
    readOnConnect()
  }
}

function disconnectDevice() {
  stopLive?.()
  stopLive = null
  Object.assign(state.connection, { connected: false, autoConnected: false })
  clearDeviceState()
}

function disconnectBluetooth() {
  stopLive?.()
  stopLive = null
  transports.bluetooth.disconnect()
  if (state.connection.transportKind === 'bluetooth') {
    Object.assign(state.connection, { outputs: [], outputId: null, connected: false, autoConnected: false, ready: false })
    clearDeviceState()
  }
}

// --- Leituras ---

async function readPresetFromDevice() {
  const pedal = device()
  if (!pedal) return
  const { slot, state: snapshot } = await pedal.readSnapshot(state.activeSlot)
  if (slot !== state.activeSlot) state.activeSlot = slot
  if (!snapshot) return
  if (snapshot.chainOrder) state.chainOrder = snapshot.chainOrder
  if (snapshot.name !== null) {
    state.activeSlotName = snapshot.name
    setPresetName(slot, snapshot.name)
  }
  // Junta no patch de agora (não no do começo da leitura), para não perder o que mudou no meio.
  state.patch = applySnapshotToPatch(toRaw(state.patch), snapshot)
}

async function pollGlobalSettings() {
  const settings = await device()?.readGlobalSettings()
  if (settings) state.globalSettings = settings
}

async function pollFirmwareCapability() {
  const signature = await device()?.readFirmwareCapability()
  if (signature) state.firmwareCapability = signature
}

async function setGlobalSetting(fieldId: number, value: number) {
  const settings = await device()?.setGlobalSetting(fieldId, value)
  if (settings) state.globalSettings = settings
}

async function readPresetNames() {
  const pedal = device()
  if (!pedal || state.presetNamesLoading) return
  state.presetNamesLoading = true
  try {
    const names = await pedal.readPresetNames()
    if (names.some(name => name !== null)) {
      state.presetNames = names
      writeJson(NAMES_KEY, names)
    }
  }
  finally {
    state.presetNamesLoading = false
  }
}

async function readProfileCatalog() {
  const pedal = device()
  if (!pedal) return false
  const records = await pedal.readProfileCatalog()
  if (!records.length) return false
  state.profileCatalog = records
  return true
}

async function readIrCatalog() {
  const pedal = device()
  if (!pedal) return false
  const records = await pedal.readIrCatalog()
  if (!records.length) return false
  state.irCatalog = records
  return true
}

// --- Edição ao vivo ---

function setBlockOn(blockId: string, on: boolean) {
  findBlock(blockId) // bloco desconhecido falha antes de mudar qualquer coisa
  state.patch[blockId]!.on = on
  state.activePresetDirty = true
  device()?.sendBlockOn(blockId, on)
}

function setBlockType(blockId: string, typeId: number) {
  const block = findBlock(blockId)
  const type = findType(block, typeId)
  const previous = state.patch[blockId]!
  state.patch[blockId] = { ...previous, typeId, params: remapParamsForType(block, type, previous.params), unsupportedParamIds: undefined }
  state.activePresetDirty = true
  const pedal = device()
  pedal?.sendBlockType(blockId, typeId)
  // Tipo que o firmware não tem é ignorado pelo pedal: lê de volta para a tela mostrar o que valeu.
  if (pedal && isHardware()) setTimeout(() => void readPresetFromDevice(), 250)
}

function setParam(blockId: string, paramId: string, value: number) {
  const block = state.patch[blockId]!
  block.params[paramId] = value
  state.activePresetDirty = true
  device()?.sendParam(blockId, block.typeId, paramId, value)
}

function loadPatch(patch: PatchState) {
  state.patch = structuredClone(toRaw(patch))
  state.activePresetDirty = true
}

function resetPatch() {
  state.patch = buildDefaultPatch()
  state.chainOrder = nanocoreSpec.blocks.map(block => block.id)
  state.activePresetId = null
  state.activePresetDirty = false
}

function setChainOrder(order: string[]) {
  const current = state.chainOrder
  if (order.length !== current.length || !current.every(id => order.includes(id))) return
  state.chainOrder = [...order]
  device()?.sendChainOrder(order)
}

function moveBlockInChain(blockId: string, direction: 'left' | 'right') {
  const order = [...state.chainOrder]
  const from = order.indexOf(blockId)
  const to = direction === 'left' ? from - 1 : from + 1
  if (from < 0 || to < 0 || to >= order.length) return
  ;[order[from], order[to]] = [order[to]!, order[from]!]
  setChainOrder(order)
}

function sendFullPatch() {
  device()?.sendFullPatch(toRaw(state.patch))
}

/**
 * Põe um timbre inteiro na tela e no pedal (ao vivo, sem gravar): música pronta, música da IA ou
 * preset da biblioteca. Com `name`, o nome do pedal vai junto.
 */
function applyPatch(patch: PatchState, options: { chainOrder?: string[] | null, name?: string } = {}) {
  state.patch = structuredClone(toRaw(patch))
  if (options.chainOrder?.length) state.chainOrder = [...options.chainOrder]
  if (options.name !== undefined) state.pedalName = options.name.slice(0, 8)
  state.activePresetId = null
  state.activePresetDirty = true
  const pedal = device()
  if (!pedal) return
  pedal.sendFullPatch(toRaw(state.patch))
  if (options.chainOrder?.length) pedal.sendChainOrder(options.chainOrder)
  if (options.name) pedal.renamePreset(options.name)
}

function recallProgram(program: number) {
  device()?.recallProgram(program)
}

function stepPreset(direction: 'prev' | 'next') {
  device()?.stepPreset(direction)
}

async function selectDevicePreset(slot: number) {
  const pedal = device()
  if (!pedal) return
  state.presetSwitchingTo = slot
  state.activeSlot = slot
  try {
    pedal.recallProgram(slot)
    await new Promise(resolve => setTimeout(resolve, RECALL_SETTLE_MS))
    await readPresetFromDevice()
  }
  finally {
    state.presetSwitchingTo = null
  }
}

function setTuner(on: boolean) {
  device()?.setTuner(on)
}

function setTargetSlot(slot: number) {
  state.targetSlot = Math.min(nanocoreSpec.meta.presetSlots - 1, Math.max(0, Math.round(slot)))
  writeJson(TARGET_KEY, state.targetSlot)
}

// --- Gravar no pedal ---

/** Grava o preset do pedal como ele está agora, sem mandar o editor antes (o "Salvar no slot" da Livtra). */
async function saveToDeviceSlot(slot: number) {
  const saved = (await device()?.saveToSlot(slot)) ?? false
  if (saved && state.activeSlotName) setPresetName(slot, state.activeSlotName)
  return saved
}

async function backupDeviceSlot(slot: number) {
  return (await device()?.readSavedPreset(slot)) ?? null
}

function renamePresetOnDevice(name: string) {
  const pedal = device()
  if (pedal) state.activeSlotName = pedal.renamePreset(name)
}

async function renameAndSaveActivePreset(name: string) {
  const pedal = device()
  if (!pedal) return false
  const slot = state.activeSlot
  const sent = pedal.renamePreset(name)
  state.activeSlotName = sent
  const saved = await pedal.saveToSlot(slot)
  if (saved) setPresetName(slot, sent)
  return saved
}

/**
 * Salvar de verdade: leva o preset de destino ao que está na tela (timbre, cadeia e nome), grava
 * e lê a memória de volta para conferir. O que o preset tinha antes vira um preset da biblioteca
 * ("Backup do preset N"), para desfazer.
 */
async function saveToPedal(slot = state.targetSlot, name = state.pedalName): Promise<SavePresetResult | null> {
  const pedal = device()
  if (!pedal || state.save.running) return null
  if (!isHardware()) {
    state.save = { running: false, step: null, result: { ok: false, verified: null, step: 'select', message: 'Conecte o NanoCore pelo USB ou pelo Bluetooth para gravar. O simulador não guarda presets.', backup: null, mismatches: [] } }
    return state.save.result
  }
  state.save = { running: true, step: 'backup', result: null }
  try {
    const result = await savePatchToSlot(pedal, {
      slot,
      name,
      patch: toRaw(state.patch),
      chainOrder: [...state.chainOrder],
      onStep: step => (state.save.step = step),
    })
    if (result.backup && (result.ok || result.step !== 'backup')) {
      savePresetLocal(`Backup do preset ${slot + 1} (${result.backup.name?.trim() || 'sem nome'}) ${new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`, result.backup.patch, false)
    }
    if (result.ok) {
      setPresetName(slot, name)
      state.activeSlot = slot
      state.activeSlotName = name
    }
    state.save = { running: false, step: result.step, result }
    return result
  }
  catch (error) {
    const result: SavePresetResult = { ok: false, verified: null, step: state.save.step ?? 'save', message: `Algo deu errado no meio: ${(error as Error).message}`, backup: null, mismatches: [] }
    state.save = { running: false, step: result.step, result }
    return result
  }
}

function sendTestCC(cc: number, value: number, description?: string) {
  device()?.sendCC(cc, value, description)
}

// --- Perfis AMP/FX2 e IRs ---

async function runUpload(kind: 'profileUpload' | 'irUpload', params: { slot: number, data: Uint8Array, name: string }) {
  const pedal = device()
  if (!pedal || state[kind].status === 'running') return false
  const ir = kind === 'irUpload'
  state[kind] = { status: 'running', phase: 'info', slot: params.slot, sent: 0, total: params.data.length }
  const upload = ir ? pedal.uploadIr.bind(pedal) : pedal.uploadProfile.bind(pedal)
  const result = await upload({ ...params, onProgress: (phase, sent, total) => (state[kind] = { status: 'running', phase, slot: params.slot, sent, total }) })
  if (!result.ok) {
    state[kind] = { status: 'error', slot: params.slot, sent: state[kind].sent, total: params.data.length, failure: result }
    return false
  }
  state[kind] = { status: 'done', slot: params.slot, sent: params.data.length, total: params.data.length }
  await (ir ? readIrCatalog() : readProfileCatalog())
  state[kind].verified = await verifyUpload(pedal, params.slot, params.data, ir)
  return true
}

const uploadProfile = (params: { slot: number, data: Uint8Array, name: string }) => runUpload('profileUpload', params)
const uploadIr = (params: { slot: number, data: Uint8Array, name: string }) => runUpload('irUpload', params)
const resetProfileUpload = () => (state.profileUpload = { status: 'idle', sent: 0, total: 0 })
const resetIrUpload = () => (state.irUpload = { status: 'idle', sent: 0, total: 0 })

async function backupProfileSlot(slot: number, ir: boolean) {
  const pedal = device()
  if (!pedal) return null
  const result = await pedal.readProfileData(slot, ir)
  return result.ok ? { name: result.record.name || `slot${slot + 1}`, data: result.body } : null
}

// --- Biblioteca de presets no navegador ---

function persistPresets() {
  writeJson(PRESETS_KEY, state.presets)
}

function savePresetLocal(name: string, patch: PatchState = toRaw(state.patch), select = true) {
  const entry: PresetEntry = { id: crypto.randomUUID(), name: name.trim() || 'Preset sem nome', patch: structuredClone(toRaw(patch)), createdAt: Date.now(), updatedAt: Date.now() }
  state.presets.push(entry)
  persistPresets()
  if (select) {
    state.activePresetId = entry.id
    state.activePresetDirty = false
  }
  return entry
}

function renamePreset(id: string, name: string) {
  const preset = state.presets.find(item => item.id === id)
  if (!preset) return
  preset.name = name.trim() || preset.name
  persistPresets()
}

function updateActivePreset() {
  const preset = state.presets.find(item => item.id === state.activePresetId)
  if (!preset) return
  preset.patch = structuredClone(toRaw(state.patch))
  preset.updatedAt = Date.now()
  persistPresets()
  state.activePresetDirty = false
}

function deletePreset(id: string) {
  state.presets = state.presets.filter(item => item.id !== id)
  persistPresets()
  if (state.activePresetId === id) state.activePresetId = null
}

function applyPreset(id: string) {
  const preset = state.presets.find(item => item.id === id)
  if (!preset) return
  state.patch = structuredClone(toRaw(preset.patch))
  state.activePresetId = id
  state.activePresetDirty = false
}

const exportPresets = () => JSON.stringify(state.presets, null, 2)

function importPresets(json: string): { ok: boolean, error?: string } {
  try {
    const parsed = JSON.parse(json)
    if (!Array.isArray(parsed)) return { ok: false, error: 'O arquivo precisa ser uma lista de presets em JSON.' }
    const incoming: PresetEntry[] = []
    for (const item of parsed) {
      const valid = validatePatch(item?.patch)
      if (!valid.ok) return { ok: false, error: `"${String(item?.name ?? 'sem nome')}": ${valid.error}` }
      incoming.push({ id: crypto.randomUUID(), name: String(item.name ?? 'Preset importado').slice(0, 80), patch: valid.patch, createdAt: Number(item.createdAt) || Date.now(), updatedAt: Date.now() })
    }
    state.presets.push(...incoming)
    persistPresets()
    return { ok: true }
  }
  catch (error) {
    return { ok: false, error: (error as Error).message }
  }
}

const exportCurrentPatch = () => JSON.stringify(state.patch, null, 2)

function importPatch(json: string): { ok: boolean, error?: string } {
  try {
    const result = validatePatch(JSON.parse(json))
    if (!result.ok) return result
    state.patch = result.patch
    state.activePresetId = null
    state.activePresetDirty = true
    return { ok: true }
  }
  catch (error) {
    return { ok: false, error: (error as Error).message }
  }
}

function clearLog() {
  state.log = []
}

/** Começa uma vez por aba: Web MIDI quando o navegador tem (acha o NanoCore sozinho), senão o simulador. */
let started = false
function start() {
  if (started || import.meta.server) return
  started = true
  const canWebMidi = typeof navigator.requestMIDIAccess === 'function'
  void (async () => {
    await initTransport(canWebMidi ? 'webmidi' : 'simulator')
    if (canWebMidi && !state.connection.ready) await initTransport('simulator')
  })()
}

const actions = {
  start,
  initTransport,
  refreshOutputs,
  setOutput,
  setChannel,
  connectDevice,
  disconnectDevice,
  disconnectBluetooth,
  readPresetFromDevice,
  pollGlobalSettings,
  pollFirmwareCapability,
  setGlobalSetting,
  readPresetNames,
  readProfileCatalog,
  readIrCatalog,
  setBlockOn,
  setBlockType,
  setParam,
  loadPatch,
  resetPatch,
  setChainOrder,
  moveBlockInChain,
  sendFullPatch,
  applyPatch,
  recallProgram,
  stepPreset,
  selectDevicePreset,
  setTuner,
  setTargetSlot,
  saveToDeviceSlot,
  backupDeviceSlot,
  renamePresetOnDevice,
  renameAndSaveActivePreset,
  saveToPedal,
  sendTestCC,
  uploadProfile,
  uploadIr,
  resetProfileUpload,
  resetIrUpload,
  backupProfileSlot,
  savePresetLocal,
  renamePreset,
  updateActivePreset,
  deletePreset,
  applyPreset,
  exportPresets,
  importPresets,
  exportCurrentPatch,
  importPatch,
  clearLog,
}

/** O estado é reativo e compartilhado; mude-o só pelas ações (elas falam com o pedal). */
export function useNanocore() {
  return { state, isHardware: computed(isHardware), ...actions }
}
