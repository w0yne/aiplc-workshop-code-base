import { useState } from "react"
import { Bookmark, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Heading, Empty, IconButton } from "@/components/Common"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useWorkspace } from "@/lib/workspace"
import { api, stamp, type Memory as Entry } from "@/lib/api"

type Editor = { kind:"add" } | { kind:"edit" | "delete"; item:Entry }
export function Memory() {
  const { memory, reload } = useWorkspace()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [query,setQuery] = useState("")
  const [source,setSource] = useState("all")
  const [text,setText] = useState("")
  const [busy,setBusy] = useState(false)
  const sources = [...new Set(memory.map(m=>m.source))]
  const selected = sources.some(s=>`source:${s}`===source) ? source : "all"
  const shown = memory.filter(m=>(selected==="all" || `source:${m.source}`===selected) &&
    `${m.text} ${m.source}`.includes(query.trim()))
  function open(value:Editor) { setText(value.kind==="add"?"":value.item.text); setEditor(value) }
  async function submit() {
    if(!editor||busy) return
    setBusy(true)
    try {
      if(editor.kind==="delete") await api(`memory/${editor.item.id}`,"DELETE")
      else if(editor.kind==="edit") await api(`memory/${editor.item.id}`,"PATCH",{text})
      else await api("memory","POST",{text,source:"手动"})
      await reload(); toast.success(editor.kind==="delete"?"记忆已删除":"记忆已保存");setEditor(null)
    } catch { toast.error("操作失败，请重试") } finally { setBusy(false) }
  }
  return <><Heading title="它记了什么" action={<Button onClick={()=>open({kind:"add"})}><Plus/>添加记忆</Button>}/>
    <section className="surface"><div className="section-title flex-wrap"><h2><Bookmark/>记忆列表 <span className="count">{shown.length}</span></h2>
    <div className="flex max-w-full flex-wrap items-center gap-2">
      <Select value={selected} onValueChange={setSource}><SelectTrigger aria-label="记忆来源" className="w-28"><SelectValue/></SelectTrigger>
        <SelectContent position="popper" align="start"><SelectItem value="all">全部来源</SelectItem>
          {sources.map(s=><SelectItem key={s} value={`source:${s}`}>{s}</SelectItem>)}</SelectContent></Select>
      <label className="search"><Search size={15}/><Input aria-label="搜索记忆" placeholder="搜索内容或来源" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div></div>
    {shown.length ? shown.map(m=><article className="memory-row" key={m.id}><span className={`tile ${m.source==="对话"?"jade":"mauve"}`}><Bookmark/></span><div className="mem-main"><strong>{m.text}</strong><div><Badge variant="secondary">{m.source}</Badge><time>{stamp(m.created_at)}</time></div></div>
      <div className="row-actions"><IconButton icon={Pencil} label="编辑记忆" onClick={()=>open({kind:"edit",item:m})}/><IconButton icon={Trash2} label="删除记忆" onClick={()=>open({kind:"delete",item:m})}/></div>
    </article>):<Empty>{query?"未找到匹配的记忆。":"暂无记忆，可以添加一条或开始对话。"}</Empty>}</section>
    <Dialog open={!!editor} onOpenChange={v=>{if(!v&&!busy)setEditor(null)}}><DialogContent><DialogHeader><DialogTitle>{editor?.kind==="delete"?"删除这条记忆？":editor?.kind==="edit"?"编辑记忆":"添加记忆"}</DialogTitle><DialogDescription>{editor?.kind==="delete"?"删除后无法恢复，原始对话不会改变。":"仅填写虚构的示例内容。"}</DialogDescription></DialogHeader>
    {editor?.kind==="delete"?<p className="confirm-text">{editor.item.text}</p>:<Textarea aria-label="记忆内容" value={text} maxLength={2000} onChange={e=>setText(e.target.value)}/>}
    <DialogFooter><Button variant="outline" disabled={busy} onClick={()=>setEditor(null)}>取消</Button><Button variant={editor?.kind==="delete"?"destructive":"default"} disabled={busy||(editor?.kind!=="delete"&&!text.trim())} onClick={submit}>{editor?.kind==="delete"?"确认删除":"保存记忆"}</Button></DialogFooter></DialogContent></Dialog></>
}
