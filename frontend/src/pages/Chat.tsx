import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowUp, BookOpen, MessageSquare, UserRound } from "lucide-react"
import { toast } from "sonner"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Empty, Heading } from "@/components/Common"
import { api, stamp, type Message, type Pair } from "@/lib/api"
import { useWorkspace } from "@/lib/workspace"

export function Chat() {
  const { messages, reload } = useWorkspace()
  const [text, setText] = useState("")
  const [pending, setPending] = useState<Message | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(()=>{ const box=bottom.current?.parentElement; if(box) box.scrollTop=box.scrollHeight },[messages,pending])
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
  return <><Heading title="学习对话" sub="拾页助手与你的练习记录"/><section className="surface conversation">
    <div className="section-title"><h2><MessageSquare/>当前会话</h2><span className="online"><i/>模拟助手</span></div>
    <div className="feed" role="log" aria-label="学习消息" aria-live="polite">
      {!messages.length && !pending && <Empty>从一个想练习的工作任务开始。</Empty>}
      {[...messages,...(pending ? [pending] : [])].map(m=><div key={m.id} className={`message ${m.role}`}>
        <div className={`tile small ${m.role==="user"?"mauve":"jade"}`}>{m.role==="user"?<UserRound/>:<BookOpen/>}</div>
        <div className="msg-body"><small>{m.role==="user"?"我":"拾页助手"} · {stamp(m.created_at)}</small><p>{m.text}</p></div></div>)}
      {pending && <div className="typing" role="status">对方正在输入<span/><span/><span/></div>}<div ref={bottom}/>
    </div>
    <form className="composer" ref={form} onSubmit={send}><Textarea aria-label="消息内容" placeholder="说说你想练习什么，或留下一条学习反馈…" value={text} maxLength={2000} onChange={e=>setText(e.target.value)} onKeyDown={e=>{
      if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.nativeEvent.keyCode!==229){e.preventDefault(); form.current?.requestSubmit()}
    }}/><div><span>脚本化模拟回复</span><Button type="submit" disabled={!text.trim()||!!pending}><ArrowUp/>发送</Button></div></form>
    </section></>
}
