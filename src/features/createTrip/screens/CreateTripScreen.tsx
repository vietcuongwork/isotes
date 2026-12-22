import BackButton from "@/components/BackButton";
import PrimaryButton from "@/components/PrimaryButton";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import CreateTripForm from "../components/CreateTripForm";
import {
  useCreateTripForm,
  useCreateTripScreen,
} from "../hooks/useCreateTripScreen";

const CREATE_STICKY_OFFSET = { closed: 0, opened: 40 - 16 };
const FIELD_BOTTOM_OFFSET = 52 + 16 + 16;

function CreateTripContent(props: { codes: string[]; onBack: () => void }) {
  const { codes, onBack } = props;
  const {
    form,
    handleCurrencyChange,
    onFormSubmit,
    scrollViewRef,
    formRef,
    onInvalid,
  } = useCreateTripForm(codes);

  const { control, handleSubmit, formState } = form;

  return (
    <>
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        bottomOffset={FIELD_BOTTOM_OFFSET}
        ref={scrollViewRef}
      >
        <View className="px-space-5 pb-[108px] pt-space-2">
          <BackButton onPress={onBack} />

          <Text
            accessibilityRole="header"
            className="mt-space-6 text-ink-900 text-display"
          >
            New <Text className="text-ink-400">trip</Text>
          </Text>
          <Text className="mt-space-2 text-ink-500 text-body">
            You can change any of this later.
          </Text>

          <CreateTripForm
            ref={formRef}
            control={control}
            codes={codes}
            handleCurrencyChange={handleCurrencyChange}
            scrollViewRef={scrollViewRef}
          />
        </View>
      </KeyboardAwareScrollView>

      <View className="absolute bottom-space-10 left-space-5 right-space-5">
        <KeyboardStickyView offset={CREATE_STICKY_OFFSET}>
          <PrimaryButton
            label="Create trip"
            onPress={handleSubmit(onFormSubmit, onInvalid)}
            disabled={formState.isSubmitting}
          />
        </KeyboardStickyView>
      </View>
    </>
  );
}

export default function CreateTripScreen() {
  const { codes, onBack } = useCreateTripScreen();
  const isFocused = useIsFocused();

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      {isFocused && <StatusBar style="dark" />}

      {codes && <CreateTripContent codes={codes} onBack={onBack} />}
    </SafeAreaView>
  );
}
