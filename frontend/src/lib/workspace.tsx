import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { api, type Memory, type Message } from "./api"

type State = { messages: Message[]; memory: Memory[]; ready: boolean; failed: boolean }
const initial: State = { messages: [], memory: [], ready: false, failed: false }
const Data = createContext<State & { reload: () => Promise<void> }>({ ...initial, reload: async () => {} })
export const useWorkspace = () => useContext(Data)

export function Workspace({ children }: { children: ReactNode }) {
  const [data, setData] = useState<State>(initial)
  const revision = useRef(0)
  const reload = useCallback(async () => {
    const version = ++revision.current
    try {
      const [messages, memory] = await Promise.all([api<Message[]>("messages"), api<Memory[]>("memory")])
      if (version === revision.current) setData({ messages, memory, ready: true, failed: false })
    } catch {
      if (version === revision.current) setData(s => ({ ...s, failed: true }))
    }
  }, [])
  useEffect(() => { void reload(); return () => { revision.current++ } }, [reload])
  return <Data.Provider value={{ ...data, reload }}>{children}</Data.Provider>
}
