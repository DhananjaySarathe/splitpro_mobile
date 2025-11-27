import { Balance, Settlement, Expense, Flatmate } from '../types';

export const calculateBalances = (
  flatmates: Flatmate[],
  expenses: Expense[]
): Balance[] => {
  const balanceMap = new Map<string, Balance>();

  // Initialize balances
  flatmates.forEach((flatmate) => {
    balanceMap.set(flatmate.id, {
      id: flatmate.id,
      name: flatmate.name,
      totalPaid: 0,
      totalOwed: 0,
      balance: 0,
    });
  });

  // Calculate total paid and owed
  expenses.forEach((expense) => {
    const paidByBalance = balanceMap.get(expense.paid_by);
    if (paidByBalance) {
      paidByBalance.totalPaid += expense.amount;
    }

    // Calculate split amount per person
    const splitAmount = expense.amount / expense.expense_splits.length;

    expense.expense_splits.forEach((split) => {
      const owedBalance = balanceMap.get(split.flatmate_id);
      if (owedBalance) {
        owedBalance.totalOwed += splitAmount;
      }
    });
  });

  // Calculate net balance
  balanceMap.forEach((balance) => {
    balance.balance = balance.totalPaid - balance.totalOwed;
  });

  return Array.from(balanceMap.values());
};

export const calculateSettlements = (balances: Balance[]): Settlement[] => {
  const settlements: Settlement[] = [];
  const balancesCopy = [...balances].sort((a, b) => b.balance - a.balance);

  let i = 0;
  let j = balancesCopy.length - 1;

  while (i < j) {
    const debtor = balancesCopy[j];
    const creditor = balancesCopy[i];

    if (
      Math.abs(debtor.balance) < 0.01 &&
      Math.abs(creditor.balance) < 0.01
    ) {
      break;
    }

    const amount = Math.min(Math.abs(debtor.balance), creditor.balance);

    if (amount > 0.01) {
      settlements.push({
        from: debtor.name,
        to: creditor.name,
        amount: amount,
      });

      debtor.balance += amount;
      creditor.balance -= amount;
    }

    if (Math.abs(debtor.balance) < 0.01) {
      j--;
    }
    if (creditor.balance < 0.01) {
      i++;
    }
  }

  return settlements;
};

