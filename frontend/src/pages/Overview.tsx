import { Link } from "react-router-dom"
import { ArrowRight, ArrowUpRight, Bookmark, CalendarDays, ClipboardCheck, Clock3, MessageSquare, NotebookPen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Empty, Heading } from "@/components/Common"
import { stamp } from "@/lib/api"
import { useWorkspace } from "@/lib/workspace"
import { checks } from "./Acceptance"

export function Overview() {
  const { messages, memory } = useWorkspace()
  const turns = messages.filter(x=>x.role === "user")
  const activities = [...turns.map(m=>({...m, kind:"对话", path:"/chat"})), ...memory.map(m=>({...m,kind:m.source,path:"/memory"}))]
    .sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,5)
  const metrics = [
    { name:"对话轮次", n:turns.length, unit:"轮", icon:MessageSquare, path:"/chat", color:"jade" },
    { name:"记忆条目", n:memory.length, unit:"条", icon:Bookmark, path:"/memory", color:"mauve" },
    { name:"待验收项", n:checks.length, unit:"项", icon:ClipboardCheck, path:"/acceptance", color:"ochre" },
  ]
  return <><Heading title="学习概览" action={<span className="date"><CalendarDays size={16}/>{new Date().toLocaleDateString("zh-CN",{month:"long",day:"numeric",weekday:"long"})}</span>}/>
    <section className="focus-band"><div><div className="focus-caption"><NotebookPen size={16}/>当前学习主题</div><h2>用 AI 写好一份周报</h2>
    <p>从整理会议摘要开始，每次完成一个短练习。</p><Button asChild><Link to="/chat">进入学习对话 <ArrowRight/></Link></Button></div>
    <img className="study-art" src={`${import.meta.env.BASE_URL}assets/study.svg`} alt="" width="250" height="164"/></section>
    <div className="metrics">{metrics.map(({name,n,unit,icon:Icon,path,color})=><Link to={path} key={name} className="metric">
      <div className="metric-top"><span className={`tile ${color}`}><Icon/></span><ArrowUpRight size={16}/></div><span className="metric-label">{name}</span><div className="metric-value">{n}<small>{unit}</small></div></Link>)}</div>
    <section className="surface"><div className="section-title"><h2><Clock3/>最近活动</h2><span>最近 5 条</span></div>
    {activities.length ? activities.map((a,i)=><Link to={a.path} className="activity" key={`${a.path}/${a.id}/${i}`}><span className={`tile small ${a.path==="/chat"?"jade":"mauve"}`}>{a.path==="/chat"?<MessageSquare/>:<Bookmark/>}</span><div><small>{a.path==="/chat"?"学习对话":`记忆 · ${a.kind}`}</small><strong>{a.text}</strong></div><time>{stamp(a.created_at)}</time></Link>):<Empty>还没有学习活动。</Empty>}</section></>
}
