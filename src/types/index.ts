export interface Flatmate {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  created_by: string;
  split_space_id: string;
  created_at: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  date: string;
  paid_by: string;
  created_by: string;
  split_space_id: string;
  created_at: string;
  flatmates?: {
    name: string;
  };
  expense_splits: {
    flatmate_id: string;
  }[];
}

export interface SplitSpace {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface Balance {
  id: string;
  name: string;
  totalPaid: number;
  totalOwed: number;
  balance: number;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

