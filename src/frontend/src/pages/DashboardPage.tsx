import {
  useAIAlerts,
  useCashFlow,
  useDashboardStats,
  useMarkAlertRead,
  useVouchers,
} from "@/hooks/useBackend";
import {
  formatCurrency,
  formatDate,
  getAlertSeverityColor,
  getVoucherStatusColor,
  getVoucherTypeLabel,
} from "@/types";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// ─── Animated Counter ─────────────────────────────────────────────────────────
function AnimatedCounter({
  value,
  duration = 1500,
}: { value: number; duration?: number }) {
  const [current, setCurrent] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (value === 0) return;
    startRef.current = null;
    const animate = (ts: number) => {
      if (startRef.current === null) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setCurrent(value * eased);
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  return <span>{formatCurrency(current)}</span>;
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
interface KpiCardProps {
  label: string;
  value: number;
  trend?: number;
  icon: React.ReactNode;
  accentClass: string;
  isLoading?: boolean;
  ocid: string;
}

function KpiCard({
  label,
  value,
  trend,
  icon,
  accentClass,
  isLoading,
  ocid,
}: KpiCardProps) {
  const isPositive = (trend ?? 0) >= 0;
  return (
    <div
      data-ocid={ocid}
      className="group relative glass rounded-xl p-5 flex flex-col gap-3 hover:shadow-glow-primary transition-smooth cursor-default overflow-hidden"
    >
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-smooth pointer-events-none rounded-xl bg-primary/5" />
      <div className="flex items-center justify-between">
        <div className={`p-2.5 rounded-lg ${accentClass}`}>{icon}</div>
        {trend !== undefined && (
          <span
            className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
              isPositive
                ? "text-emerald-400 bg-emerald-400/10"
                : "text-red-400 bg-red-400/10"
            }`}
          >
            {isPositive ? "▲" : "▼"} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
          {label}
        </p>
        {isLoading ? (
          <div className="h-7 w-32 bg-white/10 animate-pulse rounded" />
        ) : (
          <p className="text-xl font-bold font-display text-foreground">
            <AnimatedCounter value={value} />
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-white/10 ${className}`} />;
}

// ─── Custom Chart Tooltip ──────────────────────────────────────────────────────
function DarkTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg p-3 text-sm shadow-xl">
      <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: p.color }}
          />
          <span className="text-foreground font-semibold">
            {formatCurrency(p.value)}
          </span>
          <span className="text-muted-foreground text-xs">{p.name}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Quick Actions Config ─────────────────────────────────────────────────────
const QUICK_ACTIONS = [
  {
    label: "New Voucher",
    route: "/vouchers",
    bg: "bg-blue-500/20 hover:bg-blue-500/30 border-blue-500/30",
    text: "text-blue-300",
    icon: "📄",
    ocid: "dashboard.quick_action.new_voucher",
  },
  {
    label: "Upload Bill",
    route: "/scanner",
    bg: "bg-purple-500/20 hover:bg-purple-500/30 border-purple-500/30",
    text: "text-purple-300",
    icon: "📷",
    ocid: "dashboard.quick_action.upload_bill",
  },
  {
    label: "AI Assistant",
    route: "/ai-assistant",
    bg: "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/30",
    text: "text-emerald-300",
    icon: "🤖",
    ocid: "dashboard.quick_action.ai_assistant",
  },
  {
    label: "GST Report",
    route: "/gst",
    bg: "bg-orange-500/20 hover:bg-orange-500/30 border-orange-500/30",
    text: "text-orange-300",
    icon: "📊",
    ocid: "dashboard.quick_action.gst_report",
  },
];

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: cashFlow, isLoading: cashFlowLoading } = useCashFlow(30n);
  const { data: alerts, isLoading: alertsLoading } = useAIAlerts();
  const { data: vouchers, isLoading: vouchersLoading } = useVouchers();
  const markAlertRead = useMarkAlertRead();

  const today = new Date();
  const greetingHour = today.getHours();
  const greeting =
    greetingHour < 12
      ? "Good morning"
      : greetingHour < 18
        ? "Good afternoon"
        : "Good evening";
  const dateString = today.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const cashFlowData = (cashFlow ?? []).map((p) => ({
    date: new Date(Number(p.date) / 1_000_000).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    }),
    amount: Number(p.amount),
    balance: Number(p.balance),
  }));

  const monthlyPLData = (stats?.monthlyPL ?? []).map((m) => ({
    month: MONTH_NAMES[Number(m.month) - 1] ?? `M${m.month}`,
    income: Number(m.income),
    expenses: Number(m.expenses),
    profit: Number(m.profit),
  }));

  const recentVouchers = (vouchers ?? []).slice(0, 5);
  const unreadAlerts = (alerts ?? []).filter((a) => !a.isRead);

  const kpiCards: KpiCardProps[] = [
    {
      label: "Total Sales (MTD)",
      value: Number(stats?.totalSales ?? 0),
      trend: 8.2,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-blue-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
          />
        </svg>
      ),
      accentClass: "bg-blue-500/20",
      ocid: "dashboard.kpi.sales",
    },
    {
      label: "Total Purchases (MTD)",
      value: Number(stats?.totalPurchases ?? 0),
      trend: -2.1,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-orange-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
          />
        </svg>
      ),
      accentClass: "bg-orange-500/20",
      ocid: "dashboard.kpi.purchases",
    },
    {
      label: "Total Expenses",
      value: Number(stats?.totalExpenses ?? 0),
      trend: 3.5,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-red-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      accentClass: "bg-red-500/20",
      ocid: "dashboard.kpi.expenses",
    },
    {
      label: "GST Payable",
      value: Number(stats?.gstPayable ?? 0),
      trend: 1.2,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-yellow-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"
          />
        </svg>
      ),
      accentClass: "bg-yellow-500/20",
      ocid: "dashboard.kpi.gst_payable",
    },
    {
      label: "GST Receivable",
      value: Number(stats?.gstReceivable ?? 0),
      trend: 5.7,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-emerald-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      accentClass: "bg-emerald-500/20",
      ocid: "dashboard.kpi.gst_receivable",
    },
    {
      label: "Pending Payments",
      value: Number(stats?.pendingPayments ?? 0),
      trend: -4.3,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-purple-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      accentClass: "bg-purple-500/20",
      ocid: "dashboard.kpi.pending_payments",
    },
    {
      label: "Outstanding Invoices",
      value: Number(stats?.outstandingInvoices ?? 0),
      trend: -1.8,
      icon: (
        <svg
          aria-hidden="true"
          className="w-5 h-5 text-pink-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
      ),
      accentClass: "bg-pink-500/20",
      ocid: "dashboard.kpi.outstanding_invoices",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">
            {greeting}, Admin 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{dateString}</p>
        </div>
        <span className="self-start sm:self-auto text-xs text-muted-foreground px-3 py-1.5 glass rounded-lg">
          📅{" "}
          {today.toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
          })}{" "}
          MTD
        </span>
      </div>

      {/* Quick Actions */}
      <div
        data-ocid="dashboard.quick_actions"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.route}
            type="button"
            data-ocid={action.ocid}
            onClick={() => navigate({ to: action.route })}
            className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 rounded-xl border transition-smooth font-medium text-sm ${action.bg} ${action.text}`}
          >
            <span className="text-lg">{action.icon}</span>
            <span className="text-xs sm:text-sm">{action.label}</span>
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div
        data-ocid="dashboard.kpi_grid"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {kpiCards.map((card) => (
          <KpiCard key={card.ocid} {...card} isLoading={statsLoading} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cash Flow Chart */}
        <div
          data-ocid="dashboard.cashflow_chart"
          className="glass rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold font-display text-foreground">
                Cash Flow
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Last 30 days
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              30D
            </span>
          </div>
          {cashFlowLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : cashFlowData.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-muted-foreground">
              <span className="text-3xl mb-2">📈</span>
              <p className="text-sm">No cash flow data yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={192}>
              <AreaChart
                data={cashFlowData}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="cashFlowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<DarkTooltip />} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  name="Balance"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#cashFlowGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: "#3B82F6" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Monthly P&L Chart */}
        <div data-ocid="dashboard.pl_chart" className="glass rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold font-display text-foreground">
                Monthly P&L
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Last 12 months
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              12M
            </span>
          </div>
          {statsLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : monthlyPLData.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-muted-foreground">
              <span className="text-3xl mb-2">📊</span>
              <p className="text-sm">No P&L data yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={192}>
              <BarChart
                data={monthlyPLData}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<DarkTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#3B82F6"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#F87171"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={24}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="Profit"
                  stroke="#FCD34D"
                  strokeWidth={2}
                  dot={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Vouchers */}
        <div
          data-ocid="dashboard.recent_vouchers"
          className="glass rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold font-display text-foreground">
              Recent Vouchers
            </h3>
            <button
              type="button"
              data-ocid="dashboard.view_all_vouchers"
              onClick={() => navigate({ to: "/vouchers" })}
              className="text-xs text-primary hover:text-primary/80 transition-smooth font-medium"
            >
              View All →
            </button>
          </div>
          {vouchersLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : recentVouchers.length === 0 ? (
            <div
              data-ocid="dashboard.vouchers.empty_state"
              className="flex flex-col items-center justify-center py-8 text-muted-foreground"
            >
              <span className="text-3xl mb-2">📄</span>
              <p className="text-sm">No vouchers yet</p>
              <button
                type="button"
                data-ocid="dashboard.vouchers.create_first"
                onClick={() => navigate({ to: "/vouchers" })}
                className="mt-3 text-xs text-primary hover:underline"
              >
                Create your first voucher
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentVouchers.map((v, i) => (
                <div
                  key={v.id}
                  data-ocid={`dashboard.voucher.item.${i + 1}`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-smooth"
                >
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/20 text-primary/90 whitespace-nowrap">
                    {getVoucherTypeLabel(v.voucherType)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {v.partyName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {v.voucherNumber} · {formatDate(v.date)}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-foreground">
                      {formatCurrency(Number(v.amount))}
                    </p>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${getVoucherStatusColor(v.status)}`}
                    >
                      {v.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Alerts */}
        <div data-ocid="dashboard.ai_alerts" className="glass rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold font-display text-foreground">
                AI Alerts
              </h3>
              {unreadAlerts.length > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-semibold">
                  {unreadAlerts.length}
                </span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              Powered by AI ✨
            </span>
          </div>
          {alertsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : unreadAlerts.length === 0 ? (
            <div
              data-ocid="dashboard.alerts.empty_state"
              className="flex flex-col items-center justify-center py-8 text-muted-foreground"
            >
              <span className="text-3xl mb-2">✅</span>
              <p className="text-sm font-medium text-foreground">All clear!</p>
              <p className="text-xs mt-1">No active alerts from AI</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {unreadAlerts.slice(0, 8).map((alert, i) => {
                const colorClass = getAlertSeverityColor(alert.severity);
                const severityIcon =
                  alert.severity === "Critical"
                    ? "🔴"
                    : alert.severity === "Warning"
                      ? "🟡"
                      : "🔵";
                return (
                  <div
                    key={alert.id}
                    data-ocid={`dashboard.alert.item.${i + 1}`}
                    className={`flex items-start gap-3 p-3 rounded-lg border text-sm ${colorClass} transition-smooth`}
                  >
                    <span className="text-base mt-0.5 flex-shrink-0">
                      {severityIcon}
                    </span>
                    <p className="flex-1 min-w-0 leading-snug">
                      {alert.message}
                    </p>
                    <button
                      type="button"
                      data-ocid={`dashboard.alert.dismiss.${i + 1}`}
                      onClick={() => markAlertRead.mutate(alert.id)}
                      disabled={markAlertRead.isPending}
                      className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-smooth text-xs px-1.5 py-0.5 rounded hover:bg-white/10 disabled:opacity-50"
                      aria-label="Dismiss alert"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
