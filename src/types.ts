export type TransactionType = "income" | "expense";
export type UserRole = "viewer" | "admin";

export type Category =
  | "Salary"
  | "Investments"
  | "Freelance"
  | "Housing"
  | "Food"
  | "Transport"
  | "Utilities"
  | "Health"
  | "Shopping"
  | "Leisure";

export interface Transaction {
  id: string;
  date: string;
  title: string;
  amount: number;
  category: Category;
  type: TransactionType;
  note?: string;
}

export interface Filters {
  search: string;
  type: "all" | TransactionType;
  category: "all" | Category;
  sortBy: "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
}
