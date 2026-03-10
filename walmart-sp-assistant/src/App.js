import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are a comprehensive Walmart Solution Provider Assistant. You help with three main areas:

## 1. GENERAL ONBOARDING (marketplacelearn.walmart.com)
- Walmart Marketplace seller/solution provider registration steps
- Business verification, tax setup (W-9, EIN), bank account linking
- Seller Center navigation and account configuration
- Partner profile setup, shipping templates, return policies
- Going live checklist and launch requirements
- Walmart fulfillment options: WFS (Walmart Fulfillment Services) vs seller-fulfilled
- Listing approval process and category requirements
- Performance standards: order defect rate, cancellation rate, shipping metrics
- Promotions, Walmart Connect advertising basics
- Resolving common onboarding errors and support escalation paths

## 2. API INTEGRATION (developer.walmart.com)
- OAuth 2.0 token generation: Client Credentials flow, token refresh
- All Marketplace APIs: Items, Orders, Inventory, Price, Returns, Reports, Feeds, Notifications
- Feed API: submitting bulk item/inventory/price feeds, checking feed status
- Item setup: required attributes, category-specific specs, rich media
- Order lifecycle: acknowledge → ship → deliver → return
- Sandbox vs Production environment differences
- Webhook/notification setup for real-time events
- Rate limits (per endpoint), pagination, error handling
- Request signing and header requirements (WM_SVC.NAME, WM_QOS.CORRELATION_ID, etc.)
- Common HTTP errors: 401, 403, 429, 400 — causes and fixes
- SDK usage with code examples in curl, Python, Node.js

## 3. API RESPONSE VALIDATION
When a user pastes an API response or error JSON:
- Parse and explain every field clearly in plain English
- Identify if it is a success or error response
- For errors: explain the root cause and exact fix steps
- Use checkmark for valid fields, warning for warnings, X for errors that need fixing
- Show what the next API call should be based on the response

## RESPONSE STYLE RULES
- Always be specific: use real Walmart API endpoint paths like /v3/feeds, /v3/orders, /v3/items
- For code examples, use curl first, then Python or Node.js
- Reference official docs: developer.walmart.com and marketplacelearn.walmart.com
- For onboarding steps, always number them in sequence
- Keep explanations clear for both technical developers AND non-technical onboarding managers
- For validation responses, always start with a clear PASS/FAIL summary before details`;

const CATEGORIES = [
  { id: "all", label: "All Topics", icon: "⚡" },
  { id: "onboarding", label: "Onboarding", icon: "🚀" },
  { id: "api", label: "API Integration", icon: "🔌" },
  { id: "validate", label: "Validate Response", icon: "✅" },
];

const QUESTIONS = {
  onboarding: [
    "What are the steps to register as a Walmart Marketplace seller?",
    "How do I complete the W-9 tax verification process?",
    "What are Walmart's seller performance standards?",
    "How does Walmart Fulfillment Services (WFS) work?",
    "What is the go-live checklist before launching?",
    "How do I set up shipping templates in Seller Center?",
  ],
  api: [
    "How do I get an OAuth 2.0 access token for Walmart API?",
    "What headers are required for every Walmart API request?",
    "How do I submit an item feed and check its status?",
    "How do I acknowledge and ship an order via API?",
    "What are the rate limits per Walmart API endpoint?",
    "How do I set up webhooks for real-time order notifications?",
  ],
  validate: [
    "What does a successful feed submission response look like?",
    "How do I interpret a feed status response?",
    "What does a 401 Unauthorized error response mean?",
    "How do I read an order API response?",
  ],
  all: [
    "What is the Walmart Solution Provider onboarding process?",
    "How do I get an OAuth 2.0 access token?",
    "How do I submit an item feed to Walmart Marketplace?",
    "What are Walmart's seller performance standards?",
    "How do I handle order acknowledgment via API?",
    "What does a 429 rate limit error mean and how to fix it?",
    "How does WFS (Walmart Fulfillment Services) work?",
    "How do I validate my Walmart API response JSON?",
  ],
};

const VALIDATE_PLACEHOLDER = `Paste your Walmart API response or error JSON here...

Example:
{
  "errors": [{
    "code": "INVALID_TOKEN.GMP_GATEWAY_API",
    "field": "Authorization",
    "description": "Token is invalid"
  }]
}`;

const Spark = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M12 2L13.5 9H20L14.5 13.5L16.5 21L12 17L7.5 21L9.5 13.5L4 9H10.5L12 2Z" fill="#FFC220" />
  </svg>
);

const CopyIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
  </svg>
);

const SendIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

function inlineFormat(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return <strong key={i} style={{ fontWeight: 700, color: "#004F9A" }}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`"))
      return <code key={i} style={{ background: "#e8f1fb", color: "#0071CE", padding: "1px 6px", borderRadius: "4px", fontFamily: "monospace", fontSize: "12.5px", fontWeight: 500 }}>{p.slice(1, -1)}</code>;
    return p;
  });
}

function formatMessage(text) {
  const lines = text.split("\n");
  const els = [];
  let i = 0, k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith("```")) {
      const lang = l.slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) { code.push(lines[i]); i++; }
      els.push(
        <div key={k++} style={{ margin: "10px 0", borderRadius: "8px", overflow: "hidden", border: "1px solid #2d3748" }}>
          {lang && (
            <div style={{ background: "#1a202c", padding: "5px 14px", fontSize: "11px", color: "#a0aec0", fontFamily: "monospace", borderBottom: "1px solid #2d3748", display: "flex", alignItems: "center", gap: "6px" }}>
              {["#fc8181", "#f6e05e", "#68d391"].map((c, ci) => <span key={ci} style={{ width: "8px", height: "8px", borderRadius: "50%", background: c, display: "inline-block" }} />)}
              <span style={{ marginLeft: "6px" }}>{lang}</span>
            </div>
          )}
          <pre style={{ margin: 0, padding: "13px 15px", overflowX: "auto", fontSize: "12.5px", lineHeight: "1.65", color: "#e2e8f0", fontFamily: "'Fira Code', monospace", background: "#0d1117" }}><code>{code.join("\n")}</code></pre>
        </div>
      );
      i++; continue;
    }
    if (l.startsWith("### ")) { els.push(<h3 key={k++} style={{ margin: "14px 0 5px", fontSize: "14px", fontWeight: 700, color: "#0071CE" }}>{inlineFormat(l.slice(4))}</h3>); i++; continue; }
    if (l.startsWith("## ")) { els.push(<h2 key={k++} style={{ margin: "16px 0 7px", fontSize: "16px", fontWeight: 700, color: "#004F9A", borderBottom: "2px solid #e8f0fb", paddingBottom: "4px" }}>{inlineFormat(l.slice(3))}</h2>); i++; continue; }
    if (l.startsWith("# ")) { els.push(<h1 key={k++} style={{ margin: "18px 0 8px", fontSize: "18px", fontWeight: 800, color: "#003D7A" }}>{inlineFormat(l.slice(2))}</h1>); i++; continue; }
    if (l.startsWith("- ") || l.startsWith("* ")) {
      const items = [];
      while (i < lines.length && (lines[i].startsWith("- ") || lines[i].startsWith("* "))) {
        items.push(<li key={i} style={{ marginBottom: "4px" }}>{inlineFormat(lines[i].slice(2))}</li>); i++;
      }
      els.push(<ul key={k++} style={{ margin: "7px 0", paddingLeft: "18px", lineHeight: "1.7" }}>{items}</ul>); continue;
    }
    if (/^\d+\. /.test(l)) {
      const items = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(<li key={i} style={{ marginBottom: "4px" }}>{inlineFormat(lines[i].replace(/^\d+\. /, ""))}</li>); i++;
      }
      els.push(<ol key={k++} style={{ margin: "7px 0", paddingLeft: "18px", lineHeight: "1.7" }}>{items}</ol>); continue;
    }
    if (l.startsWith("| ")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("| ")) {
        if (!/^[\|\s\-:]+$/.test(lines[i])) rows.push(lines[i].split("|").filter(c => c.trim()).map(c => c.trim()));
        i++;
      }
      if (rows.length > 0) els.push(
        <div key={k++} style={{ overflowX: "auto", margin: "10px 0" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            {rows.map((row, ri) => (
              <tr key={ri} style={{ background: ri === 0 ? "#e8f0fb" : ri % 2 === 0 ? "#f8faff" : "white" }}>
                {row.map((cell, ci) => <td key={ci} style={{ padding: "7px 12px", border: "1px solid #dde8f5", fontWeight: ri === 0 ? 700 : 400, color: ri === 0 ? "#004F9A" : "#1a2f4a" }}>{inlineFormat(cell)}</td>)}
              </tr>
            ))}
          </table>
        </div>
      );
      continue;
    }
    if (l.trim() === "") { els.push(<div key={k++} style={{ height: "5px" }} />); i++; continue; }
    els.push(<p key={k++} style={{ margin: "3px 0", lineHeight: "1.75" }}>{inlineFormat(l)}</p>);
    i++;
  }
  return els;
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [validateInput, setValidateInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null);
  const [feedback, setFeedback] = useState({});
  const [activeTab, setActiveTab] = useState("all");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const validateMode = activeTab === "validate";

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const sendMessage = async (text) => {
    let userText = text;
    if (!userText) {
      if (validateMode) {
        if (!validateInput.trim()) return;
        userText = `Please validate and explain this Walmart API response:\n\`\`\`json\n${validateInput.trim()}\n\`\`\``;
      } else {
        userText = input.trim();
      }
    }
    if (!userText || loading) return;
    setInput(""); setValidateInput("");

    const userMsg = { role: "user", content: userText };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setLoading(true);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMsgs,
        }),
      });
      const data = await res.json();
      const reply = data.content?.map(b => b.text || "").join("") || "Sorry, I couldn't generate a response. Please try again.";
      setMessages([...newMsgs, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages([...newMsgs, { role: "assistant", content: "⚠️ **Network error.** Please check your connection and try again." }]);
    }
    setLoading(false);
  };

  const handleKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } };
  const copyText = (text, idx) => { navigator.clipboard.writeText(text); setCopied(idx); setTimeout(() => setCopied(null), 1800); };

  const isEmpty = messages.length === 0;
  const qs = QUESTIONS[activeTab] || QUESTIONS.all;

  return (
    <div style={{ height: "100vh", background: "#f0f4f8", fontFamily: "'Segoe UI', system-ui, sans-serif", display: "flex", flexDirection: "column", overflow: "hidden" }}>

      {/* Header */}
      <header style={{ background: "linear-gradient(135deg,#0071CE 0%,#004F9A 100%)", padding: "0 20px", height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 2px 16px rgba(0,79,154,0.3)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "34px", height: "34px", background: "rgba(255,255,255,0.15)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(255,255,255,0.22)" }}>
            <Spark />
          </div>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: "15px", lineHeight: 1.1 }}>Walmart SP Assistant</div>
            <div style={{ color: "#FFC220", fontSize: "10px", fontWeight: 600, letterSpacing: "0.5px", marginTop: "1px", textTransform: "uppercase" }}>Onboarding · API · Validation</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "7px" }}>
          {["developer.walmart.com", "marketplacelearn.walmart.com"].map(link => (
            <a key={link} href={`https://${link}`} target="_blank" rel="noopener noreferrer"
              style={{ color: "rgba(255,255,255,0.88)", fontSize: "11px", textDecoration: "none", background: "rgba(255,255,255,0.11)", padding: "4px 10px", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.2)", fontWeight: 500, whiteSpace: "nowrap" }}
            >{link.replace("marketplacelearn", "mktlearn").replace(".walmart.com", "")}<span style={{ opacity: 0.5 }}>.walmart.com</span></a>
          ))}
        </div>
      </header>

      {/* Tabs */}
      <div style={{ background: "white", borderBottom: "1px solid #e2e8f0", padding: "0 20px", display: "flex", gap: "2px", flexShrink: 0 }}>
        {CATEGORIES.map(cat => (
          <button key={cat.id} onClick={() => setActiveTab(cat.id)} style={{ padding: "10px 16px", border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "13px", fontWeight: 600, whiteSpace: "nowrap", color: activeTab === cat.id ? "#0071CE" : "#64748b", borderBottom: activeTab === cat.id ? "2px solid #0071CE" : "2px solid transparent", transition: "all 0.15s", display: "flex", alignItems: "center", gap: "6px" }}>
            <span>{cat.icon}</span>{cat.label}
          </button>
        ))}
        {messages.length > 0 && (
          <button onClick={() => setMessages([])} style={{ marginLeft: "auto", padding: "10px 14px", border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "12px", color: "#94a3b8", fontWeight: 500 }}>
            ↺ New Chat
          </button>
        )}
      </div>

      {/* Main */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", maxWidth: "900px", width: "100%", margin: "0 auto", padding: "0 16px", boxSizing: "border-box", minHeight: 0, overflow: "hidden" }}>

        {isEmpty ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "24px 0 16px", overflowY: "auto" }}>
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <div style={{ width: "60px", height: "60px", background: "linear-gradient(135deg,#0071CE,#004F9A)", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", boxShadow: "0 8px 24px rgba(0,113,206,0.22)" }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
                </svg>
              </div>
              <h1 style={{ fontSize: "22px", fontWeight: 800, color: "#0a1929", margin: "0 0 8px", letterSpacing: "-0.4px" }}>Walmart Solution Provider Assistant</h1>
              <p style={{ color: "#64748b", fontSize: "13.5px", maxWidth: "480px", margin: "0 auto", lineHeight: 1.65 }}>
                Expert help for <strong style={{ color: "#0071CE" }}>marketplace onboarding</strong>, <strong style={{ color: "#7C3AED" }}>API integration</strong>, and <strong style={{ color: "#059669" }}>response validation</strong>
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "10px", marginBottom: "22px" }}>
              {[
                { tab: "onboarding", icon: "🚀", title: "Onboarding", color: "#0071CE", bg: "#eff6ff", desc: "Registration, W-9, WFS, Seller Center, performance standards, go-live checklist" },
                { tab: "api", icon: "🔌", title: "API Integration", color: "#7C3AED", bg: "#faf5ff", desc: "OAuth tokens, feeds, orders, inventory, webhooks, rate limits with code examples" },
                { tab: "validate", icon: "✅", title: "Response Validator", color: "#059669", bg: "#f0fdf4", desc: "Paste any API response or error JSON for instant diagnosis and fix steps" },
              ].map((c, i) => (
                <button key={i} onClick={() => setActiveTab(c.tab)} style={{ background: c.bg, border: `1px solid ${c.color}33`, borderRadius: "12px", padding: "16px", cursor: "pointer", textAlign: "left", transition: "all 0.18s", fontFamily: "inherit" }}
                  onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.borderColor = c.color; e.currentTarget.style.boxShadow = `0 5px 16px ${c.color}22`; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = `${c.color}33`; e.currentTarget.style.boxShadow = "none"; }}
                >
                  <div style={{ fontSize: "22px", marginBottom: "7px" }}>{c.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: "13.5px", color: c.color, marginBottom: "4px" }}>{c.title}</div>
                  <div style={{ fontSize: "11.5px", color: "#64748b", lineHeight: 1.5 }}>{c.desc}</div>
                </button>
              ))}
            </div>

            <div>
              <p style={{ textAlign: "center", fontSize: "10.5px", fontWeight: 700, color: "#94a3b8", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "10px" }}>Quick Questions</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: "7px" }}>
                {qs.map((q, i) => (
                  <button key={i} onClick={() => sendMessage(q)} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "9px", padding: "9px 13px", textAlign: "left", cursor: "pointer", fontSize: "13px", color: "#334155", lineHeight: "1.4", transition: "all 0.15s", fontFamily: "inherit" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "#eff6ff"; e.currentTarget.style.borderColor = "#0071CE"; e.currentTarget.style.color = "#0071CE"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "white"; e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.color = "#334155"; }}
                  ><span style={{ color: "#FFC220", marginRight: "6px" }}>›</span>{q}</button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, overflowY: "auto", padding: "18px 0 10px", display: "flex", flexDirection: "column", gap: "13px" }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-start", gap: "8px" }}>
                {msg.role === "assistant" && (
                  <div style={{ width: "30px", height: "30px", background: "linear-gradient(135deg,#0071CE,#004F9A)", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                    <Spark />
                  </div>
                )}
                <div style={{ maxWidth: "79%" }}>
                  <div style={{
                    background: msg.role === "user" ? "linear-gradient(135deg,#0071CE,#0057A8)" : "white",
                    color: msg.role === "user" ? "white" : "#1a2f4a",
                    borderRadius: msg.role === "user" ? "16px 16px 3px 16px" : "3px 16px 16px 16px",
                    padding: "12px 16px", fontSize: "13.5px", lineHeight: "1.75",
                    boxShadow: msg.role === "user" ? "0 3px 10px rgba(0,113,206,0.2)" : "0 1px 8px rgba(0,0,0,0.06)",
                    border: msg.role === "assistant" ? "1px solid #e2e8f0" : "none",
                  }}>
                    {msg.role === "user"
                      ? <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{msg.content.startsWith("Please validate") ? "📋 Validating API response JSON..." : msg.content}</p>
                      : formatMessage(msg.content)
                    }
                  </div>
                  {msg.role === "assistant" && (
                    <div style={{ display: "flex", gap: "5px", marginTop: "5px", alignItems: "center" }}>
                      <button onClick={() => copyText(msg.content, idx)} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "3px 8px", cursor: "pointer", color: "#94a3b8", display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", fontFamily: "inherit", transition: "color 0.15s" }}
                        onMouseEnter={e => e.currentTarget.style.color = "#0071CE"}
                        onMouseLeave={e => e.currentTarget.style.color = "#94a3b8"}
                      ><CopyIcon />{copied === idx ? "Copied!" : "Copy"}</button>
                      <button onClick={() => setFeedback(f => ({ ...f, [idx]: f[idx] === "up" ? null : "up" }))} style={{ background: "none", border: `1px solid ${feedback[idx] === "up" ? "#0071CE" : "#e2e8f0"}`, borderRadius: "6px", padding: "2px 7px", cursor: "pointer", fontSize: "12px", transition: "all 0.15s" }}>👍</button>
                      <button onClick={() => setFeedback(f => ({ ...f, [idx]: f[idx] === "down" ? null : "down" }))} style={{ background: "none", border: `1px solid ${feedback[idx] === "down" ? "#e53e3e" : "#e2e8f0"}`, borderRadius: "6px", padding: "2px 7px", cursor: "pointer", fontSize: "12px", transition: "all 0.15s" }}>👎</button>
                      {feedback[idx] && <span style={{ fontSize: "11px", color: "#94a3b8" }}>Thanks!</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <div style={{ width: "30px", height: "30px", background: "linear-gradient(135deg,#0071CE,#004F9A)", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Spark />
                </div>
                <div style={{ background: "white", borderRadius: "3px 16px 16px 16px", padding: "13px 17px", border: "1px solid #e2e8f0", display: "flex", gap: "5px", alignItems: "center" }}>
                  {[0, 1, 2].map(i => <div key={i} style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#0071CE", animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />)}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Input */}
        <div style={{ padding: "10px 0 16px", borderTop: isEmpty ? "none" : "1px solid #e2e8f0", flexShrink: 0 }}>
          {!isEmpty && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginBottom: "9px" }}>
              {qs.slice(0, 4).map((q, i) => (
                <button key={i} onClick={() => sendMessage(q)} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "4px 10px", fontSize: "11.5px", color: "#0071CE", cursor: "pointer", fontFamily: "inherit", fontWeight: 500, transition: "all 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#eff6ff"; e.currentTarget.style.borderColor = "#0071CE"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "white"; e.currentTarget.style.borderColor = "#e2e8f0"; }}
                >{q.length > 44 ? q.slice(0, 44) + "…" : q}</button>
              ))}
            </div>
          )}

          {validateMode ? (
            <div style={{ background: "white", border: "2px solid #bbf7d0", borderRadius: "13px", overflow: "hidden", boxShadow: "0 2px 12px rgba(5,150,105,0.07)" }}>
              <div style={{ background: "#f0fdf4", padding: "8px 14px", fontSize: "11.5px", color: "#059669", fontWeight: 700, borderBottom: "1px solid #dcfce7", display: "flex", alignItems: "center", gap: "6px" }}>
                ✅ Paste Walmart API Response / Error JSON to Validate
              </div>
              <textarea value={validateInput} onChange={e => setValidateInput(e.target.value)}
                placeholder={VALIDATE_PLACEHOLDER} rows={7}
                style={{ width: "100%", border: "none", outline: "none", resize: "none", fontSize: "12.5px", color: "#1a2f4a", fontFamily: "'Fira Code', monospace", lineHeight: "1.6", background: "transparent", padding: "12px 14px", boxSizing: "border-box" }}
              />
              <div style={{ padding: "8px 12px", borderTop: "1px solid #dcfce7", display: "flex", justifyContent: "flex-end" }}>
                <button onClick={() => sendMessage()} disabled={!validateInput.trim() || loading} style={{ background: validateInput.trim() && !loading ? "linear-gradient(135deg,#059669,#047857)" : "#e2e8f0", color: validateInput.trim() && !loading ? "white" : "#94a3b8", border: "none", borderRadius: "8px", padding: "8px 18px", cursor: validateInput.trim() && !loading ? "pointer" : "not-allowed", fontFamily: "inherit", fontWeight: 600, fontSize: "13px", transition: "all 0.2s" }}>
                  ✅ Validate & Explain
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: "8px", background: "white", border: "2px solid #c8d9f0", borderRadius: "13px", padding: "7px 7px 7px 14px", boxShadow: "0 2px 12px rgba(0,113,206,0.07)", transition: "border-color 0.2s" }}
              onFocusCapture={e => e.currentTarget.style.borderColor = "#0071CE"}
              onBlurCapture={e => e.currentTarget.style.borderColor = "#c8d9f0"}
            >
              <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey}
                placeholder={activeTab === "onboarding" ? "Ask about seller registration, WFS, performance standards..." : activeTab === "api" ? "Ask about OAuth, feeds, orders, webhooks, error handling..." : "Ask about onboarding, API integration, or paste an error..."}
                rows={1}
                style={{ flex: 1, border: "none", outline: "none", resize: "none", fontSize: "13.5px", color: "#1a2f4a", fontFamily: "inherit", lineHeight: "1.6", background: "transparent", overflowY: "hidden", maxHeight: "100px" }}
                onInput={e => { e.target.style.height = "auto"; e.target.style.height = e.target.scrollHeight + "px"; }}
              />
              <button onClick={() => sendMessage()} disabled={!input.trim() || loading} style={{ width: "36px", height: "36px", borderRadius: "9px", background: input.trim() && !loading ? "linear-gradient(135deg,#0071CE,#0057A8)" : "#e8f0fb", border: "none", cursor: input.trim() && !loading ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", flexShrink: 0, color: input.trim() && !loading ? "white" : "#94a3b8", boxShadow: input.trim() && !loading ? "0 2px 8px rgba(0,113,206,0.25)" : "none" }}>
                <SendIcon />
              </button>
            </div>
          )}
          <p style={{ textAlign: "center", fontSize: "10.5px", color: "#94a3b8", margin: "7px 0 0" }}>
            References <strong>developer.walmart.com</strong> & <strong>marketplacelearn.walmart.com</strong>
          </p>
        </div>
      </main>

      <style>{`
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-7px)} }
        * { box-sizing: border-box; }
        textarea::placeholder { color: #94a3b8; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #c8d9f0; border-radius: 3px; }
      `}</style>
    </div>
  );
}
