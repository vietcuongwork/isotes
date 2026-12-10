import { qrCopy } from "../qrCopy";

describe("qrCopy", () => {
  const linh = qrCopy({ name: "Linh", isOwner: false });
  const owner = qrCopy({ name: "You", isOwner: true });

  it("words another member's strings with their name", () => {
    expect(linh).toMatchObject({
      title: "Linh's QR",
      addSub: "So others can pay Linh",
      tileSub: "Scan or save it to pay Linh",
      tileLabel: "Linh's payment QR, open full size",
      sheetLabel: "Payment QR for Linh",
      notFound:
        "No QR in this photo. A screenshot of the QR screen in Linh's banking app works best.",
      removed: "Removed Linh's QR",
    });
    expect(linh.checkSub("add")).toBe(
      "Check it's Linh's before you save. Everyone on this trip can see it.",
    );
  });

  it("words the owner's strings as you", () => {
    expect(owner).toMatchObject({
      title: "Your QR",
      addSub: "So others can pay you",
      tileSub: "Show it when someone pays you",
      tileLabel: "Your payment QR, open full size",
      sheetLabel: "Payment QR for you",
      notFound:
        "No QR in this photo. A screenshot of the QR screen in your banking app works best.",
      removed: "Removed your QR",
    });
    expect(owner.checkSub("add")).toBe(
      "Check it's yours before you save. Everyone on this trip can see it.",
    );
  });

  it("says what a replace overwrites", () => {
    expect(linh.checkSub("replace")).toBe(
      "This replaces the QR saved for Linh. Everyone on this trip can see it.",
    );
    expect(owner.checkSub("replace")).toBe(
      "This replaces the QR saved for you. Everyone on this trip can see it.",
    );
  });
});
