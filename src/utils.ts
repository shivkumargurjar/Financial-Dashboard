import { categories } from "./data";
import type { Transaction, TransactionType } from "./types";

export const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export const longDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatSignedAmount(amount: number, type: TransactionType) {
  const prefix = type === "income" ? "+" : "-";
  return `${prefix}${currency.format(amount)}`;
}

export function calculateSummary(transactions: Transaction[]) {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  return {
    income,
    expenses,
    balance: income - expenses,
  };
}

export function getTrendData(transactions: Transaction[]) {
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  let runningBalance = 0;

  return sorted.map((transaction) => {
    runningBalance += transaction.type === "income" ? transaction.amount : -transaction.amount;
    return {
      label: shortDate.format(new Date(transaction.date)),
      value: runningBalance,
    };
  });
}

export function getCategoryBreakdown(transactions: Transaction[]) {
  const totals = new Map<string, number>();
  categories.forEach((category) => totals.set(category, 0));

  transactions
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      totals.set(item.category, (totals.get(item.category) ?? 0) + item.amount);
    });

  return [...totals.entries()]
    .map(([category, value]) => ({ category, value }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function getMonthlyComparison(transactions: Transaction[]) {
  const monthly = new Map<string, { income: number; expenses: number }>();

  transactions.forEach((transaction) => {
    const key = transaction.date.slice(0, 7);
    const bucket = monthly.get(key) ?? { income: 0, expenses: 0 };

    if (transaction.type === "income") {
      bucket.income += transaction.amount;
    } else {
      bucket.expenses += transaction.amount;
    }

    monthly.set(key, bucket);
  });

  return [...monthly.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, values]) => ({
      month,
      ...values,
      net: values.income - values.expenses,
    }));
}

export function getInsights(transactions: Transaction[]) {
  const breakdown = getCategoryBreakdown(transactions);
  const comparison = getMonthlyComparison(transactions);
  const topCategory = breakdown[0];
  const latestMonth = comparison[comparison.length - 1];
  const previousMonth = comparison[comparison.length - 2];

  const monthlyDelta =
    latestMonth && previousMonth ? latestMonth.expenses - previousMonth.expenses : 0;

  return {
    topCategory: topCategory
      ? `${topCategory.category} leads spending at ${currency.format(topCategory.value)}`
      : "No spending data available yet.",
    monthlyComparison:
      latestMonth && previousMonth
        ? `${latestMonth.month} expenses are ${
            monthlyDelta >= 0 ? "up" : "down"
          } ${currency.format(Math.abs(monthlyDelta))} versus ${previousMonth.month}.`
        : "Add at least two months of data to unlock a monthly comparison.",
    observation:
      latestMonth && latestMonth.income > 0
        ? `Savings rate is ${Math.max(
            0,
            Math.round((latestMonth.net / latestMonth.income) * 100)
          )}% for ${latestMonth.month}.`
        : "Add income entries to generate a savings observation.",
  };
}

export function sortTransactions(transactions: Transaction[], sortBy: string) {
  const sorted = [...transactions];

  switch (sortBy) {
    case "date-asc":
      return sorted.sort((a, b) => a.date.localeCompare(b.date));
    case "amount-desc":
      return sorted.sort((a, b) => b.amount - a.amount);
    case "amount-asc":
      return sorted.sort((a, b) => a.amount - b.amount);
    case "date-desc":
    default:
      return sorted.sort((a, b) => b.date.localeCompare(a.date));
  }
}
