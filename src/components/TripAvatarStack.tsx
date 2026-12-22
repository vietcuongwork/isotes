import Avatar from "@/components/Avatar";
import { Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { Text, View } from "react-native";

interface TripAvatarStackProps {
  members: Member[];
  ringClassName?: string;
  overflowClassName?: string;
}

const RING = "bg-card p-[2px]";
const DISC = "h-space-8 w-space-8";
const INITIAL = "text-initial-md";

export function getAvatarStack<T>(
  members: T[],
  maxDiscs = 4,
): { visible: T[]; overflow: number } {
  if (members.length <= maxDiscs) return { visible: members, overflow: 0 };

  const shown = maxDiscs - 1;
  return { visible: members.slice(0, shown), overflow: members.length - shown };
}

export default function TripAvatarStack(props: TripAvatarStackProps) {
  const { members, ringClassName, overflowClassName } = props;
  const { visible, overflow } = getAvatarStack(members);
  const ring = cn(RING, ringClassName);

  return (
    <View className="flex-row">
      {visible.map((member, index) => (
        <View key={member.id} className={index === 0 ? "" : "-ml-space-2"}>
          <Avatar
            label={getInitial(member.name)}
            color={member.memberColor}
            ringClassName={ring}
            innerViewClassName={DISC}
            textClassName={INITIAL}
          />
        </View>
      ))}

      {overflow > 0 && (
        <View className={cn("-ml-space-2 rounded-pill", ring)}>
          <View
            className={cn(
              "items-center justify-center rounded-pill bg-ink-100",
              DISC,
              overflowClassName,
            )}
          >
            <Text className={cn("text-ink-700", INITIAL)}>+{overflow}</Text>
          </View>
        </View>
      )}
    </View>
  );
}
