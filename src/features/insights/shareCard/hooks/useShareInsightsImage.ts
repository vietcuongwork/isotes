import { type ShareCardModel } from "@/features/insights/shareCard/helpers/buildShareCard";
import { drawShareCard } from "@/features/insights/shareCard/helpers/drawShareCard";
import {
  guardInFlight,
  shareInsightsImage,
} from "@/features/insights/shareCard/helpers/shareInsightsImage";
import { useFonts, useImage } from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useMemo, useRef, useState } from "react";

// One family per font file, so the weight never depends on a file's own metadata
const FONT_SOURCES = {
  "Fraunces-Regular": [require("@/assets/fonts/Fraunces_72pt-Regular.ttf")],
  "Fraunces-Medium": [require("@/assets/fonts/Fraunces_72pt-Medium.ttf")],
  "Outfit-Regular": [require("@/assets/fonts/Outfit-Regular.ttf")],
  "Outfit-Medium": [require("@/assets/fonts/Outfit-Medium.ttf")],
  "Outfit-SemiBold": [require("@/assets/fonts/Outfit-SemiBold.ttf")],
};

// Temporary seam for the second-tap check, removed in the acceptance task
const DEV_SHARE_DELAY_MS = 0;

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

  const cancelled = useRef(false);
  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);

  // The guard lives in a ref-held closure, so the pending flag survives renders
  const latest = useRef({ fonts, happy, sleeping, tripId, buildModel });
  useEffect(() => {
    latest.current = { fonts, happy, sleeping, tripId, buildModel };
  });

  const share = useMemo(
    () =>
      guardInFlight(async () => {
        setBuilding(true);
        try {
          const result = await shareInsightsImage({
            render: async () => {
              const current = latest.current;
              if (!current.fonts || !current.happy || !current.sleeping) {
                throw new Error("share assets are not ready");
              }
              if (__DEV__ && DEV_SHARE_DELAY_MS > 0) {
                await new Promise((resolve) =>
                  setTimeout(resolve, DEV_SHARE_DELAY_MS),
                );
              }
              if (__DEV__) console.info("[share] render");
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
            share: (uri) =>
              Sharing.shareAsync(uri, {
                UTI: "public.png",
                mimeType: "image/png",
              }),
            isCancelled: () => cancelled.current,
          });
          if (result === "failed" && !cancelled.current) setFailed(true);
          return result;
        } finally {
          if (!cancelled.current) setBuilding(false);
        }
      }),
    [],
  );

  return {
    ready: Boolean(fonts && happy && sleeping),
    building,
    failed,
    share: () => {
      void share();
    },
    dismissFailure: () => setFailed(false),
  };
}
