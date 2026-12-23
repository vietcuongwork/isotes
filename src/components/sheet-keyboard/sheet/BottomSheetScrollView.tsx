import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  findNodeHandle,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  ScrollViewProps,
  TextInput,
  View,
} from "react-native";
import {
  KeyboardTransition,
  useOptionalKeyboardHost,
} from "../keyboard/KeyboardHost";
import { useSheet } from "./SheetContext";
import {
  followOffset,
  restoreOffset,
  revealOffset,
  ScrollSession,
  shouldDismissOverscroll,
  tapDismissesKeyboard,
  transitionProgress,
} from "./sheetMath";

export interface BottomSheetScrollViewProps extends ScrollViewProps {
  revealMargin?: number;
}

export function BottomSheetScrollView({
  revealMargin = 20,
  keyboardShouldPersistTaps = "handled",
  children,
  onScroll,
  onLayout,
  onContentSizeChange,
  onScrollEndDrag,
  ...rest
}: BottomSheetScrollViewProps) {
  const host = useOptionalKeyboardHost();
  const sheet = useSheet();
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  const metrics = useRef({ scrollY: 0, viewport: 0, content: 0 });
  const tap = useRef({
    x: 0,
    y: 0,
    target: null as number | null,
    scrolled: false,
  });
  const [coverInset, setCoverInset] = useState(0);
  const coverInsetNow = useRef(0);
  const cover = sheet ? sheet.coveredAt(coverInset) : 0;
  const safeBottom = sheet ? (host?.safeArea.bottom ?? 0) : 0;
  const session = useRef<ScrollSession | null>(null);

  const onTransitionStart = host?.onTransitionStart;
  const onSettled = host?.onSettled;
  const currentInset = host?.currentInset;
  const inset = host?.inset;

  const following = useRef<string | null>(null);
  const stopFollowing = useCallback(() => {
    if (following.current !== null) inset?.removeListener(following.current);
    following.current = null;
  }, [inset]);
  const scrollTo = useCallback(
    (y: number, transition?: KeyboardTransition) => {
      stopFollowing();
      if (session.current) session.current.auto = true;
      const p0 =
        transition && currentInset
          ? transitionProgress(currentInset(), transition.from, transition.to)
          : 1;
      if (!transition || !inset || p0 >= 1) {
        scrollRef.current?.scrollTo({ y, animated: true });
        return;
      }
      const y0 = metrics.current.scrollY;
      following.current = inset.addListener(({ value }) => {
        const p = transitionProgress(value, transition.from, transition.to);
        scrollRef.current?.scrollTo({
          y: followOffset(y0, y, p0, p),
          animated: false,
        });
        if (p >= 1) stopFollowing();
      });
    },
    [inset, currentInset, stopFollowing],
  );
  useEffect(() => stopFollowing, [stopFollowing]);

  const reveal = useCallback(
    (viewport?: number, transition?: KeyboardTransition) => {
      const focused = TextInput.State.currentlyFocusedInput();
      const content = contentRef.current;
      if (!focused || !content) return;
      focused.measureLayout(
        content,
        (_x, y, _w, h) => {
          const m = metrics.current;
          const offset = revealOffset({
            fieldY: y,
            fieldHeight: h,
            scrollY: m.scrollY,
            viewportHeight:
              viewport ??
              m.viewport - (sheet ? sheet.coveredAt(coverInsetNow.current) : 0),
            contentHeight: m.content,
            margin: revealMargin,
          });
          if (offset !== null) scrollTo(offset, transition);
        },
        () => {},
      );
    },
    [revealMargin, scrollTo, sheet],
  );

  useEffect(() => {
    if (!onTransitionStart || !onSettled || !currentInset) return;
    const covered = (at: number) => (sheet ? sheet.coveredAt(at) : 0);
    const applyCover = (at: number) => {
      coverInsetNow.current = at;
      setCoverInset(at);
    };
    const offStart = onTransitionStart((transition) => {
      const { from, to } = transition;
      const m = metrics.current;
      const visible =
        m.viewport -
        covered(from) +
        (sheet ? sheet.viewportDelta(from, to) : 0);
      if (to > 0 && !session.current)
        session.current = { baseline: m.scrollY, auto: false, manual: false };
      const closing = to === 0 && !TextInput.State.currentlyFocusedInput();
      if (covered(to) >= covered(coverInsetNow.current)) applyCover(to);
      const end = Math.max(0, m.content - visible);
      const target =
        closing && session.current
          ? restoreOffset(session.current, m.scrollY, end)
          : Math.min(m.scrollY, end);
      if (Math.abs(target - m.scrollY) > 1) scrollTo(target, transition);
      if (closing) session.current = null;
      else reveal(visible, transition);
    });
    const offSettled = onSettled(() => {
      stopFollowing();
      applyCover(currentInset());
      reveal();
    });
    return () => {
      offStart();
      offSettled();
    };
  }, [
    onTransitionStart,
    onSettled,
    currentInset,
    sheet,
    reveal,
    scrollTo,
    stopFollowing,
  ]);

  return (
    <ScrollView
      ref={scrollRef}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      keyboardDismissMode="none"
      automaticallyAdjustKeyboardInsets={false}
      automaticallyAdjustContentInsets={false}
      contentInsetAdjustmentBehavior="never"
      scrollEventThrottle={16}
      {...rest}
      contentInset={{
        ...rest.contentInset,
        bottom:
          (rest.contentInset?.bottom ?? 0) + Math.max(0, cover - safeBottom),
      }}
      scrollIndicatorInsets={{
        ...rest.scrollIndicatorInsets,
        bottom: (rest.scrollIndicatorInsets?.bottom ?? 0) + cover,
      }}
      scrollToOverflowEnabled
      onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        metrics.current.scrollY = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
      onLayout={(e) => {
        metrics.current.viewport = e.nativeEvent.layout.height;
        if (!host) reveal();
        onLayout?.(e);
      }}
      onContentSizeChange={(w, h) => {
        metrics.current.content = h - safeBottom;
        sheet?.reportContentHeight(h);
        onContentSizeChange?.(w, h);
      }}
      onScrollBeginDrag={(e) => {
        tap.current.scrolled = true;
        stopFollowing();
        if (session.current) session.current.manual = true;
        rest.onScrollBeginDrag?.(e);
      }}
      onScrollEndDrag={(e) => {
        const { contentOffset, velocity } = e.nativeEvent;
        if (sheet && shouldDismissOverscroll(contentOffset.y, velocity?.y ?? 0))
          sheet.pullDown();
        onScrollEndDrag?.(e);
      }}
    >
      <View
        ref={contentRef}
        collapsable={false}
        testID="keyboard-aware-content"
        style={safeBottom ? { paddingBottom: safeBottom } : undefined}
        onTouchStart={(e) => {
          const { pageX, pageY, target } = e.nativeEvent;
          tap.current = {
            x: pageX,
            y: pageY,
            target: typeof target === "number" ? target : null,
            scrolled: false,
          };
        }}
        onTouchEnd={(e) => {
          const t = tap.current;
          const moved = Math.hypot(
            e.nativeEvent.pageX - t.x,
            e.nativeEvent.pageY - t.y,
          );
          if (!host) return;
          requestAnimationFrame(() => {
            const focused = TextInput.State.currentlyFocusedInput();
            const dismiss = tapDismissesKeyboard({
              moved,
              scrolled: t.scrolled,
              persistAlways: keyboardShouldPersistTaps === "always",
              hasFocus: !!focused,
              targetTag: t.target,
              focusedTag: focused
                ? findNodeHandle(focused as unknown as View)
                : null,
            });
            if (dismiss) host.dismissKeyboard();
          });
        }}
      >
        {children}
      </View>
    </ScrollView>
  );
}
