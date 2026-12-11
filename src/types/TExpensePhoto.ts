// One photo on an expense; `fileName` is a name inside Paths.document/photos
export interface ExpensePhoto {
  id: string;
  expenseId: string;
  // 0 to 2 within one expense
  position: number;
  fileName: string;
}
