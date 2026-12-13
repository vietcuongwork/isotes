import { PositionState } from "@/domain/positionTone";
import { Trip } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";

export interface TripSummary {
  balance: number;
  expenseCount: number;
  totalAmount: number;
}

// One trip card's data on the Trips screen, after the transform functions
export interface TripCardData extends TripSummary {
  trip: Trip;
  members: Member[];
  // with expenseCount, decides the card's empty state
  paymentCount: number;
  // seconds; null before the first visit
  lastOpenedAt: number | null;
}

/** Which balance state the trip lists show */
export type TripFilter = "all" | PositionState;

export type TripSort = "recent" | "newest" | "oldest";
