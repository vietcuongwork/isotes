import { PositionState } from "@/domain/positionTone";
import { EMPTY_FILTER_TITLES } from "@/features/trips/helpers/filterTrips";
import { TripFilter } from "@/types/TTrips";
import { Pressable, Text, View } from "react-native";

interface TripsNoMatchesProps {
  query: string;
  filter: TripFilter;
  /** Clears the filter; the query stays */
  onShowAll: () => void;
}

interface NoMatchCopy {
  title: string;
  body: string;
  /** Ends the title when a query is on too */
  where: string;
}

const FILTER_COPY: Record<PositionState, NoMatchCopy> = {
  owe: {
    title: EMPTY_FILTER_TITLES.owe,
    body: "Trips where you owe money show here.",
    where: "where you owe",
  },
  get: {
    title: EMPTY_FILTER_TITLES.get,
    body: "Trips where someone owes you show here.",
    where: "where someone owes you",
  },
  square: {
    title: EMPTY_FILTER_TITLES.square,
    body: "Trips where you're settled up show here.",
    where: "where you're square",
  },
};

function getNoMatchText(query: string, filter: TripFilter) {
  const searched = query.trim();

  if (filter === "all") {
    return {
      title: `No trips match “${searched}”`,
      body: "Search looks at trip names. Check the spelling, or clear it to see every trip.",
    };
  }
  const copy = FILTER_COPY[filter];
  if (!searched) return copy;
  return {
    title: `No trips match “${searched}” ${copy.where}`,
    body: "A trip with that name may be hidden by the filter. Show all trips keeps your search.",
  };
}

export default function TripsNoMatches(props: TripsNoMatchesProps) {
  const { query, filter, onShowAll } = props;
  const { title, body } = getNoMatchText(query, filter);

  return (
    <View className="gap-space-2 px-space-5 pt-space-6">
      <Text accessibilityRole="header" className="text-ink-900 text-heading">
        {title}
      </Text>
      <Text className="text-ink-700 text-body">{body}</Text>
      {filter !== "all" && (
        // NOTE - no token for the 44pt touch target, falling back to h-[44px]
        <Pressable
          accessibilityRole="button"
          onPress={onShowAll}
          className="mt-space-2 h-[44px] justify-center self-start rounded-md bg-ink-100 px-space-4"
        >
          <Text className="text-ink-900 text-label">Show all trips</Text>
        </Pressable>
      )}
    </View>
  );
}
