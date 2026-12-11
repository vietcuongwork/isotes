import { Member } from "@/types/TExpense";

// Every string the flow shows, so owner wording lives in one place
export function qrCopy(member: Pick<Member, "name" | "isOwner">) {
  const { name, isOwner } = member;
  const whose = isOwner ? "Your" : `${name}'s`;
  const them = isOwner ? "you" : name;
  const their = isOwner ? "your" : `${name}'s`;
  return {
    title: `${whose} QR`,
    addSub: `So others can pay ${them}`,
    tileSub: isOwner
      ? "Show it when someone pays you"
      : `Scan or save it to pay ${name}`,
    tileLabel: `${whose} payment QR, open full size`,
    sheetLabel: `Payment QR for ${them}`,
    checkSub: (mode: "add" | "replace") =>
      mode === "replace"
        ? `This replaces the QR saved for ${them}. Everyone on this trip can see it.`
        : `Check it's ${isOwner ? "yours" : their} before you save. Everyone on this trip can see it.`,
    notFound: `No QR in this photo. A screenshot of the QR screen in ${their} banking app works best.`,
    removed: `Removed ${their} QR`,
  };
}
