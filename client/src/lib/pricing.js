// Single source of truth for borrow plan pricing on the client
export const BORROW_PLANS = [
  { id: '2_weeks', label: '2 Weeks',  days: 14, price: 2.00  },
  { id: '1_month',  label: '1 Month',  days: 30, price: 5.00  },
  { id: '2_months', label: '2 Months', days: 60, price: 9.00  },
  { id: '3_months', label: '3 Months', days: 90, price: 12.00 },
]

export const getPlanById = (id) =>
  BORROW_PLANS.find(p => p.id === id) || BORROW_PLANS[0]
