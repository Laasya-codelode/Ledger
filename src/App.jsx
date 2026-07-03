import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import {
  LogOut, Plus, Trash2, Wallet, TrendingUp, TrendingDown,
  LayoutDashboard, ListPlus, Receipt, Lock, User, Eye, EyeOff
} from "lucide-react";
import { getUsers, saveUsers, getEntries, saveEntries } from "./lib/storage.js";

/* ---------------------------------------------------------
   THEME — "Ledger" : deep pine ink + receipt-paper accents
--------------------------------------------------------- */
const CATEGORIES = [
  { name: "Food", color: "#C1553B" },
  { name: "Transport", color: "#C9A227" },
  { name: "Housing", color: "#6C8FBF" },
  { name: "Utilities", color: "#8B6FB0" },
  { name: "Entertainment", color: "#4C9A6A" },
  { name: "Health", color: "#D98E58" },
  { name: "Shopping", color: "#B5578E" },
  { name: "Other", color: "#8FA79C" },
];

const INCOME_CATEGORIES = ["Salary", "Freelance", "Investment", "Gift", "Other Income"];

const catColor = (name) => (CATEGORIES.find((c) => c.name === name) || CATEGORIES.at(-1)).color;

const fmtMoney = (n) =>
  (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monthLabel = (key) => {
  const [y, m] = key.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleString(undefined, { month: "short" });
};

/* ---------------------------------------------------------
   ROOT APP
--------------------------------------------------------- */
export default function App() {
  const [user, setUser] = useState(null);

  return (
    <div className="ledger-app">
      <style>{CSS}</style>
      {user ? (
        <Dashboard username={user} onLogout={() => setUser(null)} />
      ) : (
        <AuthScreen onAuth={setUser} />
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   AUTH SCREEN
--------------------------------------------------------- */
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login"); // login | register
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const u = username.trim();
    if (!u || !password) { setError("Enter a username and passphrase."); return; }
    setBusy(true);
    try {
      const users = await getUsers();
      if (mode === "register") {
        if (users[u]) { setError("That name is already on the ledger. Try logging in."); setBusy(false); return; }
        users[u] = password;
        await saveUsers(users);
        onAuth(u);
      } else {
        if (!users[u] || users[u] !== password) { setError("No matching entry. Check your name and passphrase."); setBusy(false); return; }
        onAuth(u);
      }
    } catch {
      setError("Couldn't reach local storage. Try again.");
    }
    setBusy(false);
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-mark">
          <Receipt size={26} color="var(--gold)" strokeWidth={1.6} />
        </div>
        <h1 className="auth-title">The Ledger</h1>
        <p className="auth-sub">A quiet place to keep the books.</p>

        <div className="auth-tabs">
          <button className={`tab-btn ${mode === "login" ? "active" : ""}`} onClick={() => { setMode("login"); setError(""); }}>Sign in</button>
          <button className={`tab-btn ${mode === "register" ? "active" : ""}`} onClick={() => { setMode("register"); setError(""); }}>Open an account</button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label className="field">
            <span className="field-label"><User size={13} /> Name</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. laasya" autoComplete="username" />
          </label>
          <label className="field">
            <span className="field-label"><Lock size={13} /> Passphrase</span>
            <div className="pw-row">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)} aria-label="Toggle passphrase visibility">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Working…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="auth-footnote">Stored locally in your browser only — not a substitute for real backend authentication.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   DASHBOARD SHELL
--------------------------------------------------------- */
function Dashboard({ username, onLogout }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("overview"); // overview | add | history
  const [toast, setToast] = useState("");

  useEffect(() => {
    (async () => {
      const e = await getEntries(username);
      setEntries(e.sort((a, b) => new Date(b.date) - new Date(a.date)));
      setLoading(false);
    })();
  }, [username]);

  const persist = useCallback(async (next) => {
    setEntries(next);
    await saveEntries(username, next);
  }, [username]);

  const addEntry = async (entry) => {
    const next = [{ ...entry, id: uid() }, ...entries].sort((a, b) => new Date(b.date) - new Date(a.date));
    await persist(next);
    setToast(entry.type === "expense" ? "Expense logged." : "Income logged.");
    setTimeout(() => setToast(""), 2200);
    setView("overview");
  };

  const deleteEntry = async (id) => {
    await persist(entries.filter((e) => e.id !== id));
  };

  const totals = useMemo(() => {
    const income = entries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
    const expense = entries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);
    return { income, expense, balance: income - expense };
  }, [entries]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <Receipt size={20} color="var(--gold)" strokeWidth={1.6} />
          <span>The Ledger</span>
        </div>
        <nav className="nav">
          <button className={`nav-btn ${view === "overview" ? "active" : ""}`} onClick={() => setView("overview")}>
            <LayoutDashboard size={16} /> Overview
          </button>
          <button className={`nav-btn ${view === "add" ? "active" : ""}`} onClick={() => setView("add")}>
            <ListPlus size={16} /> Add entry
          </button>
          <button className={`nav-btn ${view === "history" ? "active" : ""}`} onClick={() => setView("history")}>
            <Wallet size={16} /> All entries
          </button>
        </nav>
        <div className="sidebar-foot">
          <div className="who"><User size={14} /> {username}</div>
          <button className="logout-btn" onClick={onLogout}><LogOut size={14} /> Sign out</button>
        </div>
      </aside>

      <main className="main">
        {loading ? (
          <div className="center-fill"><span className="muted">Tallying entries…</span></div>
        ) : view === "overview" ? (
          <Overview totals={totals} entries={entries} onGoAdd={() => setView("add")} onDelete={deleteEntry} />
        ) : view === "add" ? (
          <AddEntry onAdd={addEntry} onCancel={() => setView("overview")} />
        ) : (
          <History entries={entries} onDelete={deleteEntry} />
        )}
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

/* ---------------------------------------------------------
   OVERVIEW (charts + summary)
--------------------------------------------------------- */
function Overview({ totals, entries, onGoAdd, onDelete }) {
  const now = new Date();
  const thisMonthKey = monthKey(now);

  const categoryData = useMemo(() => {
    const map = {};
    entries
      .filter((e) => e.type === "expense" && monthKey(new Date(e.date)) === thisMonthKey)
      .forEach((e) => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map).map(([name, value]) => ({ name, value, color: catColor(name) }));
  }, [entries, thisMonthKey]);

  const monthlyData = useMemo(() => {
    const map = {};
    const keys = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const k = monthKey(d);
      keys.push(k);
      map[k] = { month: monthLabel(k), income: 0, expense: 0 };
    }
    entries.forEach((e) => {
      const k = monthKey(new Date(e.date));
      if (map[k]) map[k][e.type] += e.amount;
    });
    return keys.map((k) => map[k]);
  }, [entries, now]);

  const recent = entries.slice(0, 6);

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h2>Good to see the books, <span className="hl">balanced</span></h2>
        </div>
        <button className="btn-primary sm" onClick={onGoAdd}><Plus size={15} /> Add entry</button>
      </header>

      <section className="cards-row">
        <SummaryCard label="Balance" value={totals.balance} icon={<Wallet size={16} />} kind={totals.balance >= 0 ? "income" : "expense"} />
        <SummaryCard label="Income" value={totals.income} icon={<TrendingUp size={16} />} kind="income" />
        <SummaryCard label="Expenses" value={totals.expense} icon={<TrendingDown size={16} />} kind="expense" />
      </section>

      <section className="charts-row">
        <div className="panel">
          <h3 className="panel-title">This month by category</h3>
          {categoryData.length === 0 ? (
            <EmptyNote text="No expenses logged this month yet." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2}>
                  {categoryData.map((d, i) => <Cell key={i} fill={d.color} stroke="var(--surface)" strokeWidth={2} />)}
                </Pie>
                <Tooltip content={<CustomTooltip money />} />
                <Legend
                  layout="vertical" verticalAlign="middle" align="right"
                  formatter={(val) => <span className="legend-label">{val}</span>}
                  wrapperStyle={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--muted)" }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="panel">
          <h3 className="panel-title">Last 6 months</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyData} barGap={4}>
              <CartesianGrid strokeDasharray="3 5" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "var(--muted)", fontSize: 12, fontFamily: "var(--font-body)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 11, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} width={44} />
              <Tooltip content={<CustomTooltip money />} cursor={{ fill: "rgba(237,234,224,0.05)" }} />
              <Bar dataKey="income" fill="var(--income)" radius={[3, 3, 0, 0]} name="Income" />
              <Bar dataKey="expense" fill="var(--expense)" radius={[3, 3, 0, 0]} name="Expense" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-title">Recent entries</h3>
        {recent.length === 0 ? (
          <EmptyNote text="Nothing logged yet. Add your first entry to start the ledger." />
        ) : (
          <EntryTable entries={recent} onDelete={onDelete} compact />
        )}
      </section>
    </div>
  );
}

function SummaryCard({ label, value, icon, kind }) {
  return (
    <div className="summary-card">
      <div className={`summary-icon ${kind}`}>{icon}</div>
      <div>
        <p className="summary-label">{label}</p>
        <p className={`summary-value ${kind}`}>{fmtMoney(value)}</p>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label, money }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="tooltip-box">
      {label && <p className="tooltip-label">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="tooltip-row">
          <span className="dot" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="mono">{money ? fmtMoney(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

function EmptyNote({ text }) {
  return <p className="empty-note">{text}</p>;
}

/* ---------------------------------------------------------
   ADD ENTRY
--------------------------------------------------------- */
function AddEntry({ onAdd, onCancel }) {
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].name);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");

  const cats = type === "expense" ? CATEGORIES.map((c) => c.name) : INCOME_CATEGORIES;

  useEffect(() => { setCategory(cats[0]); }, [type]); // eslint-disable-line

  const submit = (e) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setError("Enter an amount greater than zero."); return; }
    if (!date) { setError("Pick a date."); return; }
    onAdd({ type, amount: amt, category, description: description.trim(), date });
  };

  return (
    <div className="view narrow">
      <header className="view-head">
        <div>
          <p className="eyebrow">New entry</p>
          <h2>Add to the ledger</h2>
        </div>
      </header>

      <form className="panel form" onSubmit={submit}>
        <div className="type-switch">
          <button type="button" className={`type-btn expense ${type === "expense" ? "active" : ""}`} onClick={() => setType("expense")}>
            <TrendingDown size={15} /> Expense
          </button>
          <button type="button" className={`type-btn income ${type === "income" ? "active" : ""}`} onClick={() => setType("income")}>
            <TrendingUp size={15} /> Income
          </button>
        </div>

        <div className="form-grid">
          <label className="field">
            <span className="field-label">Amount</span>
            <div className="amount-row">
              <span className="currency">$</span>
              <input className="mono" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            </div>
          </label>

          <label className="field">
            <span className="field-label">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label className="field span-2">
            <span className="field-label">Note (optional)</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What was this for?" />
          </label>
        </div>

        {error && <div className="auth-error">{error}</div>}

        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn-primary"><Plus size={15} /> Save entry</button>
        </div>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------
   HISTORY
--------------------------------------------------------- */
function History({ entries, onDelete }) {
  const [filter, setFilter] = useState("all"); // all | income | expense

  const filtered = entries.filter((e) => filter === "all" || e.type === filter);

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Full record</p>
          <h2>All entries</h2>
        </div>
        <div className="filter-row">
          {["all", "income", "expense"].map((f) => (
            <button key={f} className={`chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </header>

      <section className="panel">
        {filtered.length === 0 ? (
          <EmptyNote text="No entries match this filter." />
        ) : (
          <EntryTable entries={filtered} onDelete={onDelete} />
        )}
      </section>
    </div>
  );
}

function EntryTable({ entries, onDelete, compact }) {
  return (
    <div className="table">
      {entries.map((e) => (
        <div className="row" key={e.id}>
          <span className="row-dot" style={{ background: e.type === "income" ? "var(--income)" : catColor(e.category) }} />
          <div className="row-main">
            <p className="row-title">{e.description || e.category}</p>
            <p className="row-sub">{e.category} · {new Date(e.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
          </div>
          <span className={`row-amount mono ${e.type}`}>
            {e.type === "income" ? "+" : "−"}{fmtMoney(e.amount)}
          </span>
          {!compact && (
            <button className="row-delete" onClick={() => onDelete(e.id)} aria-label="Delete entry">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------
   STYLES
--------------------------------------------------------- */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');

.ledger-app {
  --bg: #14231F;
  --surface: #1B2C26;
  --surface-2: #22362E;
  --paper: #F7F3E8;
  --gold: #C9A227;
  --income: #4C9A6A;
  --expense: #C1553B;
  --text: #EDEAE0;
  --muted: #8FA79C;
  --border: rgba(237,234,224,0.10);
  --font-display: 'Fraunces', serif;
  --font-body: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-body);
  border-radius: 12px;
  overflow: hidden;
  position: relative;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  box-shadow: 0 30px 80px rgba(0,0,0,0.45);
  background-image:
    linear-gradient(rgba(237,234,224,0.025) 1px, transparent 1px);
  background-size: 100% 28px;
}

.center-fill { display:flex; align-items:center; justify-content:center; min-height: 500px; }
.muted { color: var(--muted); font-size: 13px; }
.mono { font-family: var(--font-mono); }

/* ---- AUTH ---- */
.auth-wrap { display:flex; align-items:center; justify-content:center; min-height: 620px; padding: 32px; }
.auth-card {
  width: 100%; max-width: 360px; background: var(--surface);
  border: 1px solid var(--border); border-radius: 14px; padding: 32px 28px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.35);
}
.auth-mark { width: 44px; height: 44px; border-radius: 10px; background: var(--surface-2); display:flex; align-items:center; justify-content:center; margin-bottom: 16px; border: 1px solid var(--border); }
.auth-title { font-family: var(--font-display); font-size: 26px; font-weight: 600; margin: 0 0 4px; }
.auth-sub { color: var(--muted); font-size: 13px; margin: 0 0 22px; }
.auth-tabs { display:flex; background: var(--surface-2); border-radius: 9px; padding: 3px; margin-bottom: 20px; border: 1px solid var(--border); }
.tab-btn { flex:1; background:none; border:none; color: var(--muted); font-family: var(--font-body); font-size: 12.5px; font-weight: 600; padding: 8px 6px; border-radius: 7px; cursor:pointer; transition: all .15s; }
.tab-btn.active { background: var(--bg); color: var(--gold); }
.auth-form { display:flex; flex-direction:column; gap:14px; }
.field { display:flex; flex-direction:column; gap:6px; }
.field-label { font-size: 11.5px; color: var(--muted); display:flex; align-items:center; gap:5px; font-weight:600; letter-spacing:.02em; text-transform:uppercase; }
.field input, .field select {
  background: var(--surface-2); border: 1px solid var(--border); color: var(--text);
  padding: 10px 12px; border-radius: 8px; font-family: var(--font-body); font-size: 14px; outline: none;
  transition: border-color .15s;
}
.field input:focus, .field select:focus, .pw-row:focus-within { border-color: var(--gold); }
.pw-row { display:flex; align-items:center; background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; }
.pw-row input { border: none; background: none; flex:1; }
.pw-toggle { background:none; border:none; color: var(--muted); padding: 0 10px; cursor:pointer; display:flex; }
.auth-error { background: rgba(193,85,59,0.14); border: 1px solid rgba(193,85,59,0.35); color: #E39683; font-size: 12.5px; padding: 8px 10px; border-radius: 7px; }
.auth-footnote { font-size: 11px; color: var(--muted); opacity:.7; margin: 18px 0 0; text-align:center; }

.btn-primary {
  background: var(--gold); color: #1B2C26; border:none; font-family: var(--font-body); font-weight:700;
  font-size: 13.5px; padding: 11px 16px; border-radius: 8px; cursor:pointer; display:flex; align-items:center;
  justify-content:center; gap:6px; transition: transform .12s, filter .12s;
}
.btn-primary:hover { filter: brightness(1.08); }
.btn-primary:active { transform: scale(.98); }
.btn-primary.sm { padding: 8px 14px; font-size: 12.5px; }
.btn-primary:disabled { opacity: .6; cursor: default; }
.btn-ghost { background:none; border: 1px solid var(--border); color: var(--text); font-family: var(--font-body);
  font-size: 13px; font-weight:600; padding: 10px 16px; border-radius: 8px; cursor:pointer; }
.btn-ghost:hover { background: var(--surface-2); }

/* ---- SHELL ---- */
.shell { display:flex; min-height: 620px; }
.sidebar { width: 210px; background: var(--surface); border-right: 1px solid var(--border); display:flex; flex-direction:column; padding: 20px 14px; flex-shrink:0; }
.brand { display:flex; align-items:center; gap:8px; font-family: var(--font-display); font-size: 17px; font-weight:600; padding: 0 6px 22px; }
.nav { display:flex; flex-direction:column; gap:4px; flex:1; }
.nav-btn { display:flex; align-items:center; gap:9px; background:none; border:none; color: var(--muted); font-family: var(--font-body);
  font-size: 13.5px; font-weight:600; padding: 10px 12px; border-radius: 8px; cursor:pointer; text-align:left; transition: all .12s; }
.nav-btn:hover { background: var(--surface-2); color: var(--text); }
.nav-btn.active { background: var(--surface-2); color: var(--gold); }
.sidebar-foot { border-top: 1px solid var(--border); padding-top: 14px; display:flex; flex-direction:column; gap:10px; }
.who { display:flex; align-items:center; gap:7px; font-size: 12.5px; color: var(--muted); padding: 0 6px; }
.logout-btn { display:flex; align-items:center; gap:7px; background:none; border: 1px solid var(--border); color: var(--text);
  font-size: 12.5px; font-weight:600; padding: 8px 12px; border-radius: 7px; cursor:pointer; }
.logout-btn:hover { background: var(--surface-2); }

.main { flex:1; padding: 26px 30px; overflow-y:auto; max-height: 680px; }
.view { display:flex; flex-direction:column; gap:22px; }
.view.narrow { max-width: 560px; }
.view-head { display:flex; align-items:flex-end; justify-content:space-between; gap: 14px; flex-wrap:wrap; }
.eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing:.08em; color: var(--gold); font-weight:700; margin:0 0 4px; }
.view-head h2 { font-family: var(--font-display); font-size: 24px; font-weight: 600; margin:0; }
.hl { color: var(--gold); }

/* ---- CARDS ---- */
.cards-row { display:grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.summary-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px 18px; display:flex; align-items:center; gap: 12px; }
.summary-icon { width:34px; height:34px; border-radius:9px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.summary-icon.income { background: rgba(76,154,106,0.16); color: var(--income); }
.summary-icon.expense { background: rgba(193,85,59,0.16); color: var(--expense); }
.summary-label { font-size: 11.5px; color: var(--muted); margin: 0 0 3px; font-weight:600; text-transform:uppercase; letter-spacing:.03em; }
.summary-value { font-family: var(--font-mono); font-size: 19px; font-weight: 600; margin:0; }
.summary-value.income { color: var(--income); }
.summary-value.expense { color: var(--expense); }

/* ---- CHARTS ---- */
.charts-row { display:grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.panel-title { font-family: var(--font-body); font-size: 13.5px; font-weight:700; margin: 0 0 10px; color: var(--text); }
.legend-label { color: var(--muted); }
.tooltip-box { background: var(--paper); color: #1B2C26; border-radius: 8px; padding: 8px 11px; font-size: 12px; box-shadow: 0 8px 20px rgba(0,0,0,0.3); }
.tooltip-label { font-weight:700; margin: 0 0 4px; font-family: var(--font-body); }
.tooltip-row { margin:0; display:flex; align-items:center; gap:6px; }
.tooltip-row .dot { width:7px; height:7px; border-radius:50%; display:inline-block; }
.empty-note { color: var(--muted); font-size: 13px; text-align:center; padding: 34px 10px; }

/* ---- FORM ---- */
.form { display:flex; flex-direction:column; gap: 18px; }
.type-switch { display:flex; gap:8px; }
.type-btn { flex:1; display:flex; align-items:center; justify-content:center; gap:7px; padding: 11px; border-radius: 9px;
  border: 1px solid var(--border); background: var(--surface-2); color: var(--muted); font-family: var(--font-body); font-weight:700; font-size: 13px; cursor:pointer; }
.type-btn.expense.active { background: rgba(193,85,59,0.16); color: var(--expense); border-color: rgba(193,85,59,0.4); }
.type-btn.income.active { background: rgba(76,154,106,0.16); color: var(--income); border-color: rgba(76,154,106,0.4); }
.form-grid { display:grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.field.span-2 { grid-column: 1 / -1; }
.amount-row { display:flex; align-items:center; background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: 0 4px 0 12px; }
.amount-row .currency { color: var(--muted); font-family: var(--font-mono); font-size: 14px; }
.amount-row input { border:none; background:none; font-size: 15px; }
.form-actions { display:flex; justify-content:flex-end; gap: 10px; }

/* ---- HISTORY ---- */
.filter-row { display:flex; gap:6px; }
.chip { background: var(--surface-2); border: 1px solid var(--border); color: var(--muted); font-size:12px; font-weight:600; padding: 7px 13px; border-radius: 999px; cursor:pointer; }
.chip.active { background: var(--gold); color: #1B2C26; border-color: var(--gold); }

.table { display:flex; flex-direction:column; }
.row { display:flex; align-items:center; gap: 12px; padding: 11px 4px; border-bottom: 1px dashed var(--border); }
.row:last-child { border-bottom:none; }
.row-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
.row-main { flex:1; min-width:0; }
.row-title { margin:0; font-size: 13.5px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.row-sub { margin: 2px 0 0; font-size: 11.5px; color: var(--muted); }
.row-amount { font-size: 13.5px; font-weight:600; flex-shrink:0; }
.row-amount.income { color: var(--income); }
.row-amount.expense { color: var(--expense); }
.row-delete { background:none; border:none; color: var(--muted); cursor:pointer; padding: 4px; border-radius:6px; flex-shrink:0; }
.row-delete:hover { color: var(--expense); background: rgba(193,85,59,0.12); }

/* ---- TOAST ---- */
.toast { position:fixed; bottom: 20px; left:50%; transform:translateX(-50%); background: var(--paper); color:#1B2C26;
  font-size: 13px; font-weight:600; padding: 10px 18px; border-radius: 999px; box-shadow: 0 10px 30px rgba(0,0,0,0.35); z-index: 10; }

@media (max-width: 720px) {
  .ledger-app { border-radius: 0; }
  .shell { flex-direction:column; }
  .sidebar { width:100%; flex-direction:row; align-items:center; padding: 12px 14px; }
  .brand { padding: 0; margin-right:auto; }
  .nav { flex-direction:row; }
  .sidebar-foot { flex-direction:row; border-top:none; padding-top:0; }
  .who { display:none; }
  .cards-row, .charts-row, .form-grid { grid-template-columns: 1fr; }
  .main { padding: 18px; }
}
`;
