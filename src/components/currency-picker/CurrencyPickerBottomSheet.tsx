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

export interface CurrencyPickerRow {
  currency: Currency;
  caption: string;
}

export interface CurrencyPickerSection {
  label: string;
  rows: CurrencyPickerRow[];
}

export interface CurrencyPickerBottomSheetProps {
  visible: boolean;
  title: string;
  closeAccessibilityLabel: string;
  selectedCode: string;
  /** Drawn above the sections; search hides it. */
  header?: ReactNode;
  /** A line under the search field. */
  intro?: string;
  /** Fixed sections above the A to Z groups; search hides them. */
  sections: CurrencyPickerSection[];
  /** The caption of an A to Z or search row; the symbol when omitted. */
  getCaption?: (currency: Currency) => string;
  /** A currency left out of the A to Z groups, shown in a section instead. */
  excludeCode?: string;
  onSelect: (currency: Currency) => void;
  onClose: () => void;
  /** Runs once the sheet has finished closing. */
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
  /** Only the A to Z sections report their y, for the pinned letter. */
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

// The Sheet board's top edge sits 100 below the screen's top
const SHEET_TOP = 100;
const CURRENCY_GROUPS = groupCurrenciesByLetter(CURRENCY_OPTIONS);

const LETTER_HEADER_CLASS =
  "bg-card pb-space-1 pt-space-5 text-ink-500 text-micro";

// NOTE - no token for body without its line height, falling back to body's
// font and size: iOS draws single-line TextInput text low when lineHeight is
// set ([[Learn_react-native_textinput-lineheight-ios]])
const body = textStyle("body");
const searchTextStyle = {
  fontFamily: body.fontFamily,
  fontSize: body.fontSize,
};

const getSymbol = (currency: Currency) => currency.symbol;

function CurrencySection(props: CurrencySectionProps) {
  const { label, rows, selectedCode, onSelect, onHeaderLayout } = props;

  return (
    // The section starts with its header, so its y is the header's y in the list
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
    // mt-space-1: the header leaves 8 under the 44 X, so the field sits 12 (space-3) below it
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
        // NOTE - no token for the 44pt tap target, falling back to h-[44px] w-[44px]
        // -mr-space-3 eats into the field's 16 padding, as the board's -12 margin does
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
      {/* //NOTE - no token for the 44pt button height, falling back to h-[44px] */}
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

// Its own component so per-open state resets: the sheet unmounts its children while hidden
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

  // A query of only spaces still shows the chips and letters, as on the board
  const searching = query.trim() !== "";

  // An overlay, since stickyHeaderIndices can't reach the headers
  // why: [[Debug_sheet-sticky-header-indices]]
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

      {/* List, with the pinned letter placed against its top */}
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

        {/* Pinned letter, drawn over the list; the in-flow header carries the role */}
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
