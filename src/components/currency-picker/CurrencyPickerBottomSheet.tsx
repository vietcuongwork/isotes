import {
  BottomSheet,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from "@/components/sheet-keyboard";
import { colors } from "@/themes/color";
import { textStyle } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { Search, X } from "lucide-react-native";
import { ReactNode, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import {
  filterCurrencies,
  getPinnedLetter,
  groupCurrenciesByLetter,
} from "./currencyPickerHelpers";
import CurrencyRow from "./CurrencyRow";

interface CurrencyPickerRow {
  currency: Currency;
  caption: string;
}

export interface CurrencyPickerSection {
  label: string;
  rows: CurrencyPickerRow[];
}

interface CurrencyPickerBottomSheetProps {
  visible: boolean;
  title: string;
  closeAccessibilityLabel: string;
  selectedCode: string;
  header?: ReactNode;
  intro?: string;
  sections: CurrencyPickerSection[];
  getCaption?: (currency: Currency) => string;
  excludeCode?: string;
  onSelect: (currency: Currency) => void;
  onClose: () => void;
  onAfterClose?: () => void;
}

interface CurrencySheetContentProps {
  selectedCode: string;
  header?: ReactNode;
  intro?: string;
  sections: CurrencyPickerSection[];
  getCaption: (currency: Currency) => string;
  excludeCode?: string;
  onSelect: (currency: Currency) => void;
}

interface CurrencySectionProps {
  label: string;
  rows: CurrencyPickerRow[];
  selectedCode: string;
  onSelect: (currency: Currency) => void;
  onHeaderLayout?: (label: string, y: number) => void;
}

interface CurrencySearchFieldProps {
  query: string;
  onChangeQuery: (query: string) => void;
}

interface CurrencyResultsProps {
  query: string;
  getCaption: (currency: Currency) => string;
  selectedCode: string;
  onSelect: (currency: Currency) => void;
  onClear: () => void;
}

interface CurrencyNoMatchesProps {
  query: string;
  onClear: () => void;
}

const SHEET_TOP = 100;
const CURRENCY_GROUPS = groupCurrenciesByLetter(CURRENCY_OPTIONS);

const LETTER_HEADER_CLASS =
  "bg-card pb-space-1 pt-space-5 text-ink-500 text-micro";

const body = textStyle("body");
const searchTextStyle = {
  fontFamily: body.fontFamily,
  fontSize: body.fontSize,
};

const getSymbol = (currency: Currency) => currency.symbol;

function CurrencySection(props: CurrencySectionProps) {
  const { label, rows, selectedCode, onSelect, onHeaderLayout } = props;

  return (
    <View onLayout={(e) => onHeaderLayout?.(label, e.nativeEvent.layout.y)}>
      <Text accessibilityRole="header" className={LETTER_HEADER_CLASS}>
        {label}
      </Text>
      {rows.map(({ currency, caption }) => (
        <CurrencyRow
          key={currency.code}
          currency={currency}
          caption={caption}
          selected={currency.code === selectedCode}
          onPress={() => onSelect(currency)}
        />
      ))}
    </View>
  );
}

function CurrencySearchField(props: CurrencySearchFieldProps) {
  const { query, onChangeQuery } = props;

  return (
    <View className="mx-space-5 mt-space-1 h-space-12 flex-row items-center gap-space-2 rounded-md bg-ink-100 px-space-4">
      <Search size={20} strokeWidth={1.75} color={colors.ink[500]} />
      <BottomSheetTextInput
        value={query}
        onChangeText={onChangeQuery}
        placeholder="Name, code or symbol"
        placeholderTextColor={colors.ink[500]}
        accessibilityLabel="Search currencies"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        className="h-full flex-1 text-ink-900"
        style={searchTextStyle}
      />
      {query.trim() !== "" && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          testID="currency-search-clear"
          onPress={() => onChangeQuery("")}
          className="-mr-space-3 h-[44px] w-[44px] items-center justify-center"
        >
          <X size={16} strokeWidth={2} color={colors.ink[500]} />
        </Pressable>
      )}
    </View>
  );
}

function CurrencyNoMatches(props: CurrencyNoMatchesProps) {
  const { query, onClear } = props;

  return (
    <View className="items-center gap-space-2 px-space-5 pt-space-12">
      <Text
        accessibilityRole="header"
        className="text-center text-ink-900 text-heading"
      >
        Nothing matches “{query.trim()}”
      </Text>
      <Text className="text-center text-ink-500 text-caption">
        Try a code like EUR, or a symbol like €.
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="currency-no-matches-clear"
        onPress={onClear}
        className="h-[44px] justify-center px-space-4"
      >
        <Text className="text-ink-700 text-label">Clear search</Text>
      </Pressable>
    </View>
  );
}

function CurrencyResults(props: CurrencyResultsProps) {
  const { query, getCaption, selectedCode, onSelect, onClear } = props;

  const results = filterCurrencies(CURRENCY_OPTIONS, query);

  if (results.length === 0)
    return <CurrencyNoMatches query={query} onClear={onClear} />;

  return (
    <>
      <View className="flex-row justify-between pb-space-1 pt-space-5">
        <Text className="text-ink-500 text-micro">Results</Text>
        <Text className="text-ink-500 text-micro">{results.length}</Text>
      </View>
      {results.map((currency) => (
        <CurrencyRow
          key={currency.code}
          currency={currency}
          caption={getCaption(currency)}
          selected={currency.code === selectedCode}
          onPress={() => onSelect(currency)}
        />
      ))}
    </>
  );
}

function CurrencySheetContent(props: CurrencySheetContentProps) {
  const {
    selectedCode,
    header,
    intro,
    sections,
    getCaption,
    excludeCode,
    onSelect,
  } = props;

  const [query, setQuery] = useState("");
  const [pinnedLetter, setPinnedLetter] = useState<string | null>(null);
  const headerYs = useRef(new Map<string, number>());
  const scrollY = useRef(0);

  const searching = query.trim() !== "";

  const updatePinnedLetter = () => {
    const headers = CURRENCY_GROUPS.flatMap(({ letter }) => {
      const y = headerYs.current.get(letter);
      return y === undefined ? [] : [{ letter, y }];
    });
    setPinnedLetter(getPinnedLetter(headers, scrollY.current));
  };

  const handleHeaderLayout = (letter: string, y: number) => {
    headerYs.current.set(letter, y);
    updatePinnedLetter();
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
    updatePinnedLetter();
  };

  const handleClear = () => setQuery("");

  return (
    <View className="flex-1">
      <CurrencySearchField query={query} onChangeQuery={setQuery} />
      {intro && (
        <Text className="mx-space-5 mt-space-3 text-ink-500 text-caption">
          {intro}
        </Text>
      )}

      <View className="flex-1">
        <BottomSheetScrollView onScroll={handleScroll}>
          <View className="px-space-5">
            {searching ? (
              <CurrencyResults
                query={query}
                getCaption={getCaption}
                selectedCode={selectedCode}
                onSelect={onSelect}
                onClear={handleClear}
              />
            ) : (
              <>
                {header}
                {sections.map((section) => (
                  <CurrencySection
                    key={section.label}
                    label={section.label}
                    rows={section.rows}
                    selectedCode={selectedCode}
                    onSelect={onSelect}
                  />
                ))}
                {CURRENCY_GROUPS.map((group) => {
                  const currencies = group.currencies.filter(
                    (currency) => currency.code !== excludeCode,
                  );
                  if (currencies.length === 0) return null;
                  return (
                    <CurrencySection
                      key={group.letter}
                      label={group.letter}
                      rows={currencies.map((currency) => ({
                        currency,
                        caption: getCaption(currency),
                      }))}
                      selectedCode={selectedCode}
                      onSelect={onSelect}
                      onHeaderLayout={handleHeaderLayout}
                    />
                  );
                })}
              </>
            )}
          </View>
        </BottomSheetScrollView>

        {!searching && pinnedLetter && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute left-space-5 right-space-5 top-0"
          >
            <Text className={LETTER_HEADER_CLASS}>{pinnedLetter}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default function CurrencyPickerBottomSheet(
  props: CurrencyPickerBottomSheetProps,
) {
  const {
    visible,
    title,
    closeAccessibilityLabel,
    selectedCode,
    header,
    intro,
    sections,
    getCaption = getSymbol,
    excludeCode,
    onSelect,
    onClose,
    onAfterClose,
  } = props;

  const safeAreaInsets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const handleSelect = (currency: Currency) => {
    onSelect(currency);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onAfterClose={onAfterClose}
      title={title}
      showCloseButton
      closeAccessibilityLabel={closeAccessibilityLabel}
      snapPoints={[windowHeight - SHEET_TOP]}
      safeAreaInsets={safeAreaInsets}
    >
      <CurrencySheetContent
        selectedCode={selectedCode}
        header={header}
        intro={intro}
        sections={sections}
        getCaption={getCaption}
        excludeCode={excludeCode}
        onSelect={handleSelect}
      />
    </BottomSheet>
  );
}
