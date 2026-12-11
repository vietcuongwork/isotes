import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useRef } from "react";

import { renderQrPng } from "@/components/paymentQr/helpers/renderQrPng";
import { guardInFlight, shareImage } from "@/domain/shareImage";
import { Member } from "@/types/TExpense";

// Draws the member's code to a PNG in the cache and opens the share sheet.
// The member is fixed for the life of the full-size view that calls this
export default function useShareQr(member: Pick<Member, "id" | "paymentQr">) {
  const { id, paymentQr } = member;
  // Closing the view mid-way must not open the share sheet afterwards
  const cancelled = useRef(false);
  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);
  // made on the first tap and kept, so a second tap finds the pending one
  const guarded = useRef<(() => Promise<unknown>) | null>(null);

  return () => {
    guarded.current ??= guardInFlight(() =>
      shareImage({
        render: async () => {
          if (!paymentQr) throw new Error("no payment QR to share");
          return renderQrPng(paymentQr);
        },
        write: async (bytes) => {
          const file = new File(Paths.cache, `payment-qr-${id}.png`);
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
      }),
    );
    void guarded.current();
  };
}
