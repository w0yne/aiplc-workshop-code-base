import { useEffect, useState } from "react"
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom"
import { Bookmark, ChevronRight, ClipboardCheck, LayoutGrid, Menu, MessageSquare, PanelLeftClose, PanelLeftOpen, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Heading, IconButton } from "@/components/Common"
import { useWorkspace } from "@/lib/workspace"
import { api } from "@/lib/api"
import { Overview } from "@/pages/Overview"
import { Chat } from "@/pages/Chat"
import { Memory } from "@/pages/Memory"
import { Acceptance } from "@/pages/Acceptance"

const product = "示例工作台"
const links=[{to:"/",title:"概览",icon:LayoutGrid},{to:"/chat",title:"对话",icon:MessageSquare},{to:"/memory",title:"它记了什么",icon:Bookmark},{to:"/acceptance",title:"验收清单",icon:ClipboardCheck}]
function Navigation({ close }: { close?:()=>void }) {
  return <nav aria-label="工作区导航">{links.map(({to,title,icon:Icon})=><NavLink title={title} end to={to} onClick={close} key={to} className={({isActive})=>`nav-item ${isActive?"selected":""}`}><Icon size={18}/><span>{title}</span></NavLink>)}</nav>
}
export function App() {
  const loc=useLocation()
  const {ready,failed,reload}=useWorkspace()
  const [collapse,setCollapse]=useState(false), [drawer,setDrawer]=useState(false), [reset,setReset]=useState(false),[busy,setBusy]=useState(false)
  const current=links.find(l=>l.to===loc.pathname)?.title??"页面不存在"
  useEffect(()=>{document.title=`${current} · ${product}`;window.scrollTo(0,0)},[current])
  async function resetData(){
    setBusy(true)
    try{await api("demo/reset","POST",{}); await reload(); setReset(false);toast.success("已恢复初始演示数据")}
    catch{toast.error("重置失败，请重试")}finally{setBusy(false)}
  }
  const brand=<Link to="/" className="brand" aria-label={`${product}首页`}><img src={`${import.meta.env.BASE_URL}assets/mark.svg`} width={38} height={38} alt=""/><div>{product}</div></Link>
  return <div className={`shell ${collapse?"is-collapsed":""}`}>
    <aside className="side">{brand}<div className="nav-section">工作区</div><Navigation/>
      <div className="user-strip"><span className="initial">A</span><div><strong>示例用户 A</strong><small>工作区成员</small></div></div></aside>
    <div className="workspace"><header className="topbar"><div className="row-left"><span className="desktop-only"><IconButton label={collapse?"展开导航":"收起导航"} icon={collapse?PanelLeftOpen:PanelLeftClose} onClick={()=>setCollapse(!collapse)}/></span><span className="mobile-only"><IconButton label="打开导航" icon={Menu} onClick={()=>setDrawer(true)}/></span>
    <span className="breadcrumb">{product} <ChevronRight size={14}/> {current}</span></div><div className="row-left"><Badge variant="outline" className="prototype">原型：数据均为虚构</Badge><IconButton label="重置演示数据" icon={RotateCcw} onClick={()=>setReset(true)}/></div></header>
    <main key={loc.pathname}>{failed?<div className="empty"><p>暂时无法读取工作区数据。</p><Button variant="outline" onClick={()=>void reload()}>重试</Button></div>:!ready?<div aria-label="正在加载" aria-busy="true"><Skeleton className="h-10 w-48 mb-6"/><Skeleton className="h-52 w-full"/><Skeleton className="mt-4 h-24 w-full"/></div>:
      <Routes><Route index element={<Overview/>}/><Route path="chat" element={<Chat/>}/><Route path="memory" element={<Memory/>}/><Route path="acceptance" element={<Acceptance/>}/><Route path="*" element={<><Heading title="页面不存在"/><Button asChild><Link to="/">返回概览</Link></Button></>}/></Routes>}</main></div>
    <Sheet open={drawer} onOpenChange={setDrawer}><SheetContent side="left" className="drawer"><SheetTitle>{product}</SheetTitle><SheetDescription className="sr-only">选择工作区页面</SheetDescription><Navigation close={()=>setDrawer(false)}/></SheetContent></Sheet>
    <Dialog open={reset} onOpenChange={v=>{if(!busy)setReset(v)}}><DialogContent><DialogHeader><DialogTitle>重置演示数据？</DialogTitle><DialogDescription>当前工作区的消息与记忆会被初始虚构数据替换。此操作无法撤销。</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={busy} onClick={()=>setReset(false)}>取消</Button><Button variant="destructive" disabled={busy} onClick={resetData}>确认重置</Button></DialogFooter></DialogContent></Dialog>
  </div>
}
