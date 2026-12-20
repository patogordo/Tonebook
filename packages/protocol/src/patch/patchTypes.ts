export interface BlockPatchState {
  on: boolean
  typeId: number
  /** paramId -> real-world value (range params) or option index (enum params). */
  params: Record<string, number>
  /** Params the connected device's live read (opcode `0x63`/`0x41`) didn't report a value for —
   * on firmware that predates that param, it's simply absent from the device's own per-block
   * value count (see `device/snapshot.ts`'s `applySnapshotToPatch`). `undefined` before the first
   * live read, or on a type with no such gap. Display-only: the param keeps whatever value it had
   * (usually its default), just hidden rather than shown as a working-but-inert control. */
  unsupportedParamIds?: readonly string[]
}

export type PatchState = Record<string, BlockPatchState>

export interface PresetEntry {
  id: string
  name: string
  patch: PatchState
  createdAt: number
  updatedAt: number
}
