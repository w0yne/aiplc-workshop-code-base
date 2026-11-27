export type RecordBase = { id: number; text: string; created_at: string }
export type Message = RecordBase & { role: "user" | "assistant" }
export type Memory = RecordBase & { source: string }
export type Pair = { user: Message; assistant: Message }

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}api/${path}`, {
    method, headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`操作未完成（${response.status}）`)
  return response.status === 204 ? undefined as T : response.json()
}

export const stamp = (iso: string) => new Date(iso).toLocaleString("zh-CN", {
  month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
})
