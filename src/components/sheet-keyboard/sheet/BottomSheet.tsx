import { colors as tokens } from "@/themes/color";
import { boxShadow } from "@/themes/spacing";
import { roles, textStyle } from "@/themes/typography";
import { X } from "lucide-react-native";
import React, {
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AccessibilityActionEvent,
  AccessibilityInfo,
  Animated,
  GestureResponderEvent,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardHost, useKeyboardHost } from "../keyboard/KeyboardHost";
import { SHEET_CLOSE, SHEET_FADE, SHEET_OPEN } from "../keyboard/motion";
import { useReduceMotion } from "../keyboard/reduceMotion";
import type { EdgeInsets } from "../keyboard/safeArea";
import { SheetApi, SheetContext } from "./SheetContext";
import {
  chooseSnap,
  coveredAt,
  dragGeometry,
  MIN_VISIBLE_SCROLL,
  nextSegment,
  resolveSnapPoints,
  Segment,
  segmentValue,
  SheetGeometry,
  shouldDismissDrag,
  SnapPoint,
  viewportDelta,
} from "./sheetMath";

type CloseVariant = "x" | "done";
type TitleSize = "heading" | "title";

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  titleAccessibilityLabel?: string;
  snapPoints?: readonly SnapPoint[];
  initialSnap?: number;
  onSnapChange?: (index: number) => void;
  onAfterClose?: () => void;
  topGap?: number;
  closeOnBackdropPress?: boolean;
  showCloseButton?: boolean;
  closeAccessibilityLabel?: string;
  closeVariant?: CloseVariant;
  titleAccent?: string;
  titleSize?: TitleSize;
  safeAreaInsets?: EdgeInsets;
}

export function BottomSheet({
  visible,
  onClose,
  children,
  title,
  titleAccessibilityLabel,
  snapPoints,
  initialSnap = 0,
  onSnapChange,
  onAfterClose,
  topGap = 12,
  closeOnBackdropPress = true,
  showCloseButton = false,
  closeAccessibilityLabel = "Close",
  closeVariant = "x",
  titleAccent,
  titleSize = "heading",
  safeAreaInsets,
}: BottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [slide] = useState(() => new Animated.Value(windowHeight));
  const reduceMotion = useReduceMotion();
  const [appear] = useState(() => new Animated.Value(1));
  const headerRef = useRef<View>(null);
  const visibleRef = useRef(visible);
  const latest = useRef({ reduceMotion, onAfterClose });
  useLayoutEffect(() => {
    visibleRef.current = visible;
    latest.current = { reduceMotion, onAfterClose };
  });

  useEffect(() => {
    if (!visible || mounted) return;
    const focused = TextInput.State.currentlyFocusedInput();
    if (focused) TextInput.State.blurTextInput(focused);
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, [visible, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const fade = latest.current.reduceMotion;
    if (visible) {
      const focusTitle = ({ finished }: { finished: boolean }) => {
        if (finished && headerRef.current)
          AccessibilityInfo.sendAccessibilityEvent(headerRef.current, "focus");
      };
      if (fade) {
        slide.setValue(0);
        appear.setValue(0);
        Animated.timing(appear, {
          toValue: 1,
          ...SHEET_FADE,
          useNativeDriver: true,
        }).start(focusTitle);
      } else {
        appear.setValue(1);
        Animated.timing(slide, {
          toValue: 0,
          ...SHEET_OPEN,
          useNativeDriver: true,
        }).start((result) => {
          if (result.finished) slide.setValue(0);
          focusTitle(result);
        });
      }
      return;
    }
    Keyboard.dismiss();
    const closed = ({ finished }: { finished: boolean }) => {
      if (!finished) return;
      slide.setValue(windowHeight);
      appear.setValue(1);
      setMounted(false);
      requestAnimationFrame(() => latest.current.onAfterClose?.());
    };
    if (fade)
      Animated.timing(appear, {
        toValue: 0,
        ...SHEET_FADE,
        useNativeDriver: true,
      }).start(closed);
    else
      Animated.timing(slide, {
        toValue: windowHeight,
        ...SHEET_CLOSE,
        useNativeDriver: true,
      }).start(closed);
  }, [mounted, visible, slide, appear, windowHeight]);

  const snapBack = () => {
    if (latest.current.reduceMotion) slide.setValue(0);
    else
      Animated.spring(slide, {
        toValue: 0,
        bounciness: 0,
        speed: 18,
        useNativeDriver: true,
      }).start();
  };

  const requestClose = () => {
    onClose();
    requestAnimationFrame(() => {
      if (visibleRef.current) snapBack();
    });
  };

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={["portrait"]}
      onRequestClose={requestClose}
    >
      <KeyboardHost safeAreaInsets={safeAreaInsets}>
        <SheetLayout
          title={title}
          titleAccessibilityLabel={titleAccessibilityLabel}
          showCloseButton={showCloseButton}
          closeAccessibilityLabel={closeAccessibilityLabel}
          closeVariant={closeVariant}
          titleAccent={titleAccent}
          titleSize={titleSize}
          snapPoints={snapPoints}
          initialSnap={initialSnap}
          onSnapChange={onSnapChange}
          topGap={topGap}
          slide={slide}
          appear={appear}
          reduceMotion={reduceMotion}
          headerRef={headerRef}
          onBackdropPress={closeOnBackdropPress ? requestClose : undefined}
          onRequestClose={requestClose}
          onSnapBack={snapBack}
        >
          {children}
        </SheetLayout>
      </KeyboardHost>
    </Modal>
  );
}

interface SheetLayoutProps {
  title?: string;
  titleAccessibilityLabel?: string;
  showCloseButton: boolean;
  closeAccessibilityLabel: string;
  closeVariant: CloseVariant;
  titleAccent?: string;
  titleSize: TitleSize;
  snapPoints?: readonly SnapPoint[];
  initialSnap: number;
  onSnapChange?: (index: number) => void;
  topGap: number;
  slide: Animated.Value;
  appear: Animated.Value;
  reduceMotion: boolean;
  headerRef: RefObject<View | null>;
  onBackdropPress?: () => void;
  onRequestClose: () => void;
  onSnapBack: () => void;
  children: ReactNode;
}

function SheetLayout({
  title,
  titleAccessibilityLabel,
  showCloseButton,
  closeAccessibilityLabel,
  closeVariant,
  titleAccent,
  titleSize,
  snapPoints,
  initialSnap,
  onSnapChange,
  topGap,
  slide,
  appear,
  reduceMotion,
  headerRef,
  onBackdropPress,
  onRequestClose,
  onSnapBack,
  children,
}: SheetLayoutProps) {
  const {
    inset,
    safeArea,
    currentInset,
    onTransitionStart,
    onSettled,
    dismissKeyboard,
  } = useKeyboardHost();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = useRef(0);
  const drag = useRef({ y0: 0, lastY: 0, lastT: 0, vy: 0 });

  const room = Math.max(0, windowHeight - safeArea.top - topGap);

  const snaps = useMemo(
    () =>
      snapPoints?.length
        ? resolveSnapPoints(snapPoints, windowHeight, room)
        : null,
    [snapPoints, windowHeight, room],
  );
  const [snapIndex, setSnapIndex] = useState(() =>
    snaps ? Math.min(Math.max(0, initialSnap), snaps.length - 1) : 0,
  );
  const [snapHeight] = useState(
    () =>
      new Animated.Value(
        snaps ? snaps[Math.min(Math.max(0, initialSnap), snaps.length - 1)] : 0,
      ),
  );

  const [headerHeight, setHeaderHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const natural =
    headerHeight > 0 && contentHeight > 0
      ? headerHeight + contentHeight
      : Infinity;

  const preferredHeight = snaps ? snaps[snapIndex] : natural;
  const geometry = useMemo<SheetGeometry>(
    () => ({
      preferredHeight,
      room,
      safeBottom: safeArea.bottom,
      minAboveKeyboard: headerHeight + MIN_VISIBLE_SCROLL,
    }),
    [preferredHeight, room, safeArea.bottom, headerHeight],
  );

  const [slots] = useState(() => {
    const slot = () => ({
      from: new Animated.Value(0),
      raise: new Animated.Value(0),
      raiseSlope: new Animated.Value(0),
    });
    return { a: slot(), b: slot(), pick: new Animated.Value(0) };
  });
  const live = useRef<{ slot: "a" | "b"; segment: Segment | null }>({
    slot: "a",
    segment: null,
  });

  const raise = useMemo(() => {
    const map = (slot: typeof slots.a) =>
      Animated.add(
        slot.raise,
        Animated.multiply(slot.raiseSlope, Animated.subtract(inset, slot.from)),
      );
    return Animated.add(
      Animated.multiply(map(slots.a), Animated.subtract(1, slots.pick)),
      Animated.multiply(map(slots.b), slots.pick),
    );
  }, [inset, slots]);
  const surfaceHeight = useMemo(
    () => (snaps ? Animated.add(snapHeight, raise) : undefined),
    [snaps, snapHeight, raise],
  );
  const surfaceFloor = useMemo(() => {
    if (snaps || !Number.isFinite(natural)) return undefined;
    const raised = raise.interpolate({
      inputRange: [0, 0.01],
      outputRange: [0, 1],
      extrapolate: "clamp",
    });
    return Animated.multiply(
      Animated.add(Math.min(natural, room), raise),
      raised,
    );
  }, [snaps, natural, room, raise]);

  useEffect(() => {
    const show = (segment: Segment) => {
      const next = live.current.slot === "a" ? "b" : "a";
      const slot = slots[next];
      const slope = ([start, end]: [number, number]) =>
        segment.to === segment.from
          ? 0
          : (end - start) / (segment.to - segment.from);
      slot.from.setValue(segment.from);
      slot.raise.setValue(segment.raise[0]);
      slot.raiseSlope.setValue(slope(segment.raise));
      slots.pick.setValue(next === "b" ? 1 : 0);
      live.current = { slot: next, segment };
    };
    const now = currentInset();
    show(nextSegment(null, now, now, geometry));
    const handingOff = (to: number) =>
      to === 0 && !!TextInput.State.currentlyFocusedInput();
    const offStart = onTransitionStart(({ from, to }) =>
      show(
        nextSegment(live.current.segment, from, to, geometry, handingOff(to)),
      ),
    );
    const offSettled = onSettled(() => {
      const held =
        live.current.segment && segmentValue(live.current.segment, 0) > 0;
      if (
        held &&
        currentInset() === 0 &&
        !TextInput.State.currentlyFocusedInput()
      )
        show(nextSegment(null, 0, 0, geometry));
    });
    return () => {
      offStart();
      offSettled();
    };
  }, [currentInset, onTransitionStart, onSettled, geometry, slots]);

  const settleOn = useCallback(
    (index: number, velocity = 0) => {
      if (!snaps) return;
      const settled = () => {
        if (index !== snapIndex) {
          setSnapIndex(index);
          onSnapChange?.(index);
        }
      };
      if (reduceMotion) {
        snapHeight.setValue(snaps[index]);
        slide.setValue(0);
        settled();
        return;
      }
      Animated.parallel([
        Animated.spring(snapHeight, {
          toValue: snaps[index],
          velocity: -velocity * 1000,
          bounciness: 0,
          speed: 16,
          useNativeDriver: false,
        }),
        Animated.spring(slide, {
          toValue: 0,
          bounciness: 0,
          speed: 16,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) settled();
      });
    },
    [snaps, snapHeight, slide, snapIndex, onSnapChange, reduceMotion],
  );

  const sheetApi = useMemo<SheetApi>(
    () => ({
      pullDown: () =>
        snaps && snapIndex > 0 ? settleOn(snapIndex - 1) : onRequestClose(),
      viewportDelta: (from, to) => viewportDelta(from, to, geometry),
      coveredAt: (inset) => coveredAt(inset, geometry),
      reportContentHeight: (h) => setContentHeight(Math.round(h)),
    }),
    [onRequestClose, geometry, snaps, snapIndex, settleOn],
  );
  const backdropOpacity = useMemo(
    () =>
      Animated.multiply(
        slide.interpolate({
          inputRange: [0, Math.max(1, windowHeight * 0.6)],
          outputRange: [1, 0],
          extrapolate: "clamp",
        }),
        appear,
      ),
    [slide, appear, windowHeight],
  );

  const adjustable = !!snaps && snaps.length > 1;
  const closeButton = showCloseButton && !!title;
  const doneButton = closeButton && closeVariant === "done";
  const largeTitle = titleSize === "title";
  const closeTop =
    TITLE_ROW_TOP + (largeTitle ? TITLE_LINE.title : TITLE_LINE.heading) / 2;
  const closeKeyboardOrSheet = () =>
    TextInput.State.currentlyFocusedInput()
      ? dismissKeyboard()
      : onRequestClose();
  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    const action = e.nativeEvent.actionName;
    if (action === "increment" && snaps)
      settleOn(Math.min(snapIndex + 1, snaps.length - 1));
    else if (action === "decrement" && snaps)
      settleOn(Math.max(snapIndex - 1, 0));
    else if (action === "activate") closeKeyboardOrSheet();
  };

  const onResponderGrant = (e: GestureResponderEvent) => {
    const { pageY, timestamp } = e.nativeEvent;
    drag.current = { y0: pageY, lastY: pageY, lastT: timestamp, vy: 0 };
  };
  const onResponderMove = (e: GestureResponderEvent) => {
    const { pageY, timestamp } = e.nativeEvent;
    const d = drag.current;
    const dt = timestamp - d.lastT;
    if (dt > 0) d.vy = 0.7 * ((pageY - d.lastY) / dt) + 0.3 * d.vy;
    d.lastY = pageY;
    d.lastT = timestamp;
    if (snaps) {
      const g = dragGeometry(snaps[snapIndex], pageY - d.y0, snaps);
      snapHeight.setValue(g.height);
      slide.setValue(g.translate);
    } else {
      slide.setValue(Math.max(0, pageY - d.y0));
    }
  };
  const onResponderRelease = (e: GestureResponderEvent) => {
    const dy = e.nativeEvent.pageY - drag.current.y0;
    if (Math.abs(dy) < 6) dismissKeyboard();
    if (snaps) {
      const target = chooseSnap(snaps[snapIndex] - dy, drag.current.vy, snaps);
      if (target === "close") onRequestClose();
      else settleOn(target, drag.current.vy);
      return;
    }
    if (shouldDismissDrag(dy, drag.current.vy, sheetHeight.current))
      onRequestClose();
    else onSnapBack();
  };
  const onResponderTerminate = () =>
    snaps ? settleOn(snapIndex) : onSnapBack();

  return (
    <View style={styles.fill}>
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <Pressable
          style={styles.fill}
          onPress={onBackdropPress}
          disabled={!onBackdropPress}
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
        />
      </Animated.View>

      <View pointerEvents="box-none" style={styles.anchor}>
        <Animated.View
          testID="sheet-motion"
          style={{ opacity: appear, transform: [{ translateY: slide }] }}
        >
          <Animated.View
            testID="sheet-surface"
            accessibilityViewIsModal
            onAccessibilityEscape={closeKeyboardOrSheet}
            onLayout={(e) => {
              sheetHeight.current = Math.round(e.nativeEvent.layout.height);
            }}
            style={[
              styles.surface,
              {
                height: surfaceHeight,
                minHeight: surfaceFloor,
                maxHeight: room,
              },
            ]}
          >
            <View
              ref={headerRef}
              testID="sheet-handle"
              accessible
              accessibilityRole={adjustable ? "adjustable" : "button"}
              accessibilityLabel={
                titleAccessibilityLabel ??
                (title
                  ? titleAccent
                    ? `${title} ${titleAccent}`
                    : title
                  : "Sheet")
              }
              accessibilityHint={
                adjustable
                  ? "Swipe up or down to resize. Double-tap to close the keyboard or the sheet."
                  : "Double-tap to close the keyboard or the sheet."
              }
              accessibilityValue={
                adjustable && snaps
                  ? { text: `Height ${snapIndex + 1} of ${snaps.length}` }
                  : undefined
              }
              accessibilityActions={
                adjustable
                  ? [
                      { name: "increment", label: "Expand" },
                      { name: "decrement", label: "Collapse" },
                      { name: "activate", label: "Close" },
                    ]
                  : [{ name: "activate", label: "Close" }]
              }
              onAccessibilityAction={onAccessibilityAction}
              style={styles.header}
              onLayout={(e) =>
                setHeaderHeight(Math.round(e.nativeEvent.layout.height))
              }
              onStartShouldSetResponder={() => true}
              onResponderGrant={onResponderGrant}
              onResponderMove={onResponderMove}
              onResponderRelease={onResponderRelease}
              onResponderTerminate={onResponderTerminate}
              onResponderTerminationRequest={() => false}
            >
              <View style={styles.grabber} />
              {title ? (
                <Text
                  accessibilityRole="header"
                  style={[
                    styles.title,
                    largeTitle && styles.titleLarge,
                    closeButton && styles.titleBesideClose,
                    doneButton && styles.titleBesideDone,
                  ]}
                >
                  {title}
                  {titleAccent ? (
                    <Text style={styles.titleAccent}> {titleAccent}</Text>
                  ) : null}
                </Text>
              ) : null}
            </View>
            {doneButton ? (
              <Pressable
                testID="sheet-close"
                accessibilityRole="button"
                accessibilityLabel="Done"
                onPress={onRequestClose}
                style={[styles.done, { top: closeTop - DONE_HEIGHT / 2 }]}
              >
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
            ) : closeButton ? (
              <Pressable
                testID="sheet-close"
                accessibilityRole="button"
                accessibilityLabel={closeAccessibilityLabel}
                hitSlop={12}
                onPress={onRequestClose}
                style={[styles.close, { top: closeTop - CLOSE_CIRCLE / 2 }]}
              >
                <X size={CLOSE_ICON} color={tokens.ink[900]} />
              </Pressable>
            ) : null}
            <SheetContext.Provider value={sheetApi}>
              {children}
            </SheetContext.Provider>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const CLOSE_ICON = 20;
const CLOSE_CIRCLE = 44;
const DONE_HEIGHT = 44;
const DONE_RESERVE = 64;
const TITLE_ROW_TOP = 12 + 4 + 10;
const TITLE_LINE = {
  heading: roles.heading.line,
  title: roles.title.line,
} as const;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: tokens.scrim,
  },
  anchor: { position: "absolute", left: 0, right: 0, bottom: 0 },
  surface: {
    backgroundColor: tokens.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    boxShadow: boxShadow.lifted,
    overflow: "hidden",
  },
  header: {
    alignItems: "center",
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 10,
    backgroundColor: tokens.ink[200],
  },
  title: {
    ...textStyle("heading"),
    alignSelf: "stretch",
    marginBottom: 16,
    color: tokens.ink[900],
  },
  titleLarge: textStyle("title"),
  titleAccent: { color: tokens.ink[400] },
  titleBesideClose: { paddingRight: CLOSE_CIRCLE + 12 },
  titleBesideDone: { paddingRight: DONE_RESERVE },
  done: {
    position: "absolute",
    right: 8,
    height: DONE_HEIGHT,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  doneText: { ...textStyle("amount"), color: tokens.ink[900] },
  close: {
    position: "absolute",
    right: 20,
    width: CLOSE_CIRCLE,
    height: CLOSE_CIRCLE,
    borderRadius: CLOSE_CIRCLE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tokens.ink[100],
  },
});
