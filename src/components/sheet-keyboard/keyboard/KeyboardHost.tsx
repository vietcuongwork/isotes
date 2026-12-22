import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Dimensions,
  Keyboard,
  KeyboardEvent,
  LayoutChangeEvent,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import {
  coveredBySystemKeyboard,
  KeyboardOwner,
  planTransition,
  Step,
} from "./keyboardInset";
import {
  HANDOFF_PT,
  KEYBOARD_EASING,
  leadIn,
  PAD_DURATION_MS,
  PAD_RELEASE_AT,
  RENDER_LATENCY_MS,
} from "./motion";
import { NumberPadKeyboard } from "./NumberPadKeyboard";
import type { NumberPadKey } from "./numberPadLogic";
import { EdgeInsets, useSafeAreaInsets } from "./safeArea";

export interface PadTarget {
  id: string;
  onKey: (key: NumberPadKey) => void;
  blur: () => void;
  decimalEnabled: boolean;
}

export interface KeyboardHostApi {
  inset: Animated.AnimatedAddition<number>;
  safeArea: EdgeInsets;
  claimPad: (target: PadTarget) => void;
  releasePad: (id: string) => void;
  notifyFocus: (options?: { deferredKeyboard?: boolean }) => void;
  onSettled: (listener: () => void) => () => void;
  onTransitionStart: (
    listener: (transition: KeyboardTransition) => void,
  ) => () => void;
  currentInset: () => number;
  dismissKeyboard: () => void;
  padUp: boolean;
  depth: number;
}

export interface KeyboardTransition {
  from: number;
  to: number;
}

type HostInternals = Omit<KeyboardHostApi, "safeArea" | "padUp" | "depth"> & {
  schedule: () => void;
};

const HostContext = createContext<KeyboardHostApi | null>(null);

interface StackEntry {
  depth: number;
  reschedule: () => void;
}
const hostStack: StackEntry[] = [];
const topHost = () =>
  hostStack.reduce<StackEntry | undefined>(
    (top, entry) => (!top || entry.depth >= top.depth ? entry : top),
    undefined,
  );

export function useKeyboardHost(): KeyboardHostApi {
  const api = useContext(HostContext);
  if (!api)
    throw new Error(
      "Render this inside a <KeyboardHost> (BottomSheet provides one).",
    );
  return api;
}

export function useOptionalKeyboardHost(): KeyboardHostApi | null {
  return useContext(HostContext);
}

export interface KeyboardHostProps {
  children: ReactNode;
  safeAreaInsets?: EdgeInsets;
}

export function KeyboardHost({ children, safeAreaInsets }: KeyboardHostProps) {
  const { insets: safeArea, probe } = useSafeAreaInsets(safeAreaInsets);

  const [systemTrack] = useState(() => new Animated.Value(0));
  const [padFloor] = useState(() => new Animated.Value(0));
  const [inset] = useState(() =>
    Animated.add(
      systemTrack,
      Animated.subtract(padFloor, systemTrack).interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolateLeft: "clamp",
        extrapolateRight: "extend",
      }),
    ),
  );
  const [padShown] = useState(() => new Animated.Value(0));
  const [padHeight, setPadHeight] = useState(0);
  const [padInteractive, setPadInteractive] = useState(false);
  const [decimalEnabled, setDecimalEnabled] = useState(true);

  const facts = useRef({
    pad: null as PadTarget | null,
    padHeight: 0,
    systemHeight: 0,
    hostBottomGap: 0,
    duration: null as number | null,
    eventAt: null as number | null,
  });
  const applied = useRef({
    system: 0,
    padHeight: 0,
    owner: "none" as KeyboardOwner,
    token: 0,
    settled: true,
  });
  const frame = useRef<number | null>(null);
  const alive = useRef(false);
  const listeners = useRef(new Set<() => void>());
  const startListeners = useRef(
    new Set<(transition: KeyboardTransition) => void>(),
  );
  const systemLeaving = useRef(false);
  const current = useRef({ system: 0, floor: 0 });
  const hostRef = useRef<View>(null);
  const parentHost = useContext(HostContext);
  const [depth] = useState(() => (parentHost ? parentHost.depth + 1 : 0));
  const stackEntry = useRef<StackEntry | null>(null);

  const [api] = useState<HostInternals>(() => {
    const notify = () => listeners.current.forEach((listener) => listener());
    const currentInset = () =>
      Math.max(current.current.system, current.current.floor);

    const flush = () => {
      frame.current = null;
      const f = facts.current;
      const isTop = topHost() === stackEntry.current;
      const wanted: KeyboardOwner = f.pad
        ? "pad"
        : isTop && TextInput.State.currentlyFocusedInput()
          ? "system"
          : "none";
      const duration =
        f.duration && f.duration > 0 ? f.duration : PAD_DURATION_MS;
      const eventAt = f.eventAt;
      f.duration = null;
      f.eventAt = null;

      const prev = applied.current;
      const holdPad =
        wanted === "pad" &&
        ((prev.owner === "system" && prev.system > 0) || systemLeaving.current);
      const owner: KeyboardOwner = holdPad ? "none" : wanted;
      const deferred = owner !== wanted;

      if (f.pad) setDecimalEnabled(f.pad.decimalEnabled);
      if (owner === "pad") setPadInteractive(true);

      const plan = planTransition(
        prev.owner,
        owner,
        f.padHeight,
        f.systemHeight,
      );
      if (
        prev.owner === owner &&
        prev.system === plan.system &&
        prev.padHeight === f.padHeight
      ) {
        if (prev.settled) notify();
        return;
      }
      const token = prev.token + 1;
      applied.current = {
        system: plan.system,
        padHeight: f.padHeight,
        owner,
        token,
        settled: false,
      };
      systemLeaving.current = deferred;
      const padMayStart = () => {
        systemLeaving.current = false;
        schedule();
      };

      const timing = (value: Animated.Value, toValue: number) =>
        Animated.timing(value, {
          toValue,
          duration,
          easing: KEYBOARD_EASING,
          useNativeDriver: false,
        });
      const steps: [Animated.Value, Step][] = [
        [padFloor, plan.padFloor],
        [padShown, plan.padShown],
      ];
      steps.forEach(([value, step]) => {
        if (step.mode === "now") value.setValue(step.to);
      });
      const transition = { from: currentInset(), to: plan.settledInset };
      if (transition.from !== transition.to)
        startListeners.current.forEach((listener) => listener(transition));

      const systemFrom = current.current.system;
      const leadMs =
        eventAt === null
          ? 0
          : Math.min(
              duration / 2,
              performance.now() - eventAt + RENDER_LATENCY_MS,
            );
      const lead = leadIn(KEYBOARD_EASING, leadMs / duration);
      if (leadMs > 0)
        systemTrack.setValue(
          systemFrom + (plan.system - systemFrom) * lead.start,
        );
      const animations = [
        Animated.timing(systemTrack, {
          toValue: plan.system,
          duration: duration - leadMs,
          easing: leadMs > 0 ? lead.easing : KEYBOARD_EASING,
          useNativeDriver: false,
        }),
      ];
      steps.forEach(([value, step]) => {
        if (step.mode === "animate") animations.push(timing(value, step.to));
      });
      const whenBelow = (
        value: Animated.Value,
        threshold: number,
        run: () => void,
      ) => {
        const id = value.addListener(({ value: now }) => {
          if (applied.current.token !== token) return value.removeListener(id);
          if (now > threshold) return;
          value.removeListener(id);
          run();
        });
      };
      if (deferred) whenBelow(systemTrack, HANDOFF_PT, padMayStart);
      if (plan.padShown.to === 0 && plan.padShown.mode === "animate") {
        whenBelow(padShown, PAD_RELEASE_AT, () => setPadInteractive(false));
      }
      Animated.parallel(animations, { stopTogether: false }).start(
        ({ finished }) => {
          if (!finished || applied.current.token !== token) return;
          applied.current.settled = true;
          steps.forEach(([value, step]) => {
            if (step.mode === "after") value.setValue(step.to);
          });
          if (owner !== "pad") setPadInteractive(false);
          if (deferred) padMayStart();
          else notify();
        },
      );
    };

    const schedule = () => {
      if (alive.current && frame.current === null)
        frame.current = requestAnimationFrame(flush);
    };

    return {
      inset,
      schedule,
      claimPad: (target) => {
        facts.current.pad = target;
        schedule();
      },
      releasePad: (id) => {
        if (facts.current.pad?.id !== id) return;
        facts.current.pad = null;
        schedule();
      },
      notifyFocus: (options) => {
        if (options?.deferredKeyboard) facts.current.systemHeight = 0;
        schedule();
      },
      onSettled: (listener) => {
        listeners.current.add(listener);
        return () => {
          listeners.current.delete(listener);
        };
      },
      onTransitionStart: (listener) => {
        startListeners.current.add(listener);
        return () => {
          startListeners.current.delete(listener);
        };
      },
      currentInset,
      dismissKeyboard: () =>
        facts.current.pad ? facts.current.pad.blur() : Keyboard.dismiss(),
    };
  });

  useEffect(() => {
    const subs = [
      systemTrack.addListener(({ value }) => (current.current.system = value)),
      padFloor.addListener(({ value }) => (current.current.floor = value)),
    ];
    return () => {
      systemTrack.removeListener(subs[0]);
      padFloor.removeListener(subs[1]);
    };
  }, [systemTrack, padFloor]);

  useEffect(() => {
    const entry: StackEntry = { depth, reschedule: api.schedule };
    stackEntry.current = entry;
    hostStack.push(entry);
    return () => {
      const index = hostStack.indexOf(entry);
      if (index !== -1) hostStack.splice(index, 1);
      topHost()?.reschedule();
    };
  }, [depth, api]);

  useEffect(() => {
    alive.current = true;
    const onFrame = (e: KeyboardEvent) => {
      const f = facts.current;
      f.systemHeight =
        e.endCoordinates.screenY > 0
          ? coveredBySystemKeyboard(
              Dimensions.get("screen").height,
              e.endCoordinates.screenY,
              f.hostBottomGap,
            )
          : 0;
      f.duration = e.duration;
      f.eventAt = performance.now();
      api.schedule();
    };
    const subs = [
      Keyboard.addListener("keyboardWillChangeFrame", onFrame),
      Keyboard.addListener("keyboardWillHide", onFrame),
    ];
    const metrics = Keyboard.metrics();
    if (Keyboard.isVisible() && metrics) {
      facts.current.systemHeight = coveredBySystemKeyboard(
        Dimensions.get("screen").height,
        metrics.screenY,
      );
      api.schedule();
    }
    return () => {
      alive.current = false;
      subs.forEach((s) => s.remove());
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [api]);

  const onHostLayout = () => {
    hostRef.current?.measureInWindow((_x, y, _w, h) => {
      facts.current.hostBottomGap = Math.max(
        0,
        Dimensions.get("screen").height - (y + h),
      );
    });
  };

  const onPadLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h === facts.current.padHeight) return;
    facts.current.padHeight = h;
    setPadHeight(h);
    if (facts.current.pad) api.schedule();
  };

  const onKey = useCallback(
    (key: NumberPadKey) => facts.current.pad?.onKey(key),
    [],
  );
  const onDone = useCallback(() => facts.current.pad?.blur(), []);

  const contextValue = useMemo<KeyboardHostApi>(
    () => ({ ...api, safeArea, padUp: padInteractive, depth }),
    [api, safeArea, padInteractive, depth],
  );

  const padBottom = padShown.interpolate({
    inputRange: [0, 1],
    outputRange: [padHeight > 0 ? -padHeight : -2000, 0],
  });

  return (
    <View ref={hostRef} style={styles.host} onLayout={onHostLayout}>
      <HostContext.Provider value={contextValue}>
        {children}
      </HostContext.Provider>
      <Animated.View
        testID="number-pad-dock"
        pointerEvents={padInteractive ? "auto" : "none"}
        accessibilityElementsHidden={!padInteractive}
        importantForAccessibility={
          padInteractive ? "auto" : "no-hide-descendants"
        }
        onTouchStart={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
        style={[styles.dock, { bottom: padBottom }]}
      >
        <View onLayout={onPadLayout}>
          <NumberPadKeyboard
            onKey={onKey}
            onDone={onDone}
            decimalEnabled={decimalEnabled}
            bottomInset={safeArea.bottom}
          />
        </View>
      </Animated.View>
      {probe}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  dock: { position: "absolute", left: 0, right: 0 },
});
