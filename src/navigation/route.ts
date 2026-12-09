export const EXPO_ROUTER = {
  WELCOME: "/(screens)/welcome",
  TRIPS: "/(screens)/trips",
  CREATE_TRIP: "/(screens)/create-trip",
  EXPENSE: (tripId: string, focus?: { day: string; expenseId?: string }) => ({
    pathname: "/(screens)/[tripId]/(tabs)/expense" as const,
    params: { tripId, ...focus },
  }),
  PEOPLE: (tripId: string) => ({
    pathname: "/(screens)/[tripId]/people" as const,
    params: { tripId },
  }),
  PERSON: (tripId: string, memberId: string, section?: "payments") => ({
    pathname: "/(screens)/[tripId]/person/[memberId]" as const,
    params: { tripId, memberId, ...(section && { section }) },
  }),
  EXPENSE_DETAIL: (tripId: string, expenseId: string) => ({
    pathname: "/(screens)/[tripId]/expense-detail/[expenseId]" as const,
    params: { tripId, expenseId },
  }),
} as const;
