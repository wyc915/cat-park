import { create } from 'zustand'
import { DEFAULT_NAME, defaultLook, type CatLook } from '../data/cat'

interface CreatorState {
  name: string
  look: CatLook
  setName: (n: string) => void
  setLook: (patch: Partial<CatLook>) => void
}

export const useCreator = create<CreatorState>()((set) => ({
  name: DEFAULT_NAME,
  look: defaultLook(),
  setName: (name) => set({ name }),
  setLook: (patch) => set((s) => ({ look: { ...s.look, ...patch } })),
}))
