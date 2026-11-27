import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { TooltipProvider } from "./components/ui/tooltip"
import { Toaster } from "./components/ui/sonner"
import { Workspace } from "./lib/workspace"
import { App } from "./App"
import "./styles.css"

const base = import.meta.env.BASE_URL
// Normalize direct loopback visits without changing nginx's canonical URLs.
if (location.pathname !== base.slice(0,-1) && !location.pathname.startsWith(base)) {
  history.replaceState(null, "", base + location.pathname.slice(1) + location.search + location.hash)
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter basename={base}><TooltipProvider><Workspace><App/></Workspace><Toaster theme="light" position="bottom-right" richColors/></TooltipProvider></BrowserRouter>
)
