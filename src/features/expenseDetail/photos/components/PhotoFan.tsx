import PhotoCard from "@/features/expenseDetail/photos/components/PhotoCard";
import {
  FAN_BOX_HEIGHT,
  getFanLayout,
} from "@/features/expenseDetail/photos/helpers/photoLayout";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import { View } from "react-native";

interface PhotoFanProps {
  photos: ExpensePhoto[];
  pendingIds: string[];
  scale: number;
  onOpen: (index: number) => void;
}

const CARD_WIDTH = 148;
const CARD_HEIGHT = 188;
const CARD_TOP = 24;

// One, two or three cards fanned from a bottom pivot, scaled to fit the page
export default function PhotoFan({
  photos,
  pendingIds,
  scale,
  onOpen,
}: PhotoFanProps) {
  const cards = [
    ...photos.map((photo) => ({ kind: "photo" as const, photo })),
    ...pendingIds.map((id) => ({ kind: "saving" as const, id })),
  ].slice(0, 3);
  const layout = getFanLayout(cards.length, scale);

  return (
    // NOTE - no token for the 232pt fan box: h-[232px] scaled by the fit (derived from the card height and the tilt's lift)
    <View style={{ height: FAN_BOX_HEIGHT * scale }} className="w-full">
      {cards.map((card, i) => {
        const place = layout[i];
        return (
          <View
            key={card.kind === "photo" ? card.photo.id : card.id}
            style={{
              position: "absolute",
              left: "50%",
              top: CARD_TOP * scale,
              width: CARD_WIDTH * scale,
              height: CARD_HEIGHT * scale,
              marginLeft: (-CARD_WIDTH * scale) / 2,
              zIndex: place.z,
              transformOrigin: "50% 100%",
              transform: [
                { translateX: place.x },
                { rotate: `${place.rotate}deg` },
              ],
            }}
          >
            {/* The card keeps its 148x188 size and shrinks from the top-left */}
            <View
              style={{
                width: CARD_WIDTH,
                height: CARD_HEIGHT,
                transformOrigin: "0% 0%",
                transform: [{ scale }],
              }}
            >
              {card.kind === "photo" ? (
                <PhotoCard
                  fileName={card.photo.fileName}
                  state="photo"
                  label={`Photo ${i + 1} of ${photos.length}, opens it`}
                  onPress={() => onOpen(i)}
                />
              ) : (
                <PhotoCard state="saving" label="Saving photo" />
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}
