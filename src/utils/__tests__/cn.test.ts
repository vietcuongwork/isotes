import { cn } from "@/utils/cn";
import { borderRadius } from "@/themes/spacing";

// A custom radius tailwind-merge doesn't know keeps both classes, and CSS order
// picks the winner (rounded-pill lost to rounded-sm on the loading skeleton).
describe("cn with the theme's radius tokens", () => {
  it.each(Object.keys(borderRadius))(
    "a caller's rounded-%s replaces the default",
    (key) => {
      expect(cn("rounded-sm", `rounded-${key}`)).toBe(`rounded-${key}`);
    },
  );

  it("keeps a one-corner radius beside a full one", () => {
    expect(cn("rounded-pill", "rounded-t-sm")).toBe(
      "rounded-pill rounded-t-sm",
    );
  });
});
