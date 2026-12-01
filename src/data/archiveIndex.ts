// The archive index: the years, disciplines and artists the filters offer.
// Every case study's years, discipline and artist must come from these lists
// (api/_shared.ts checks the same values on save).

// Fix: the index ran to 2027; it now ends at the current year (2026).
export const archiveYears = Array.from({ length: 10 }, (_, index) => 2017 + index);

export const archiveCategories = [
  "MUSIC",
  "FASHION",
  "LIVE",
  "VISUALS",
  "COLLABORATIONS",
  "EDITORIAL",
  "LECTURES",
];

export const archiveArtists = ["TRAVIS SCOTT", "DON TOLIVER", "JACKBOYS"];
