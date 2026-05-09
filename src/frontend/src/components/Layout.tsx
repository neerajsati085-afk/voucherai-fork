import { useTheme } from "@/components/ThemeProvider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAIAlerts } from "@/hooks/useBackend";
import { cn } from "@/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Bot,
  Calculator,
  ChevronLeft,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Menu,
  Moon,
  RefreshCw,
  ScanLine,
  Search,
  Sun,
  Users2,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Vouchers", icon: FileText, path: "/vouchers" },
  { label: "OCR Scanner", icon: ScanLine, path: "/scanner" },
  { label: "Expense Vault", icon: FolderOpen, path: "/vault" },
  { label: "AI Assistant", icon: Bot, path: "/ai-assistant" },
  { label: "GST Module", icon: Calculator, path: "/gst" },
  { label: "Reports", icon: BarChart3, path: "/reports" },
  { label: "Tally", icon: RefreshCw, path: "/tally" },
  { label: "Users", icon: Users2, path: "/users" },
];

const MOBILE_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Vouchers", icon: FileText, path: "/vouchers" },
  { label: "Scanner", icon: ScanLine, path: "/scanner" },
  { label: "Reports", icon: BarChart3, path: "/reports" },
  { label: "More", icon: Menu, path: "/ai-assistant" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const { data: alerts } = useAIAlerts();
  const unreadCount = alerts?.filter((a) => !a.isRead).length ?? 0;

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setCollapsed(true);
      else setCollapsed(false);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col bg-card border-r border-border transition-all duration-200 ease-out flex-shrink-0 relative z-20",
          collapsed ? "w-[72px]" : "w-[280px]",
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-border min-h-[64px]">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center shadow-[0_0_12px_rgba(59,130,246,0.3)]">
            <Zap className="w-4 h-4 text-primary" />
          </div>
          {!collapsed && (
            <span className="font-display font-bold text-lg text-foreground tracking-tight">
              VoucherAI
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPath === item.path ||
              currentPath.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                to={item.path}
                data-ocid={`nav.${item.label.toLowerCase().replace(/ /g, "_")}.link`}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group",
                  isActive
                    ? "bg-primary/15 text-primary border border-primary/25 shadow-[0_0_8px_rgba(59,130,246,0.15)]"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                <item.icon
                  className={cn(
                    "w-5 h-5 flex-shrink-0 transition-colors",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="p-3 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            data-ocid="sidebar.collapse_button"
            className="w-full flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft
              className={cn(
                "w-4 h-4 transition-transform duration-200",
                collapsed && "rotate-180",
              )}
            />
            {!collapsed && <span className="text-xs">Collapse</span>}
          </Button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-4 lg:px-6 h-16 flex items-center gap-4 flex-shrink-0">
          {/* Search */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search vouchers, bills, reports..."
                className="pl-9 bg-background/60 backdrop-blur-sm border-border/60 h-9 text-sm"
                data-ocid="topbar.search_input"
              />
            </div>
          </div>

          <div className="flex-1 md:hidden" />

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              data-ocid="topbar.theme_toggle"
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </Button>

            {/* Notifications */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                data-ocid="topbar.notifications_button"
                className="w-9 h-9 text-muted-foreground hover:text-foreground"
              >
                <Bell className="w-4 h-4" />
              </Button>
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 w-4 h-4 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0">
                  {unreadCount}
                </Badge>
              )}
            </div>

            {/* User avatar */}
            <Avatar
              className="w-8 h-8 cursor-pointer"
              data-ocid="topbar.user_avatar"
            >
              <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                VA
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-background">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-30 px-2 py-1">
        <div className="flex items-center justify-around">
          {MOBILE_NAV.map((item) => {
            const isActive =
              currentPath === item.path ||
              currentPath.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                to={item.path}
                data-ocid={`mobile_nav.${item.label.toLowerCase()}.link`}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-3 py-2 rounded-lg text-[11px] font-medium transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
