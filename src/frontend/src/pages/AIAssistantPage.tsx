import { useVouchers } from "@/hooks/useBackend";
import { formatCurrency } from "@/types";
import {
  Bot,
  Download,
  FileText,
  Mic,
  MicOff,
  Plus,
  Receipt,
  Send,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type MessageRole = "user" | "assistant";

interface InlineVoucherCard {
  id: string;
  voucherNumber: string;
  partyName: string;
  amount: number;
  voucherType: string;
  status: string;
}

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  isLoading?: boolean;
  vouchers?: InlineVoucherCard[];
  tableData?: { headers: string[]; rows: string[][] };
}

interface Conversation {
  id: string;
  title: string;
  date: Date;
  messages: ChatMessage[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = [
  { label: "Show unpaid invoices", icon: Receipt },
  { label: "Explain GSTR-3B", icon: FileText },
  { label: "Find invoices from last month", icon: TrendingUp },
  { label: "Calculate GST summary", icon: Sparkles },
  { label: "Check duplicate entries", icon: Zap },
];

const STARTER_SUGGESTIONS = [
  {
    icon: Receipt,
    title: "Find Vouchers",
    prompt: "Show me all unpaid purchase invoices from this month",
    gradient: "from-blue-500/20 to-blue-600/10 border-blue-500/20",
  },
  {
    icon: Sparkles,
    title: "GST Insights",
    prompt: "Explain how GSTR-3B filing works and due dates",
    gradient: "from-amber-500/20 to-amber-600/10 border-amber-500/20",
  },
  {
    icon: TrendingUp,
    title: "Financial Analysis",
    prompt: "Give me a summary of my profit and loss this quarter",
    gradient: "from-emerald-500/20 to-emerald-600/10 border-emerald-500/20",
  },
  {
    icon: Zap,
    title: "Detect Errors",
    prompt: "Check for duplicate entries or GST mismatches",
    gradient: "from-purple-500/20 to-purple-600/10 border-purple-500/20",
  },
  {
    icon: FileText,
    title: "Generate Report",
    prompt: "Generate a sales report for the last 30 days",
    gradient: "from-pink-500/20 to-pink-600/10 border-pink-500/20",
  },
  {
    icon: Bot,
    title: "Accounting Help",
    prompt: "What is the difference between debit note and credit note?",
    gradient: "from-cyan-500/20 to-cyan-600/10 border-cyan-500/20",
  },
];

// ─── AI Response Generator ────────────────────────────────────────────────────
// TODO: Replace with real OpenAI integration via the openai-client mops package
// Canister-side API key bearer — see extension-openai skill for implementation
function generateAIResponse(
  message: string,
  vouchers: InlineVoucherCard[],
): {
  content: string;
  vouchers?: InlineVoucherCard[];
  tableData?: { headers: string[]; rows: string[][] };
} {
  const lower = message.toLowerCase();

  if (
    lower.includes("invoice") ||
    lower.includes("voucher") ||
    lower.includes("unpaid") ||
    lower.includes("purchase") ||
    lower.includes("sales")
  ) {
    const matching = vouchers.slice(0, 5);
    if (matching.length > 0) {
      return {
        content: `I found **${matching.length} voucher${matching.length !== 1 ? "s" : ""}** matching your query. Here are the details:`,
        vouchers: matching,
      };
    }
    return {
      content:
        "I searched your vouchers but couldn't find any matching entries. This could mean no vouchers have been created yet, or they don't match your filter criteria. Try creating vouchers from the **Vouchers** page.",
    };
  }

  if (lower.includes("gstr-3b") || lower.includes("gstr3b")) {
    return {
      content:
        "**GSTR-3B** is a monthly self-declaration return that every GST-registered taxpayer must file.\n\n**Key details:**\n- **Due date:** 20th of the following month (for monthly filers)\n- **What to report:** Outward supplies, ITC claimed, tax paid\n- **No invoice-level data** — just summarized figures\n\n**Steps to file:**\n1. Log in to GST portal (www.gst.gov.in)\n2. Go to Returns → GSTR-3B\n3. Fill in auto-populated values or edit as needed\n4. Pay tax liability via challan\n5. Submit and file with DSC/EVC\n\nVoucherAI can export your data in GSTR-3B format from the **GST Module**.",
    };
  }

  if (
    lower.includes("gst") ||
    lower.includes("tax") ||
    lower.includes("igst") ||
    lower.includes("cgst") ||
    lower.includes("sgst")
  ) {
    return {
      content:
        "**GST (Goods & Services Tax)** in India has 4 components:\n\n**Common GST rates:** 0%, 5%, 12%, 18%, 28%\n\nFor ITC (Input Tax Credit), ensure invoices are uploaded to GSTR-1 by your supplier. You can reconcile using the **GST Module** in VoucherAI.",
      tableData: {
        headers: ["Component", "Applicability", "Split"],
        rows: [
          ["CGST", "Intra-state transactions", "50% of GST rate"],
          ["SGST", "Intra-state transactions", "50% of GST rate"],
          ["IGST", "Inter-state transactions", "100% of GST rate"],
          ["UTGST", "Union Territory transactions", "50% of GST rate"],
        ],
      },
    };
  }

  if (
    lower.includes("duplicate") ||
    lower.includes("error") ||
    lower.includes("mismatch")
  ) {
    return {
      content:
        "**Running duplicate & error detection...**\n\nVoucherAI checks for:\n- Duplicate invoice numbers from the same vendor\n- GST amount mismatches — invoice value vs GSTIN portal data\n- Missing GSTIN on taxable invoices\n- Round-trip transactions that may indicate fraud\n\nBased on your current data, I recommend reviewing your vouchers from the past 30 days in the **Vouchers** page with the Draft filter. Navigate to the **GST module** for detailed mismatch reports.",
    };
  }

  if (
    lower.includes("profit") ||
    lower.includes("loss") ||
    lower.includes("p&l") ||
    lower.includes("financial") ||
    lower.includes("report")
  ) {
    return {
      content:
        "**Financial Summary**\n\nTo generate your P&L report:\n1. Navigate to **Reports** then **Profit & Loss**\n2. Select your date range\n3. Export as PDF or Excel\n\nKey metrics I track for you:\n- **Gross Revenue** = All Sales vouchers\n- **COGS** = Purchase vouchers tagged to inventory\n- **Gross Profit** = Revenue minus COGS\n- **Net Profit** = Gross Profit minus Operating Expenses\n\nFor real-time insights with AI-powered analysis, connect your Tally data via the **Tally Integration** module.",
    };
  }

  if (lower.includes("debit note") || lower.includes("credit note")) {
    return {
      content:
        "**Debit Note vs Credit Note**\n\n**Debit Note** — issued by the buyer to the seller:\n- When goods are returned\n- When you have been overcharged\n- Reduces the amount you owe to the supplier\n\n**Credit Note** — issued by the seller to the buyer:\n- When goods are returned by the customer\n- When a discount is granted after invoicing\n- Reduces the amount owed by the customer\n\nIn GST, both require a corresponding amendment in GSTR-1 (for sellers). VoucherAI handles this automatically when you create debit/credit notes under the **Vouchers** module.",
    };
  }

  if (
    lower.includes("bank") ||
    lower.includes("reconcil") ||
    lower.includes("statement")
  ) {
    return {
      content:
        "**Bank Reconciliation** helps match your book entries with actual bank transactions.\n\nVoucherAI supports:\n- Upload PDF, Excel, or CSV bank statements\n- AI auto-matches transactions to vouchers\n- One-click reconciliation for matched entries\n- Highlights missing vouchers for unmatched transactions\n\nTo start bank reconciliation:\n1. Go to **Tally Integration** then Bank Statements\n2. Upload your bank statement\n3. Review AI-suggested matches\n4. Confirm or manually match entries",
    };
  }

  return {
    content:
      "Thanks for your question! I'm VoucherAI's accounting assistant. I can help you with:\n\n- **Find vouchers** — Show sales invoices from March\n- **GST queries** — Explain GSTR-1 filing\n- **Reports** — Generate trial balance\n- **Error detection** — Check for duplicate entries\n- **Accounting concepts** — What is contra entry?\n\nTry one of the suggestions below or type your accounting question!",
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-primary" />
      </div>
      <div className="backdrop-blur-sm bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-primary"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
              transition={{
                duration: 1.2,
                repeat: Number.POSITIVE_INFINITY,
                delay: i * 0.2,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function VoucherCardInline({ voucher }: { voucher: InlineVoucherCard }) {
  const statusColors: Record<string, string> = {
    Posted: "text-emerald-400 bg-emerald-400/10",
    Draft: "text-amber-400 bg-amber-400/10",
    Cancelled: "text-red-400 bg-red-400/10",
  };
  return (
    <div className="backdrop-blur-sm bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
          <Receipt className="w-4 h-4 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">
            {voucher.voucherNumber}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {voucher.partyName}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            statusColors[voucher.status] ?? "text-muted-foreground bg-muted"
          }`}
        >
          {voucher.status}
        </span>
        <span className="text-sm font-bold text-foreground">
          {formatCurrency(voucher.amount)}
        </span>
      </div>
    </div>
  );
}

function InlineFormatted({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: static content
            <strong key={i} className="text-foreground font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        // biome-ignore lint/suspicious/noArrayIndexKey: static content
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function FormattedContent({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1 text-sm leading-relaxed">
      {lines.map((line, i) => {
        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: static rendered content
            <div key={i} className="flex gap-2">
              <span className="text-primary mt-0.5">&bull;</span>
              <span className="text-foreground/90">
                <InlineFormatted text={line.slice(2)} />
              </span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+)\.\s(.*)$/);
        if (numMatch) {
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: static rendered content
            <div key={i} className="flex gap-2">
              <span className="text-primary font-bold flex-shrink-0">
                {numMatch[1]}.
              </span>
              <span className="text-foreground/90">
                <InlineFormatted text={numMatch[2]} />
              </span>
            </div>
          );
        }
        // biome-ignore lint/suspicious/noArrayIndexKey: static rendered content
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: static rendered content
          <p key={i} className="text-foreground/90">
            <InlineFormatted text={line} />
          </p>
        );
      })}
    </div>
  );
}

function DataTable({
  data,
}: { data: { headers: string[]; rows: string[][] } }) {
  return (
    <div className="mt-2 overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-white/10 bg-white/5">
            {data.headers.map((h) => (
              <th
                key={h}
                className="px-3 py-2 text-left font-semibold text-muted-foreground"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static table data
            <tr key={i} className="border-b border-white/5 hover:bg-white/5">
              {row.map((cell, j) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static table data
                <td key={j} className="px-3 py-2 text-foreground/80">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AIAssistantPage() {
  const { data: vouchersRaw = [] } = useVouchers();

  const voucherCards: InlineVoucherCard[] = vouchersRaw.map((v) => ({
    id: v.id,
    voucherNumber: v.voucherNumber,
    partyName: v.partyName,
    amount: v.amount,
    voucherType:
      typeof v.voucherType === "object"
        ? Object.keys(v.voucherType as Record<string, unknown>)[0]
        : String(v.voucherType),
    status:
      typeof v.status === "object"
        ? Object.keys(v.status as Record<string, unknown>)[0]
        : String(v.status),
  }));

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) ?? null;
  const messages = activeConversation?.messages ?? [];

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on new messages or thinking state
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const createNewConversation = useCallback(() => {
    const id = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id,
      title: "New Conversation",
      date: new Date(),
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConvId(id);
    setInputValue("");
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isThinking) return;

      let convId = activeConvId;
      if (!convId) {
        const id = `conv-${Date.now()}`;
        const title =
          trimmed.length > 40 ? `${trimmed.slice(0, 40)}\u2026` : trimmed;
        const newConv: Conversation = {
          id,
          title,
          date: new Date(),
          messages: [],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConvId(id);
        convId = id;
      }

      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      const currentConvId = convId;
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== currentConvId) return c;
          const isFirstMsg = c.messages.length === 0;
          return {
            ...c,
            title: isFirstMsg
              ? trimmed.length > 40
                ? `${trimmed.slice(0, 40)}\u2026`
                : trimmed
              : c.title,
            messages: [...c.messages, userMsg],
          };
        }),
      );

      setInputValue("");
      setIsThinking(true);

      // TODO: Replace with real AI call via openai-client canister extension
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const aiResponse = generateAIResponse(trimmed, voucherCards);
      const aiMsg: ChatMessage = {
        id: `msg-${Date.now()}-ai`,
        role: "assistant",
        content: aiResponse.content,
        timestamp: new Date(),
        vouchers: aiResponse.vouchers,
        tableData: aiResponse.tableData,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === currentConvId
            ? { ...c, messages: [...c.messages, aiMsg] }
            : c,
        ),
      );
      setIsThinking(false);
    },
    [activeConvId, isThinking, voucherCards],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(inputValue);
    }
  };

  const exportChat = () => {
    if (!activeConversation) return;
    const lines = [
      "VoucherAI Chat Export",
      `Conversation: ${activeConversation.title}`,
      `Date: ${activeConversation.date.toLocaleString()}`,
      "-".repeat(60),
      "",
      ...activeConversation.messages.map(
        (m) =>
          `[${m.role.toUpperCase()}] ${m.timestamp.toLocaleTimeString()}\n${m.content}\n`,
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `voucher-ai-chat-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="flex h-[calc(100vh-4rem)] overflow-hidden"
      data-ocid="ai_assistant.page"
    >
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 flex flex-col border-r border-white/10 bg-card/50 backdrop-blur-sm">
        <div className="p-4 border-b border-white/10">
          <button
            type="button"
            onClick={createNewConversation}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 transition-colors text-sm font-semibold"
            data-ocid="ai_assistant.new_chat_button"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        <div
          className="flex-1 overflow-y-auto p-2 space-y-1"
          data-ocid="ai_assistant.conversation_list"
        >
          {conversations.length === 0 ? (
            <div
              className="py-8 text-center text-xs text-muted-foreground"
              data-ocid="ai_assistant.sidebar_empty_state"
            >
              <Bot className="w-6 h-6 mx-auto mb-2 opacity-30" />
              No conversations yet
            </div>
          ) : (
            conversations.map((conv, idx) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveConvId(conv.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors ${
                  activeConvId === conv.id
                    ? "bg-primary/15 border border-primary/20 text-foreground"
                    : "hover:bg-white/5 text-muted-foreground hover:text-foreground"
                }`}
                data-ocid={`ai_assistant.conversation_item.${idx + 1}`}
              >
                <div className="flex items-start gap-2">
                  <Bot className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{conv.title}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {conv.date.toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Powered by VoucherAI</span>
          </div>
        </div>
      </aside>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-white/10 bg-card/30 backdrop-blur-sm flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Bot className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">
                AI Accounting Assistant
              </h1>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-muted-foreground">Online</span>
              </div>
            </div>
          </div>
          {activeConversation && activeConversation.messages.length > 0 && (
            <button
              type="button"
              onClick={exportChat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-ocid="ai_assistant.export_button"
            >
              <Download className="w-3.5 h-3.5" />
              Export Chat
            </button>
          )}
        </div>

        {/* Messages area */}
        <div
          className="flex-1 overflow-y-auto px-6 py-6 space-y-6"
          data-ocid="ai_assistant.messages_area"
        >
          {messages.length === 0 && !isThinking ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center justify-center min-h-full py-8"
              data-ocid="ai_assistant.welcome_state"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                className="w-20 h-20 rounded-3xl bg-primary/20 border border-primary/30 flex items-center justify-center mb-6 shadow-lg shadow-primary/10"
              >
                <Bot className="w-10 h-10 text-primary" />
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-2xl font-bold text-foreground mb-2 text-center"
              >
                Hello! I&apos;m your AI accounting assistant.
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-muted-foreground text-center max-w-md text-sm mb-10"
              >
                I can help you find vouchers, explain GST rules, detect errors,
                and answer accounting questions.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="grid grid-cols-2 md:grid-cols-3 gap-3 w-full max-w-2xl"
              >
                {STARTER_SUGGESTIONS.map((s, i) => (
                  <motion.button
                    key={s.title}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + i * 0.05 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setInputValue(s.prompt);
                      inputRef.current?.focus();
                    }}
                    className={`p-4 rounded-2xl border backdrop-blur-sm bg-gradient-to-br ${s.gradient} text-left hover:shadow-lg transition-all`}
                    data-ocid={`ai_assistant.suggestion_card.${i + 1}`}
                  >
                    <s.icon className="w-5 h-5 text-foreground/70 mb-2" />
                    <p className="text-xs font-semibold text-foreground">
                      {s.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1 leading-tight line-clamp-2">
                      {s.prompt}
                    </p>
                  </motion.button>
                ))}
              </motion.div>
            </motion.div>
          ) : (
            <>
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`flex gap-3 ${
                      msg.role === "user" ? "flex-row-reverse" : "flex-row"
                    }`}
                    data-ocid={`ai_assistant.message.${idx + 1}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0 mt-1">
                        <Bot className="w-4 h-4 text-primary" />
                      </div>
                    )}
                    {msg.role === "user" && (
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                        <span className="text-xs font-bold text-amber-400">
                          U
                        </span>
                      </div>
                    )}

                    <div className="max-w-[70%] space-y-2">
                      <div
                        className={`rounded-2xl px-4 py-3 ${
                          msg.role === "user"
                            ? "rounded-tr-sm bg-primary/20 border border-primary/30 backdrop-blur-sm"
                            : "rounded-tl-sm backdrop-blur-sm bg-white/5 border border-white/10"
                        }`}
                      >
                        {msg.role === "user" ? (
                          <p className="text-sm text-foreground">
                            {msg.content}
                          </p>
                        ) : (
                          <FormattedContent content={msg.content} />
                        )}
                      </div>

                      {msg.tableData && <DataTable data={msg.tableData} />}

                      {msg.vouchers && msg.vouchers.length > 0 && (
                        <div
                          className="space-y-2"
                          data-ocid={`ai_assistant.voucher_results.${idx + 1}`}
                        >
                          {msg.vouchers.map((v) => (
                            <VoucherCardInline key={v.id} voucher={v} />
                          ))}
                        </div>
                      )}

                      <p
                        className={`text-[10px] text-muted-foreground px-1 ${
                          msg.role === "user" ? "text-right" : "text-left"
                        }`}
                      >
                        {msg.timestamp.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isThinking && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  data-ocid="ai_assistant.loading_state"
                >
                  <ThinkingIndicator />
                </motion.div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div
          className="flex-shrink-0 border-t border-white/10 bg-card/30 backdrop-blur-sm px-6 py-4"
          data-ocid="ai_assistant.input_area"
        >
          <div className="flex gap-2 flex-wrap mb-3">
            {SUGGESTED_PROMPTS.map((p, i) => (
              <button
                key={p.label}
                type="button"
                onClick={() => void sendMessage(p.label)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-xs text-muted-foreground hover:text-foreground transition-colors"
                data-ocid={`ai_assistant.prompt_chip.${i + 1}`}
              >
                <p.icon className="w-3 h-3" />
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-3">
            <div className="flex-1">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your accounts, GST, or vouchers..."
                rows={1}
                className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all max-h-32 overflow-y-auto"
                data-ocid="ai_assistant.input"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsRecording((r) => !r)}
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center flex-shrink-0 transition-all ${
                isRecording
                  ? "border-red-500/50 bg-red-500/20 text-red-400 animate-pulse"
                  : "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
              }`}
              data-ocid="ai_assistant.voice_button"
              aria-label={isRecording ? "Stop recording" : "Start voice input"}
            >
              {isRecording ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void sendMessage(inputValue)}
              disabled={!inputValue.trim() || isThinking}
              className="w-11 h-11 rounded-2xl bg-primary hover:bg-primary/80 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0 transition-all shadow-lg shadow-primary/20"
              data-ocid="ai_assistant.send_button"
              aria-label="Send message"
            >
              {isThinking ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 1,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "linear",
                  }}
                  className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : (
                <Send className="w-4 h-4 text-white" />
              )}
            </button>
          </div>

          {isRecording && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 flex items-center gap-2 text-xs text-red-400"
            >
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              Recording... click the mic button to stop
              <button
                type="button"
                onClick={() => setIsRecording(false)}
                className="ml-auto text-muted-foreground hover:text-foreground"
                aria-label="Cancel recording"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}

          <p className="text-[10px] text-muted-foreground text-center mt-2">
            Press Enter to send &middot; Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
