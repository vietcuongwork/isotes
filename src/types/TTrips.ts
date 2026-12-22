import { Trip } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";

interface TripSummary {
  balance: number;
  expenseCount: number;
  totalAmount: number;
}

export interface TripCardData extends TripSummary {
  trip: Trip;
  members: Member[];
  paymentCount: number;
}
