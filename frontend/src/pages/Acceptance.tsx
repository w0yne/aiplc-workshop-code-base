import { ClipboardCheck } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Heading } from "@/components/Common"

export const checks = [
  ["对话不中断", "发送学习反馈，消息出现在当前页，页面不重新加载。"],
  ["记忆可追溯", "在记忆列表找到刚发的反馈，核对来源和记录时间。"],
  ["修改能保留", "修改一条记忆，刷新后仍能看到修改后的内容。"],
  ["删除前确认", "先取消删除，再确认删除；只有确认后记录才消失。"],
]
export function Acceptance() {
  return <><Heading title="验收清单" sub="本轮原型的检查项目与通过条件"/><section className="surface">
    <div className="section-title"><h2><ClipboardCheck/>本轮检查</h2><span>{checks.length} 项</span></div>
    <Table><TableHeader><TableRow>{["编号","验收点","通过条件","状态"].map(t=><TableHead key={t}>{t}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{checks.map(([name,detail], i)=><TableRow key={name}><TableCell className="number">0{i+1}</TableCell><TableCell>{name}</TableCell><TableCell className="wrap">{detail}</TableCell><TableCell><Badge variant="secondary">待验收</Badge></TableCell></TableRow>)}</TableBody></Table></section></>
}
