import type { ReactNode } from "react"
import { Inbox, type LucideIcon } from "lucide-react"
import { Button } from "./ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip"

export function IconButton({ label, icon: Icon, onClick, disabled }: { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean }) {
  return <Tooltip><TooltipTrigger asChild><Button aria-label={label} size="icon" variant="ghost" onClick={onClick} disabled={disabled}><Icon size={18}/></Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>
}
export function Heading({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return <div className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{action}</div>
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty"><Inbox size={24}/><p>{children}</p></div>
}
