import { FormEvent, useEffect, useMemo, useState } from "react";
import { categories, defaultFilters, seedTransactions } from "./data";
import type { Category, Filters, Transaction, TransactionType, UserRole } from "./types";
import {
  calculateSummary,
  currency,
  formatSignedAmount,
  getCategoryBreakdown,
  getInsights,
  getMonthlyComparison,
  getTrendData,
  longDate,
  sortTransactions,
} from "./utils";

const storageKeys = {
  transactions: "zorvyn-finance-transactions",
  role: "zorvyn-finance-role",
};

const categoryColors = ["#f97316", "#14b8a6", "#0f766e", "#eab308", "#3b82f6", "#ef4444"];

type DraftTransaction = {
  title: string;
  amount: string;
  category: Category;
  type: TransactionType;
  date: string;
  note: string;
};

const initialDraft: DraftTransaction = {
  title: "",
  amount: "",
  category: "Food",
  type: "expense",
  date: "2026-03-30",
  note: "",
};

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem(storageKeys.transactions);
    return saved ? (JSON.parse(saved) as Transaction[]) : seedTransactions;
  });
  const [role, setRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem(storageKeys.role);
    return saved === "viewer" || saved === "admin" ? saved : "admin";
  });
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [draft, setDraft] = useState<DraftTransaction>(initialDraft);

  useEffect(() => {
    localStorage.setItem(storageKeys.transactions, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(storageKeys.role, role);
  }, [role]);

  const filteredTransactions = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return sortTransactions(
      transactions.filter((transaction) => {
        const matchesSearch =
          query.length === 0 ||
          transaction.title.toLowerCase().includes(query) ||
          transaction.category.toLowerCase().includes(query) ||
          (transaction.note ?? "").toLowerCase().includes(query);
        const matchesType = filters.type === "all" || transaction.type === filters.type;
        const matchesCategory =
          filters.category === "all" || transaction.category === filters.category;

        return matchesSearch && matchesType && matchesCategory;
      }),
      filters.sortBy
    );
  }, [filters, transactions]);

  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const trendData = useMemo(() => getTrendData(transactions), [transactions]);
  const categoryData = useMemo(() => getCategoryBreakdown(transactions), [transactions]);
  const monthlyComparison = useMemo(() => getMonthlyComparison(transactions), [transactions]);
  const insights = useMemo(() => getInsights(transactions), [transactions]);

  function handleAddTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (role !== "admin") return;

    const amount = Number(draft.amount);
    if (!draft.title.trim() || !draft.date || !amount) return;

    const transaction: Transaction = {
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      date: draft.date,
      amount,
      category: draft.category,
      type: draft.type,
      note: draft.note.trim(),
    };

    setTransactions((current) => [transaction, ...current]);
    setDraft(initialDraft);
  }

  function handleResetData() {
    setTransactions(seedTransactions);
    setFilters(defaultFilters);
    setDraft(initialDraft);
  }

  const chartMin = Math.min(...trendData.map((item) => item.value), 0);
  const chartMax = Math.max(...trendData.map((item) => item.value), 0);
  const chartRange = Math.max(1, chartMax - chartMin);

  return (
    <div className="app-shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      <main className="dashboard">
        <section className="hero panel">
          <div>
            <p className="eyebrow">Zorvyn Finance Dashboard</p>
            <h1>See your money move with clarity.</h1>
            <p className="hero-copy">
              A clean frontend-only dashboard for summaries, spending patterns, transaction
              review, and simple role-based behavior.
            </p>
          </div>

          <div className="hero-controls">
            <label className="field">
              <span>Role</span>
              <select value={role} onChange={(event) => setRole(event.target.value as UserRole)}>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            </label>

            <button className="secondary-button" onClick={handleResetData} type="button">
              Reset demo data
            </button>
          </div>
        </section>

        <section className="summary-grid">
          <SummaryCard
            label="Total Balance"
            value={currency.format(summary.balance)}
            tone="balance"
            detail="Current net position"
          />
          <SummaryCard
            label="Income"
            value={currency.format(summary.income)}
            tone="income"
            detail="Captured from salary, freelance, and investments"
          />
          <SummaryCard
            label="Expenses"
            value={currency.format(summary.expenses)}
            tone="expense"
            detail="All outgoing transaction totals"
          />
        </section>

        <section className="layout-grid">
          <div className="panel chart-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Time-based view</p>
                <h2>Balance trend</h2>
              </div>
              <span className="badge">{trendData.length} data points</span>
            </div>

            <TrendChart
              points={trendData.map((item, index) => ({
                ...item,
                x: trendData.length === 1 ? 0 : (index / (trendData.length - 1)) * 100,
                y: 100 - ((item.value - chartMin) / chartRange) * 100,
              }))}
            />
          </div>

          <div className="panel chart-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Category view</p>
                <h2>Expense breakdown</h2>
              </div>
              <span className="badge">Top categories</span>
            </div>

            <CategoryChart data={categoryData} />
          </div>
        </section>

        <section className="layout-grid">
          <div className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Insights</p>
                <h2>Smart observations</h2>
              </div>
            </div>

            <div className="insights-list">
              <InsightCard title="Highest spending category" value={insights.topCategory} />
              <InsightCard title="Monthly comparison" value={insights.monthlyComparison} />
              <InsightCard title="Useful observation" value={insights.observation} />
            </div>

            <div className="comparison-table">
              <div className="table-head">
                <span>Month</span>
                <span>Income</span>
                <span>Expenses</span>
                <span>Net</span>
              </div>
              {monthlyComparison.map((row) => (
                <div className="table-row" key={row.month}>
                  <span>{row.month}</span>
                  <span>{currency.format(row.income)}</span>
                  <span>{currency.format(row.expenses)}</span>
                  <span className={row.net >= 0 ? "positive" : "negative"}>
                    {currency.format(row.net)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Role-based UI</p>
                <h2>{role === "admin" ? "Transaction editor" : "Viewer mode"}</h2>
              </div>
              <span className={`badge ${role === "admin" ? "badge-admin" : "badge-viewer"}`}>
                {role}
              </span>
            </div>

            {role === "admin" ? (
              <form className="transaction-form" onSubmit={handleAddTransaction}>
                <label className="field">
                  <span>Title</span>
                  <input
                    value={draft.title}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, title: event.target.value }))
                    }
                    placeholder="Client payment"
                  />
                </label>

                <div className="field-row">
                  <label className="field">
                    <span>Amount</span>
                    <input
                      value={draft.amount}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, amount: event.target.value }))
                      }
                      inputMode="decimal"
                      placeholder="1200"
                    />
                  </label>

                  <label className="field">
                    <span>Date</span>
                    <input
                      type="date"
                      value={draft.date}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, date: event.target.value }))
                      }
                    />
                  </label>
                </div>

                <div className="field-row">
                  <label className="field">
                    <span>Type</span>
                    <select
                      value={draft.type}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          type: event.target.value as TransactionType,
                        }))
                      }
                    >
                      <option value="income">Income</option>
                      <option value="expense">Expense</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>Category</span>
                    <select
                      value={draft.category}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          category: event.target.value as Category,
                        }))
                      }
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="field">
                  <span>Note</span>
                  <textarea
                    value={draft.note}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, note: event.target.value }))
                    }
                    rows={3}
                    placeholder="Optional context"
                  />
                </label>

                <button className="primary-button" type="submit">
                  Add transaction
                </button>
              </form>
            ) : (
              <div className="viewer-state">
                <p>
                  Viewer mode keeps the dashboard read-only. Switch to <strong>Admin</strong> to
                  add new transactions and test edit-style behavior.
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="section-heading transactions-heading">
            <div>
              <p className="eyebrow">Transactions</p>
              <h2>Activity feed</h2>
            </div>

            <div className="filters">
              <label className="field compact">
                <span>Search</span>
                <input
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, search: event.target.value }))
                  }
                  placeholder="Search title or category"
                />
              </label>

              <label className="field compact">
                <span>Type</span>
                <select
                  value={filters.type}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      type: event.target.value as Filters["type"],
                    }))
                  }
                >
                  <option value="all">All</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </label>

              <label className="field compact">
                <span>Category</span>
                <select
                  value={filters.category}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      category: event.target.value as Filters["category"],
                    }))
                  }
                >
                  <option value="all">All</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field compact">
                <span>Sort</span>
                <select
                  value={filters.sortBy}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      sortBy: event.target.value as Filters["sortBy"],
                    }))
                  }
                >
                  <option value="date-desc">Newest</option>
                  <option value="date-asc">Oldest</option>
                  <option value="amount-desc">Highest amount</option>
                  <option value="amount-asc">Lowest amount</option>
                </select>
              </label>
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="empty-state">
              <h3>No transactions match these filters.</h3>
              <p>Try clearing search terms or selecting a broader category.</p>
            </div>
          ) : (
            <div className="transaction-list">
              {filteredTransactions.map((transaction) => (
                <article className="transaction-card" key={transaction.id}>
                  <div>
                    <p className="transaction-title">{transaction.title}</p>
                    <p className="transaction-meta">
                      {longDate.format(new Date(transaction.date))} • {transaction.category}
                    </p>
                    {transaction.note ? <p className="transaction-note">{transaction.note}</p> : null}
                  </div>

                  <div className="transaction-side">
                    <span className={`type-pill ${transaction.type}`}>{transaction.type}</span>
                    <strong className={transaction.type === "income" ? "positive" : "negative"}>
                      {formatSignedAmount(transaction.amount, transaction.type)}
                    </strong>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  tone: "balance" | "income" | "expense";
}) {
  return (
    <article className={`panel summary-card ${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

function InsightCard({ title, value }: { title: string; value: string }) {
  return (
    <article className="insight-card">
      <p>{title}</p>
      <strong>{value}</strong>
    </article>
  );
}

function TrendChart({
  points,
}: {
  points: Array<{ label: string; value: number; x: number; y: number }>;
}) {
  if (points.length === 0) {
    return <div className="empty-chart">Add transactions to display a balance trend.</div>;
  }

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x},${point.y}`)
    .join(" ");

  return (
    <div className="trend-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Balance trend chart">
        <defs>
          <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(18, 183, 106, 0.42)" />
            <stop offset="100%" stopColor="rgba(18, 183, 106, 0)" />
          </linearGradient>
        </defs>
        <path d={`${path} L 100,100 L 0,100 Z`} fill="url(#trendGradient)" />
        <path d={path} fill="none" stroke="#12b76a" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        {points.map((point) => (
          <circle
            key={`${point.label}-${point.value}`}
            cx={point.x}
            cy={point.y}
            r="1.6"
            fill="#f8fafc"
            stroke="#0f172a"
          />
        ))}
      </svg>

      <div className="chart-labels">
        {points.slice(-5).map((point) => (
          <div key={point.label}>
            <span>{point.label}</span>
            <strong>{currency.format(point.value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function CategoryChart({ data }: { data: Array<{ category: string; value: number }> }) {
  if (data.length === 0) {
    return <div className="empty-chart">No expense data available yet.</div>;
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="category-chart">
      {data.map((item, index) => {
        const ratio = (item.value / total) * 100;

        return (
          <div className="category-row" key={item.category}>
            <div className="category-copy">
              <span
                className="category-dot"
                style={{ backgroundColor: categoryColors[index % categoryColors.length] }}
              />
              <p>{item.category}</p>
            </div>

            <div className="category-bar-wrap">
              <div
                className="category-bar"
                style={{
                  width: `${ratio}%`,
                  backgroundColor: categoryColors[index % categoryColors.length],
                }}
              />
            </div>

            <div className="category-values">
              <strong>{currency.format(item.value)}</strong>
              <span>{ratio.toFixed(0)}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default App;
