import SkeletonBone from "@/components/skeleton/SkeletonBone";
import { Text, View } from "react-native";

interface TripsOngoingRowProps {
  count: number | null;
}

export default function TripsOngoingRow(props: TripsOngoingRowProps) {
  const { count } = props;

  return (
    <View className="flex-row justify-between px-space-5 pb-space-3 pt-space-6">
      <Text className="text-ink-500 text-micro">Ongoing</Text>
      {count === null ? (
        <SkeletonBone className="my-[3px] h-[10px] w-[48px]" />
      ) : (
        <Text className="text-ink-500 text-micro">
          {count} {count === 1 ? "trip" : "trips"}
        </Text>
      )}
    </View>
  );
}
