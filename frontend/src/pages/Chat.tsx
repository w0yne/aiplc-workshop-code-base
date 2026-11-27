import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowUp, Blocks, MessageSquare, UserRound } from "lucide-react"
import { toast } from "sonner"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { Empty, Heading } from "@/components/Common"
import { api, stamp, type Message, type Pair } from "@/lib/api"
import { useWorkspace } from "@/lib/workspace"

const messageLimit = 2000

export function Chat() {
  const { messages, reload } = useWorkspace()
  const [text, setText] = useState("")
  const [pending, setPending] = useState<Message | null>(null)
  const [follow, setFollow] = useState(true)
  const bottom = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(()=>{ const box=bottom.current?.parentElement; if(follow && box) box.scrollTop=box.scrollHeight },[follow,messages,pending])
  async function send(e:FormEvent) {
    e.preventDefault()
    const value = text.trim()
    if (!value || pending) return
    setText(""); setPending({ id:-1, role:"user", text:value, created_at:new Date().toISOString() })
    try {
      const request=api<Pair>("messages","POST",{text:value})
      await Promise.all([request, new Promise(resolve=>setTimeout(resolve,450))])
      await reload()
    } catch { setText(value); toast.error("发送失败，已保留草稿") }
    finally { setPending(null) }
  }
  return <><Heading title="对话"/><section className="surface conversation">
    <div className="section-title flex-wrap"><h2><MessageSquare/>当前会话</h2><div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="online text-xs text-muted-foreground"><i/>模拟助手</span>
      <Label htmlFor="follow-messages" className="cursor-pointer text-xs">自动滚动<Switch id="follow-messages" checked={follow} onCheckedChange={setFollow}/></Label>
    </div></div>
    <div className="feed" role="log" aria-label="对话消息" aria-live="polite">
      {!messages.length && !pending && <Empty>暂无消息，发送第一条消息开始对话。</Empty>}
      {[...messages,...(pending ? [pending] : [])].map(m=><div key={m.id} className={`message ${m.role}`}>
        <div className={`tile small ${m.role==="user"?"mauve":"jade"}`}>{m.role==="user"?<UserRound/>:<Blocks/>}</div>
        <div className="msg-body"><small>{m.role==="user"?"我":"示例助手"} · {stamp(m.created_at)}</small><p>{m.text}</p></div></div>)}
      {pending && <div className="typing" role="status">对方正在输入<span/><span/><span/></div>}<div ref={bottom}/>
    </div>
    <form className="composer" ref={form} onSubmit={send}><Textarea aria-label="消息内容" placeholder="输入一条示例消息…" value={text} maxLength={messageLimit} onChange={e=>setText(e.target.value)} onKeyDown={e=>{
      if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.nativeEvent.keyCode!==229){e.preventDefault(); form.current?.requestSubmit()}
    }}/><div className="gap-3"><div className="flex items-center gap-2">
      <Progress aria-label="消息字数" className="h-1.5 w-20" value={text.length} max={messageLimit}/>
      <span className="tabular-nums">{text.length} / {messageLimit}</span>
    </div><Button type="submit" disabled={!text.trim()||!!pending}><ArrowUp/>发送</Button></div></form>
    </section></>
}
