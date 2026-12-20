// p03 (the hero portrait) and p05 (a repeat of p04) are left out on purpose.
const files = import.meta.glob<string>(["@/assets/photos/*.jpg", "!**/p03.jpg", "!**/p05.jpg"], {
  eager: true,
  import: "default",
  query: "?url",
});

/** Captions in date order; the id is the file name in src/assets/photos. */
const CAPTIONS: ReadonlyArray<readonly [id: string, caption: string]> = [
  ["p01", "pink saree, shy smile. unfair."],
  ["p02", "purple and orange, hair in the wind"],
  ["p04", "that serious look. still cute."],
  ["p06", "even on a tiny screen you're the prettiest"],
  ["p07", "no colour needed"],
  ["p08", "my bangaram in blue"],
  ["p09", "two of you. lucky mirror."],
  ["p10", "hand on the hip. don't mess with her."],
  ["p11", "silk saree and that side glance"],
  ["p12", "tucking your hair, city lights behind you"],
  ["p13", "that look over the shoulder"],
  ["p14", "pink dress, sunny café"],
  ["p15", "cream saree, black beads, that glow"],
  ["p16", "you, a peacock feather and that smile"],
  ["p17", "little black dress"],
  ["p18", "sitting with the plants, looking away"],
  ["p19", "arms crossed, smiling like you know something"],
  ["p20", "those curls though"],
  ["p21", "bujji, this close up is illegal"],
  ["p22", "sunlight and you"],
];

export type Polaroid = { id: string; src: string; caption: string };

const srcOf = (id: string) => {
  const hit = Object.entries(files).find(([path]) => path.endsWith(`/${id}.jpg`));
  return hit ? hit[1] : "";
};

/** The 20 prints used by the polaroid reel, the pile and the memory game. */
export const POLAROIDS: readonly Polaroid[] = CAPTIONS.map(([id, caption]) => ({
  id,
  src: srcOf(id),
  caption,
}));
