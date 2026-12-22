import BackButton from "@/components/BackButton";
import AddPerson from "@/components/person/AddPerson";
import { canRemovePerson } from "@/features/people/helpers/peopleHelpers";
import PersonRow from "@/features/people/components/PersonRow";
import UndoToast from "@/components/UndoToast";
import usePeopleScreen from "@/features/people/hooks/usePeopleScreen";
import { colors } from "@/themes/color";
import { router } from "expo-router";
import { ChevronsLeft } from "lucide-react-native";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PeopleScreen() {
  const {
    tripName,
    summaries,
    currency,
    openRowId,
    handleOpenChange,
    closeOpenRow,
    handleRowPress,
    showSwipeHint,
    handleRemove,
    removed,
    handleUndo,
    handleAddPersonPress,
  } = usePeopleScreen();

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      <View className="px-space-5 pt-space-2">
        <BackButton onPress={() => router.back()} />
      </View>

      <ScrollView onScrollBeginDrag={closeOpenRow}>
        <View className="gap-space-4 px-space-5 pb-space-8 pt-space-6">
          <Text
            accessibilityRole="header"
            className="text-ink-900 text-display"
          >
            {tripName} <Text className="text-ink-400">people</Text>
          </Text>

          <View className="rounded-lg bg-card shadow-card">
            <View className="overflow-hidden rounded-lg">
              {summaries.map((person, index) => (
                <PersonRow
                  key={person.id}
                  person={person}
                  currency={currency}
                  isOpen={openRowId === person.id}
                  canRemove={canRemovePerson(person)}
                  showDivider={index > 0}
                  onOpenChange={(open) => handleOpenChange(person.id, open)}
                  onPress={() => handleRowPress(person.id)}
                  onRemove={() => handleRemove(person.id)}
                />
              ))}
            </View>
          </View>

          <AddPerson
            rowClassName="min-h-[52px] rounded-lg px-space-4"
            onPress={handleAddPersonPress}
          />

          {showSwipeHint && (
            <View className="flex-row items-center gap-space-2 px-space-1">
              <ChevronsLeft
                size={20}
                strokeWidth={1.75}
                color={colors.ink[500]}
              />
              <Text className="flex-1 text-ink-500 text-caption">
                Swipe left on someone with no expenses to remove them
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {removed && (
        <UndoToast
          key={removed.id}
          message={`${removed.name} removed from the trip`}
          onUndo={handleUndo}
        />
      )}
    </SafeAreaView>
  );
}
