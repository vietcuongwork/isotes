// A cached rate for one pair: 1 paid unit = `rate` trip units on `date`
export interface ExchangeRate {
  // YYYY-MM-DD the app asked for
  date: string;
  rate: number;
  // ms
  fetchedAt: number;
}
