import { roles } from "@/themes/typography";
import { borderRadius } from "@/themes/spacing";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

type AdditionalClassGroupIds = "text-role";

const twMerge = extendTailwindMerge<AdditionalClassGroupIds>({
  extend: {
    theme: { radius: Object.keys(borderRadius) },
    classGroups: {
      "text-role": [{ text: Object.keys(roles) }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
