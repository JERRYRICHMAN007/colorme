import { DEFAULT_DESIGN, type Design, type Photos, type StoryText } from "../builder/BuiltJournal";
import { prettyDate, coupleNames, type OrderDetails, type OrderKind } from "@/lib/orders";

/** Turn an order's details into the design used by the journal page renderer. */
export function orderDesign(kind: OrderKind, d: OrderDetails): Design {
  return {
    ...DEFAULT_DESIGN,
    theme: d.theme,
    kind: kind === "couple" ? "couple" : "me",
    title: d.title,
    ownerName: kind === "couple" ? d.hisName : d.name,
    partnerName: kind === "couple" ? d.herName : "",
    word: d.word,
    dedication: "",
    year: d.year,
    dated: d.dated,
    startMonth: d.startMonth,
    style: d.style,
    useSamples: false,
    sameForAll: true,
  };
}

/** The customer's own words for the story page. Empty fields are left out. */
export function orderStory(kind: OrderKind, d: OrderDetails): StoryText {
  const blocks =
    kind === "couple"
      ? [
          { title: "How we met", text: d.howWeMet },
          { title: "Our story", text: d.about },
          { title: "Our goals together", text: d.goals },
          { title: "Favourite memories", text: d.memories },
          { title: d.anniversary ? `Our anniversary · ${prettyDate(d.anniversary)}` : "", text: d.favourites },
        ]
      : [
          { title: "About me", text: d.about },
          { title: "Experiences that shaped me", text: d.experiences },
          { title: `My goals for ${d.dated ? d.year : "this year"}`, text: d.goals },
          { title: "Memories to keep", text: d.memories },
          { title: d.birthday ? `My birthday · ${prettyDate(d.birthday, false)}` : "Things I love", text: d.favourites },
        ];
  return {
    heading: kind === "couple" ? (coupleNames(d) ? "Our love story" : "Our story") : "About me",
    blocks: blocks.filter((b) => b.text.trim()).slice(0, 4).map((b) => ({ title: b.title || "Things we love", text: b.text.trim() })),
  };
}

/**
 * Place photos: the cover uses the first "both of us" photo for couples (else the first photo);
 * the 12 months cycle through all photos in the order the customer arranged them.
 */
export function orderPhotos(list: { src: string | null; person?: string | null }[]): Photos {
  const srcs = list.map((p) => p.src);
  const usable = srcs.filter((s): s is string => !!s);
  if (!usable.length) return { cover: null, months: Array(12).fill(null) };
  const coverIdx = Math.max(0, list.findIndex((p) => p.person === "both" && p.src));
  const cover = list[coverIdx]?.src || usable[0];
  return { cover, months: Array.from({ length: 12 }, (_, k) => usable[k % usable.length]) };
}
