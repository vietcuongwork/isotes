import { guardInFlight, shareImage } from "@/domain/shareImage";
import { type ShareCardModel } from "@/features/insights/shareCard/helpers/buildShareCard";
import { drawShareCard } from "@/features/insights/shareCard/helpers/drawShareCard";
import { useFonts, useImage } from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";
import { useFocusEffect } from "expo-router";
import * as Sharing from "expo-sharing";
import { useCallback, useEffect, useRef, useState } from "react";

const FONT_SOURCES = {
  "Fraunces-Regular": [require("@/assets/fonts/Fraunces_72pt-Regular.ttf")],
  "Fraunces-Medium": [require("@/assets/fonts/Fraunces_72pt-Medium.ttf")],
  "Outfit-Regular": [require("@/assets/fonts/Outfit-Regular.ttf")],
  "Outfit-Medium": [require("@/assets/fonts/Outfit-Medium.ttf")],
  "Outfit-SemiBold": [require("@/assets/fonts/Outfit-SemiBold.ttf")],
};

interface UseShareInsightsImageArgs {
  tripId: string;
  buildModel: () => ShareCardModel;
}

export function useShareInsightsImage(args: UseShareInsightsImageArgs) {
  const { tripId, buildModel } = args;
  const fonts = useFonts(FONT_SOURCES);
  const happy = useImage(require("@/assets/images/raven/raven-happy.webp"));
  const sleeping = useImage(
    require("@/assets/images/raven/raven-sleeping.webp"),
  );
  const [building, setBuilding] = useState(false);
  const [failed, setFailed] = useState(false);

  const currentAttempt = useRef({ cancelled: false });
  const unmounted = useRef(false);

  useFocusEffect(
    useCallback(
      () => () => {
        currentAttempt.current.cancelled = true;
      },
      [],
    ),
  );
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      currentAttempt.current.cancelled = true;
    };
  }, []);

  const latest = useRef({ fonts, happy, sleeping, tripId, buildModel });
  useEffect(() => {
    latest.current = { fonts, happy, sleeping, tripId, buildModel };
  });

  const guarded = useRef<(() => Promise<unknown>) | null>(null);
  const runShare = () => {
    guarded.current ??= guardInFlight(async () => {
      const attempt = { cancelled: false };
      currentAttempt.current = attempt;
      setBuilding(true);
      try {
        const result = await shareImage({
          render: async () => {
            const current = latest.current;
            if (!current.fonts || !current.happy || !current.sleeping) {
              throw new Error("share assets are not ready");
            }
            return drawShareCard({
              fonts: current.fonts,
              ravens: { happy: current.happy, sleeping: current.sleeping },
              model: current.buildModel(),
            });
          },
          write: async (bytes) => {
            const file = new File(
              Paths.cache,
              `insights-${latest.current.tripId}.png`,
            );
            file.create({ overwrite: true });
            file.write(bytes);
            return file.uri;
          },
          share: (uri) => {
            setBuilding(false);
            return Sharing.shareAsync(uri, {
              UTI: "public.png",
              mimeType: "image/png",
            });
          },
          isCancelled: () => attempt.cancelled,
        });
        if (result === "failed" && !attempt.cancelled) setFailed(true);
        return result;
      } finally {
        if (!unmounted.current) setBuilding(false);
      }
    });
    void guarded.current();
  };

  return {
    ready: Boolean(fonts && happy && sleeping),
    building,
    failed,
    share: runShare,
    dismissFailure: () => setFailed(false),
  };
}
