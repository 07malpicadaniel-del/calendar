export type Scene = "pajamas" | "zelda" | "pokemon" | "boots" | "makeup" | "parcel";

type Title = { title: string };

export type Gift = Title & (
  | { kind: "photo"; alt: string }
  | { kind: "note" | "voucher"; text: string }
  | { kind: "music"; text?: string; link?: string }
  | { kind: "gift"; text: string; scene: Scene }
  | { kind: "quiz"; questions: { prompt: string; answer: string }[] }
);

export type Calendar = {
  year: number;
  days: number;
  availableDays: number;
  serverNow: number;
  firstUnlock: number;
  nextUnlock: number | null;
};
