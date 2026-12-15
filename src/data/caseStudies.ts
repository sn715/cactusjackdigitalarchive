// Case studies shown in the archive. A case study with `steps` gets an Explore
// button and opens the detail view; one without steps sits on its tile as a
// labelled, filterable entry until its content is written.
//
// Text: wrap words in *asterisks* for italics (album and film titles).
// Links: add a `url` to any source or Learn-it item and it becomes a link.
// Inside paragraphs and notes, write [link text](https://…) to show only the text.

/** `note` follows the label directly, so it starts with its own punctuation. */
export type Link = { label: string; url?: string; note?: string };

export type CaseStep = {
  title: string;
  /** The "→ how to …" lesson this step teaches. */
  lesson: string;
  paragraphs: string[];
  /** Keys into the case study's `sources`, shown as the citation for the step. */
  cite: string[];
  learn: Link[];
  /** Images for this step, top to bottom in the left-hand gallery. */
  images: string[];
};

export type CaseStudy = {
  id: string;
  /** Archive tile this case study sits on (see tileLayouts in App.tsx). */
  tileId: string;
  title: string;
  kind: string;
  /** Shown as "Film · 2023"; several years read "2019 / 2025". */
  years: number[];
  /** Must be one of the index's disciplines. */
  discipline: string;
  /** Every discipline it belongs to (filters match any); defaults to
   *  [discipline]. */
  disciplines?: string[];
  /** "front" (default): a featured tile in the front layer, with a copy in
   *  its first year's layer. "year": only in its first year's layer. */
  placement?: "front" | "year";
  /** One of the index's artists, or "" (community entries may have none). */
  artist: string;
  cover?: string;
  /** Cover width ÷ height. The archive tile takes this shape so the cover
   *  shows whole; update it when the cover image changes. */
  coverAspect?: number;
  steps?: CaseStep[];
  sources?: Record<string, Link>;
  /** Order of the closing Sources list. */
  sourceList?: string[];
  /** A community entry added through the site (stored in Vercel Blob, not
   *  this file). These show in the Community view, in their first year. */
  remote?: boolean;
  /** Who added a community entry. */
  contributor?: { name: string; url?: string };
  updatedAt?: string;
};

import { sheetCaseStudies } from "./sheetCaseStudies";

// Each case study's images live in public/assets/case-studies/<id>/, named
// 00-cover and then NN-<step>, so a re-export can overwrite them in place.
const asset = (study: string, file: string) =>
  `/assets/case-studies/${study}/${file}`;

export const caseStudies: CaseStudy[] = [
  {
    id: "circus-maximus",
    tileId: "23",
    title: "Circus Maximus",
    kind: "Film",
    years: [2023],
    discipline: "VISUALS",
    artist: "TRAVIS SCOTT",
    cover: asset("circus-maximus", "00-cover.png"),
    coverAspect: 750 / 942,
    steps: [
      {
        title: "Inspiration",
        lesson: "How to gather inspiration for a film",
        paragraphs: [
          "The film is named after Rome's ancient Circus Maximus, a huge chariot-racing arena once used for large public spectacles. It works as the visual companion to *Utopia*, and its structure has been compared to Beyoncé's *Lemonade*. Scott brought the name full circle by celebrating the album with a show and livestream at the real Circus Maximus in Rome.",
        ],
        cite: ["complex", "nme"],
        learn: [
          {
            label: "StudioBinder: How to Make a Film Mood Board",
            url: "https://www.studiobinder.com/blog/how-to-make-a-film-mood-board/",
            note: ". It covers gathering materials, building a world and planning cinematography.",
          },
          { label: "StudioBinder: Film Lookbooks", url: "https://www.studiobinder.com/blog/film-lookbook/" },
        ],
        images: [asset("circus-maximus", "01-inspiration.png")],
      },
      {
        title: "Content and Story",
        lesson: "How to write a story",
        paragraphs: [
          "The 75-minute film mixes music videos with concert footage of *Utopia* songs performed at the Amphitheatre of Pompeii. Between them, Travis Scott and Rick Rubin talk about how Scott is feeling. Harmony Korine directed those conversation segments, which tie the film together.",
        ],
        cite: ["wikipedia"],
        learn: [
          {
            label: "Pixar in a Box: The Art of Storytelling (Khan Academy, free)",
            url: "https://www.khanacademy.org/computing/pixar/storytelling",
            note: ". Its lessons cover character, structure, visual language, filmmaking grammar and storyboarding. ([No Film School](https://nofilmschool.com/2017/02/pixar-training-next-generation-storytellers-pixar-box))",
          },
        ],
        images: [asset("circus-maximus", "02-content-and-story.png")],
      },
      {
        title: "Collaborative Directors",
        lesson: "How to direct",
        paragraphs: [
          "Circus Maximus was Scott's directorial debut, but he didn't make it alone. He brought in a group of acclaimed filmmakers to direct their own segments: Gaspar Noé, Nicolas Winding Refn, Harmony Korine, Valdimar Jóhannsson, Andrew Dosunmu, CANADA and Kahlil Joseph.",
        ],
        cite: ["wikiwand"],
        learn: [
          { label: "StudioBinder: What Does a Director Do?", url: "https://studiobinder.com/blog/what-does-a-director-do" },
          { label: "StudioBinder: How to Direct Actors (23 directors explain)", url: "https://www.studiobinder.com/blog/how-to-direct-actors-for-film/" },
        ],
        images: [asset("circus-maximus", "03-collaborative-directors.png")],
      },
      {
        title: "Global Locations",
        lesson: "How to produce a film",
        paragraphs: [
          "The film was shot across several countries. Its poster listed Denmark, France, Iceland, Nigeria and Italy, with a different filmmaker for each location. Several production companies worked on it, including Cactus Jack Films, byNWR, CANADA and EDGLRD.",
        ],
        cite: ["avclub", "sevenValleys"],
        learn: [
          { label: "StudioBinder: What Does a Producer Do?", url: "https://www.studiobinder.com/blog/what-does-a-producer-do" },
          { label: "StudioBinder: Producer vs. Director", url: "https://www.studiobinder.com/blog/producer-vs-director" },
        ],
        images: [asset("circus-maximus", "04-global-locations.png")],
      },
      {
        title: "Rollout and Distribution",
        lesson: "How to distribute a film",
        paragraphs: [
          "Circus Maximus opened in about 200 AMC theaters across the U.S. on July 27, 2023, one day before *Utopia* came out. Screenings sold out in seconds, and thousands more were added. Scott showed up at some screenings and hid merch in some theaters for fans to find.",
          "On August 7, the night of his Rome show, the film went up on Apple Music. After about a week as an Apple Music exclusive, it moved to YouTube on August 15. Scott then named his *Utopia* tour after the film.",
          "One lesson worth noting: the film was first promoted as an A24 release, but A24 said it had no part in making or distributing it.",
        ],
        cite: ["avclub", "complex", "purebreak", "hiphopnmore", "rollingStone", "musicDaily"],
        learn: [
          { label: "OpenLearn: The Business of Film (free course)", url: "https://www.open.edu/openlearn/mod/oucontent/view.php?id=68362&section=1" },
          { label: "Film Courage: How to Distribute an Independent Movie (video)", url: "https://classcentral.com/course/youtube-how-to-distribute-an-independent-movie-143930" },
          {
            label: "The Distribution Playbook",
            note: ", a free guide from Seed&Spark and Kinema. (Yahoo)",
          },
        ],
        images: [asset("circus-maximus", "05-rollout-and-distribution.png")],
      },
    ],
    sources: {
      wikipedia: { label: "Wikipedia: Circus Maximus (film)", url: "https://en.wikipedia.org/wiki/Circus_Maximus_(film)" },
      wikiwand: { label: "Wikiwand", url: "https://wikiwand.com/en/articles/Circus_Maximus_(film)" },
      avclub: { label: "AV Club", url: "https://avclub.com/surprise-travis-scott-is-releasing-a-movie-this-week-1850676699" },
      complex: { label: "Complex", url: "https://www.complex.com/music/a/backwoodsaltar/travis-scotts-circus-maximus-film-watch-now" },
      nme: { label: "NME", url: "https://www.nme.com/news/music/travis-scotts-utopia-debuts-with-second-biggest-streaming-numbers-of-2023-3480115" },
      sevenValleys: { label: "Seven Valleys Borough", url: "https://sevenvalleysborough.com/movie/857451/circus-maximus" },
      purebreak: { label: "Purebreak", url: "https://www.purebreak.com/news/travis-scott-rejoint-par-kanye-west-sur-scene/265040" },
      hiphopnmore: { label: "HipHop-N-More", url: "https://hiphop-n-more.com/2023/08/travis-scott-releases-circus-maximus-film-youtube-watch" },
      rollingStone: { label: "Rolling Stone via Yahoo", url: "https://ca.news.yahoo.com/travis-scott-awakens-utopia-circus-161133789.html" },
      musicDaily: { label: "Music Daily", url: "https://musicdaily.com/?p=39296" },
    },
    sourceList: ["wikipedia", "avclub", "complex", "rollingStone", "hiphopnmore", "nme"],
  },
  {
    id: "af100",
    tileId: "08",
    title: "Nike Air Force 1 Low “AF100”",
    kind: "Sneaker",
    years: [2017],
    discipline: "FASHION",
    artist: "TRAVIS SCOTT",
    cover: asset("af100", "00-cover.png"),
    coverAspect: 1,
    steps: [
      {
        title: "Concept and Inspiration",
        lesson: "How to develop a sneaker concept",
        paragraphs: [
          "For the Air Force 1’s 35th anniversary, Nike invited creatives from around the world to reinterpret the shoe’s signature white-on-white colorway. Scott worked on his pair with Nike Senior Creative Director Al Baik. Scott wanted the shoe to capture the atmosphere of his live shows, so the team took the classic details “on a trip.” He said he approached it the way he makes an album, so it would tell a story about him. It was part of a five-person collection. The other AF100 designers were Virgil Abloh, ACRONYM, Don C and Kareem “Biggs” Burke.",
        ],
        cite: ["end", "stadiumGoods"],
        learn: [
          {
            label: "Maker’s Row: How to Design Footwear",
            url: "https://makersrow.com/blog/how-to-design-a-shoe/",
            note: ". Footwear design professor Marcell Mrsan walks through the process.",
          },
        ],
        images: [asset("af100", "01-concept-and-inspiration.png")],
      },
      {
        title: "Design Details",
        lesson: "How to sketch and spec a shoe",
        paragraphs: [
          "The canvas upper has multicolor reflective details, removable Swoosh logos and upside-down Nike Air branding on the heel. It came with three Velcro versions of the Swoosh, so wearers could mix and match the logo to suit their mood. The custom patches are based on his label artwork, and the lace dubraé is shaped like Travis’s grill. Other details include a Velcro stash pocket inside the tongue and a gum outsole.",
          "One lesson worth noting: every detail is something the wearer can customize or discover. That makes the shoe interactive, much like his shows.",
        ],
        cite: ["end"],
        learn: [
          {
            label: "The Design Sketchbook: Footwear sketching tutorials",
            url: "https://www.thedesignsketchbook.com/tag/footwear-design-tutorial",
            note: ". It covers sketching from the last silhouette up to the Swoosh.",
          },
          { label: "Techpacker: How to Create a Tech Pack for Footwear", url: "https://techpacker.com/blog/design/how-to-create-a-tech-pack-for-footwear/" },
          {
            label: "Shoemakers Academy: Shoe Specification Drawings",
            url: "https://shoemakersacademy.com/?p=3650",
            note: ". A spec should include lateral, medial and heel views, along with swatches and notes.",
          },
        ],
        images: [asset("af100", "02-design-details.png")],
      },
      {
        title: "Creating the Shoe",
        lesson: "How sneakers are made",
        paragraphs: [
          "The shoe started from an existing silhouette: Bruce Kilgore’s Air Force 1. Collaborators change materials, branding and accessories, but the sole tooling stays the same. That route is far cheaper than building a new shoe from scratch.",
        ],
        cite: ["stadiumGoodsProduct"],
        learn: [
          {
            label: "Shoemakers Academy: Shoe Making Process",
            url: "https://shoemakersacademy.com/shoe-making-process/",
            note: ". It covers each factory step, including cutting, stitching, lasting and sole attachment.",
          },
          {
            label: "Hypebeast: Designing a Sneaker From Scratch with Jon Tang",
            url: "https://hypebeast.com/2016/8/john-tang-fronteer-how-to-design-a-sneaker",
            note: ". It follows the path from sketching to a factory-ready tech pack.",
          },
        ],
        images: [asset("af100", "03-creating-the-shoe.png")],
      },
      {
        title: "Rollout and Drop",
        lesson: "How to drop a shoe",
        paragraphs: [
          "Debut: The shoe first released at ComplexCon as part of Nike’s AF100 collection, followed by a wider release in early December 2017.",
          "Retail: It sold at select Nike Sportswear retailers and on Nike.com for $150.",
          "Result: The pair sold out within minutes, and its online price doubled days later.",
          "Follow-up: A sail version followed in 2018.",
          "Not to be confused with: The 2026 “Ice Blue” Air Force 1 (JF7727-400) is a separate release.",
        ],
        cite: ["soleRetriever"],
        learn: [
          { label: "Shopify: Limited Drops", url: "https://www.shopify.com/blog/limited-drops" },
          { label: "Queue-it: Product Drop Strategy in 14 Steps", url: "https://queue-it.com/blog/product-drop-strategy/" },
        ],
        images: [asset("af100", "04-rollout-and-drop.png")],
      },
    ],
    sources: {
      stockx: { label: "StockX", url: "https://stockx.com/news/travis-scott-x-nike-air-force-1-low-af100/" },
      end: { label: "END.", url: "https://www.endclothing.com/row/features/nike-af-100-air-force-1-low-travis-scott" },
      hotNewHipHop: { label: "HotNewHipHop", url: "https://hotnewhiphop.com/102937-travis-scotts-nike-air-force-1-collab-official-images-and-release-details-news" },
      sneakerFiles: { label: "Sneaker Files", url: "https://www.sneakerfiles.com/nike-air-force-1-low-travis-scott-release-date/" },
      xxl: { label: "XXL", url: "https://www.xxlmag.com/travis-scott-and-nike-to-release-a-new-air-force-1-sneaker/" },
      stadiumGoods: { label: "Stadium Goods", url: "https://www.stadiumgoods.com/en-us/shopping/air-force-1-low-travis-scott-white-13158176" },
      stadiumGoodsProduct: { label: "Stadium Goods", url: "https://stadiumgoods.com/products/air-force-1-low-travis-scott-white-011948" },
      kickAvenue: { label: "Kick Avenue", url: "https://www.kickavenue.com/sneakers/nike/nike-air-force-1-low-travis-scott-af100-aq4211-100-ka/672" },
      soleRetriever: { label: "Sole Retriever" },
    },
    sourceList: ["stockx", "end", "hotNewHipHop", "sneakerFiles", "xxl", "stadiumGoods", "kickAvenue"],
  },
  {
    id: "highest-in-the-room",
    tileId: "10",
    title: "“Highest in the Room”",
    kind: "Music Video",
    years: [2019],
    discipline: "VISUALS",
    artist: "TRAVIS SCOTT",
    cover: asset("highest-in-the-room", "00-cover.png"),
    coverAspect: 672 / 373,
    steps: [
      {
        title: "Concept",
        lesson: "How to turn a song into a visual idea",
        paragraphs: [
          "The video opens with him on top of a towering skyscraper in a futuristic city, so he’s literally the highest in the room.",
          "One lesson worth noting: the concept takes the song’s title literally and builds a whole world around it. That’s one of the simplest ways to come up with a music video idea.",
        ],
        cite: ["songfacts"],
        learn: [
          {
            label: "StudioBinder: Music Video Treatments",
            url: "https://www.studiobinder.com/blog/music-video-treatment/",
            note: ". It breaks down a real director’s treatment.",
          },
          {
            label: "Robin Piree: How to Write a Music Video Treatment",
            url: "https://robinpiree.com/blog/how-to-write-music-video-treatment",
            note: ". The guide describes a treatment as a music video’s equivalent of a film script.",
          },
        ],
        images: [asset("highest-in-the-room", "01-concept.png")],
      },
      {
        title: "Visual Story",
        lesson: "How to plan shots to the music",
        paragraphs: [
          "The rapper takes a surreal trip through a dark, cloudy world that mirrors the moody feel of the song. He passes a group of frozen hypebeasts and is put through what looks like torture by several colorfully masked men.",
        ],
        cite: ["rollingStoneIndia", "uproxx"],
        learn: [
          {
            label: "StudioBinder: Music Video Script Template",
            url: "https://www.studiobinder.com/templates/av-scripts/music-video-script-template/",
            note: ". The steps are to hone the idea, transcribe the lyrics, plan visuals, mark timing and share.",
          },
          { label: "StudioBinder: How to Make a Music Video Storyboard", url: "https://www.studiobinder.com/blog/how-to-make-a-music-video-storyboard" },
        ],
        images: [asset("highest-in-the-room", "02-visual-story.png")],
      },
      {
        title: "Co-Directing",
        lesson: "How to direct a music video",
        paragraphs: [
          "The video was directed by Dave Meyers and Travis Scott and produced by Nathan Scherrer, Randy Donaldson and Sam Lecca. It was a repeat partnership. Meyers and Scott had also co-directed “SICKO MODE” in 2018.",
          "One lesson worth noting: the artist keeps creative control, and an experienced director handles the technical execution. Once a collaboration works, it’s worth repeating.",
        ],
        cite: ["wikipedia", "imvdb"],
        learn: [
          {
            label: "Robin Piree: How to Make a Music Video, Step by Step",
            url: "https://robinpiree.com/blog/how-to-make-a-music-video",
            note: ". It covers the client brief, the treatment, pre-production and the shoot itself.",
          },
        ],
        images: [asset("highest-in-the-room", "03-co-directing.png")],
      },
      {
        title: "Production and Post",
        lesson: "How to shoot and edit a music video",
        paragraphs: [],
        cite: [],
        learn: [
          {
            label: "StudioBinder: How to Film and Edit a Music Video",
            url: "https://www.studiobinder.com/blog/how-to-film-and-edit-a-music-video/",
            note: ". It covers treatments, shot lists and editing.",
          },
          {
            label: "StudioBinder: How to Write and Prep a Music Video",
            url: "https://www.studiobinder.com/blog/how-to-shoot-a-music-video-with-free-music-video-script-template",
            note: ". It covers location scouting, shot lists, storyboards and call sheets.",
          },
        ],
        images: [asset("highest-in-the-room", "04-production-and-post.png")],
      },
      {
        title: "Rollout and Release",
        lesson: "How to release a music video",
        paragraphs: [
          "Teasing: The song first appeared in Kylie Jenner’s “Kybrows” commercial on April 29, 2019. Scott debuted it at Rolling Loud Miami that May and played part of it at an August 31 concert.",
          "Announcement: On September 30, he posted three cover images, a pre-order link and the caption “See u on the 4th.”",
          "Release: The video went up on YouTube on October 3, 2019, and the single came out October 4 on Epic. It was also sold on 7-inch vinyl, cassette and CD.",
          "Result: It debuted at No. 1 on the Billboard Hot 100. It was Scott’s second No. 1 after “Sicko Mode” and his first to debut at the top.",
          "Extension: A remix with Rosalía and Lil Baby followed on December 27, 2019. Lil Baby’s verse had been planned for the original but was cut. The remix opens the *JackBoys* compilation, which came out the same day.",
        ],
        cite: ["wikipedia"],
        learn: [
          {
            label: "YouTube for Artists: Pre-Release Strategy",
            url: "https://artists.youtube/resources/pre-release-strategy/",
            note: ". It covers Premieres, Shorts teasers and trailers.",
          },
          { label: "YouTube for Artists: Release Day Strategy", url: "https://artists.youtube/resources/release-day-strategy/" },
        ],
        images: [asset("highest-in-the-room", "05-rollout-and-release.png")],
      },
    ],
    sources: {
      wikipedia: { label: "Wikipedia: Highest in the Room", url: "https://en.wikipedia.org/wiki/Highest_in_the_Room" },
      songfacts: { label: "Songfacts", url: "https://www.songfacts.com/facts/travis-scott/highest-in-the-room" },
      rollingStoneIndia: { label: "Rolling Stone India", url: "https://rollingstoneindia.com/watch-travis-scott-take-surreal-trip-new-highest-room-video/amp" },
      uproxx: { label: "Uproxx", url: "https://uproxx.com/music/travis-scott-highest-in-the-room-video" },
      imvdb: { label: "IMVDb", url: "https://imvdb.com/n/travis-scott/videography-by-position/dir" },
    },
  },
  {
    id: "cactus-jack-dior",
    tileId: "18",
    title: "Cactus Jack Dior",
    kind: "Fashion",
    years: [2021, 2022],
    discipline: "FASHION",
    artist: "TRAVIS SCOTT",
    cover: asset("cactus-jack-dior", "00-cover.png"),
    coverAspect: 2000 / 2500,
    steps: [
      {
        title: "Collaboration",
        lesson: "How to co-design with a brand",
        paragraphs: [
          "It would have been Dior's first collaboration with a musician. Dior called it the brainchild of Kim Jones, Travis Scott and Christian Dior. Scott added his own touch by reimagining the Dior logo with hand-drawn graphics, used as prints and embroidery.",
        ],
        cite: ["fader", "vMagazine", "metal"],
        learn: [
          {
            label: "impact.com: Introduction to Influencer Partnerships",
            url: "https://impact.com/pxa/courses/introduction-to-influencer-partnerships/",
            note: ". It's a free course on how influencer partnerships work.",
          },
        ],
        images: [asset("cactus-jack-dior", "01-collaboration.png")],
      },
      {
        title: "Design",
        lesson: "How to design a collection",
        paragraphs: [
          "The collection played on the \"Paris/Texas\" contrast, since Texas is Scott's home state. The first three things on the mood board were Cactus, Texas and Mo. City. Dior's Toile de Jouy print became a \"Toile de Cactus\" with desert scenes. Track pants got couture details, and washed T-shirts that looked like tour merch were hand-painted and embroidered.",
        ],
        cite: ["grazia", "essence", "metal", "whitewall"],
        learn: [
          {
            label: "Coursera: MoMA's Fashion as Design",
            url: "https://www.coursera.org/learn/fashion",
            note: ". You can take MoMA's courses on Coursera free with a Coursera account. The $49 certificate is optional.",
          },
        ],
        images: [asset("cactus-jack-dior", "02-design.png")],
      },
      {
        title: "The Show",
        lesson: "How to stage a runway show",
        paragraphs: [
          "Set designer Es Devlin built the set at the Hôtel National des Invalides in Paris, and it took three weeks. It started from Kim Jones' first sketch, a row of cacti turning into roses. The giant roses stood for Christian Dior's childhood garden in Normandy. The show seated 500 guests and was the first major celebrity fashion moment in Paris since Covid-19. It was streamed live, and some unreleased Travis Scott music played during the show. Four hand-painted shirts were auctioned for charity, with proceeds funding scholarships for young creatives.",
        ],
        cite: ["wallpaper", "hero", "essence", "modernNotoriety", "vMagazine"],
        learn: [
          {
            label: "Wallpaper*: Es Devlin creates Texan landscape for Dior",
            url: "https://www.wallpaper.com/fashion/dior-ss-2022-menswear-es-devlin-show-set",
            note: ", a set-design case study.",
          },
        ],
        images: [asset("cactus-jack-dior", "03-the-show.png")],
      },
      {
        title: "Accessories",
        lesson: "How to design accessories",
        paragraphs: [
          "Kim Jones worked with Dior's high jewelry designer, Victoire de Castellane, for the first time. She made a cactus necklace set with precious gems for the show. Milliner Stephen Jones made a hat that's a cross between a French bob and an American beanie, instead of ten-gallon cowboy hats. Cactus brooches and cactus imagery ran through the whole collection.",
        ],
        cite: ["whitewall", "fashionNetwork", "hypebeast"],
        learn: [
          {
            label: "Great Learning: Jewellery Design & Making Essentials",
            url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/jewellery-design-making-essentials",
            note: ". It covers sketching, materials, form and proportion, and how a beginner develops a piece into a product. The content is free, but the certificate costs extra.",
          },
          {
            label: "UAL: Introduction to Jewellery Design Online",
            url: "https://www.arts.ac.uk/subjects/accessories-footwear-and-jewellery/short-courses/jewellery/introduction-to-jewellery-design-online-short-course-csm",
            note: ". It's a paid course that takes you from first ideas to a hand-drawn jewelry collection.",
          },
        ],
        images: [asset("cactus-jack-dior", "04-accessories.png")],
      },
    ],
    sources: {
      fader: { label: "The FADER", url: "https://www.thefader.com/2021/12/28/dior-postpones-travis-scott-collaboration-indefinitely" },
      vMagazine: { label: "V Magazine", url: "https://vmagazine.com/?p=223065" },
      metal: { label: "METAL", url: "https://metalmagazine.eu/post/dior-men-summer-2022" },
      grazia: { label: "Grazia", url: "https://graziamagazine.com/articles/kim-jones-collaborated-with-travis-scott-for-dior-mens-spring-summer-22-collection/" },
      essence: { label: "Essence", url: "https://www.essence.com/fashion/dior-travis-scott-pfw" },
      whitewall: { label: "Whitewall", url: "https://whitewall.art/?p=88990" },
      wallpaper: { label: "Wallpaper*", url: "https://www.wallpaper.com/fashion/dior-ss-2022-menswear-es-devlin-show-set" },
      hero: { label: "HERO", url: "https://hero-magazine.com/shows/dior-ss22" },
      modernNotoriety: { label: "Modern Notoriety", url: "https://www.modernnotoriety.com/?p=277544" },
      fashionNetwork: { label: "FashionNetwork", url: "https://us.fashionnetwork.com/news/Lone-star-state-dior-men,1314200.html" },
      hypebeast: { label: "Hypebeast", url: "https://hypebeast.com/2021/6/dior-travis-scott-cactus-jack-summer-2022-kim-jones-details" },
    },
  },
  {
    id: "travis-scott-meal",
    tileId: "22",
    title: "Travis Scott Meal",
    kind: "McDonald's",
    years: [2020],
    discipline: "COLLABORATIONS",
    artist: "TRAVIS SCOTT",
    cover: asset("travis-scott-meal", "00-cover.png"),
    coverAspect: 738 / 414,
    steps: [
      {
        title: "Concept",
        lesson: "How to pitch an authentic brand partnership",
        paragraphs: [
          "The meal was Scott's own go-to order: a Quarter Pounder with cheese and bacon, medium fries with barbecue sauce, and a Sprite. It cost $6 and was scheduled to run through Oct. 4. There was no new menu item. The meal combined existing items, with BBQ sauce instead of ketchup for the fries.",
        ],
        cite: ["ibTimes", "usaToday", "takeout"],
        learn: [
          {
            label: "upGrad: Building Successful Celebrity Partnerships",
            url: "https://www.upgrad.com/free-courses/digital-marketing/building-successful-celebrity-partnerships-and-campaigns-free-course",
            note: ". It's a free 2-hour course on planning, running and improving brand campaigns with celebrities.",
          },
        ],
        images: [asset("travis-scott-meal", "01-concept.png")],
      },
      {
        title: "Merch",
        lesson: "How to design merch",
        paragraphs: [
          "The merch sold only on shop.travisscott.com. It nodded to vintage McDonald's campaigns and ran from T-shirts and hoodies to cut-and-sew garments and collectibles. There were more than 50 items, including $48 T-shirts, $88–98 hoodies, $65 action figures and a life-sized chicken nugget pillow. Scott and the Cactus Jack team also designed uniforms for McDonald's crew.",
        ],
        cite: ["mcdonalds", "ibTimes"],
        learn: [
          { label: "Canva: The Content Creator's Guide to Making the Best Merch", url: "https://www.canva.com/learn/how-to-make-merch/" },
          { label: "Printful: How to Create Band Merch", url: "https://printful.com/blog/how-to-create-band-merch" },
        ],
        images: [asset("travis-scott-meal", "02-merch.png")],
      },
      {
        title: "Campaign",
        lesson: "How to make an ad campaign",
        paragraphs: [
          "The national TV ad gave the Travis Scott action figure from his 2015 album *Rodeo* its first update, and Scott scored the ad himself. The score included a tweaked version of McDonald's \"ba-da-ba-ba-bah\" jingle. Later, McDonald's ran a \"Cactus Jack Sweepstakes\" giving away five handcrafted action figures.",
        ],
        cite: ["theSource", "businessInsider", "foxNews"],
        learn: [{ label: "Coursera: Influencer Marketing Strategy (Rutgers)", url: "https://coursera.org/learn/influencer-marketing-strategy" }],
        images: [asset("travis-scott-meal", "03-campaign.png")],
      },
      {
        title: "Results",
        lesson: "How to measure a campaign",
        paragraphs: [
          "About a week in, some restaurants ran short of Quarter Pounder beef, bacon, slivered onions and lettuce. Starting Sept. 22, the $6 meal was available only through the McDonald's app. McDonald's U.S. same-store sales went from an 8.7% drop in Q2 to a 4.6% gain in Q3, partly because of the meal.",
          "One lesson worth noting: Forbes estimated Scott earned at least $5 million from the endorsement and $15 million from merch, thanks to merch rights he negotiated for himself.",
        ],
        cite: ["usaToday", "takeout"],
        learn: [
          {
            label: "Coursera: Google's Assess for Success: Marketing Analytics and Measurement",
            url: "https://www.coursera.org/learn/assess-for-success",
            note: ". It teaches what makes a marketing campaign successful and how to check results against your goals.",
          },
        ],
        images: [asset("travis-scott-meal", "04-results.png")],
      },
    ],
    sources: {
      ibTimes: { label: "IBTimes", url: "https://ibtimes.com/travis-scotts-mcdonalds-inspired-clothing-accessory-line-sale-after-combo-launch-3042751" },
      usaToday: { label: "USA Today via Yahoo", url: "https://ca.news.yahoo.com/mcdonalds-travis-scott-meal-proves-011806619.html" },
      takeout: { label: "The Takeout", url: "https://thetakeout.com/mcdonald-s-travis-scott-meal-leads-to-burger-shortages-1845091392" },
      mcdonalds: { label: "McDonald's", url: "https://corporate.mcdonalds.com/corpmcd/en-us/our-stories/article/ourstories.travis-scott-launch.html" },
      theSource: { label: "The Source", url: "https://thesource.com/?p=577174" },
      businessInsider: { label: "Business Insider", url: "https://www.businessinsider.nl/travis-scott-debuts-mcdonalds-cactus-jack-merch-including-48-t-shirts-a-90-mcnugget-body-pillow-and-250-denim-shorts/" },
      foxNews: { label: "Fox News", url: "https://www.foxnews.com/food-drink/mcdonalds-rare-travis-scott-action-figures-sweepstakes.amp" },
    },
  },
  {
    id: "air-jordan-4-cactus-jack",
    tileId: "20",
    title: "Air Jordan 4 “Cactus Jack”",
    kind: "Sneakers",
    years: [2018],
    discipline: "FASHION",
    artist: "TRAVIS SCOTT",
    cover: asset("air-jordan-4-cactus-jack", "00-cover.png"),
    coverAspect: 1280 / 1920,
    steps: [
      {
        title: "Design",
        lesson: "How to design a sneaker",
        paragraphs: [
          "It was Scott's first collaboration with Jordan Brand, inspired by the defunct Houston Oilers football team. He said he always thought the Oilers had \"the freshest jerseys.\" The upper is University Blue suede with black accents, a Varsity Red lining, and a speckled black heel tab with a red Cactus Jack logo for his label. It was his first shoe to replace the Nike Air or Jumpman logo on the heel tab with Cactus Jack branding.",
        ],
        cite: ["stadiumGoods", "abc13", "soleSupplier"],
        learn: [
          {
            label: "Shoemakers Academy: Free Online Shoe School",
            url: "https://shoemakersacademy.com/free-online-shoe-school/",
            note: ". It's a free, self-paced series of articles that goes from shoe design basics to materials.",
          },
          {
            label: "UAL: Shoe Design for Beginners Online",
            url: "https://www.arts.ac.uk/subjects/accessories-footwear-and-jewellery/short-courses/footwear/shoe-design-for-beginners-online-short-course",
            note: ". This one is paid (£610).",
          },
        ],
        images: [asset("air-jordan-4-cactus-jack", "01-design.png")],
      },
      {
        title: "Release",
        lesson: "How a limited drop works",
        paragraphs: [
          "It released June 9, 2018, for $225. House of Heat estimated only about 13,000 to 15,000 pairs. That's a blog estimate, not a Nike figure. Scott and Jordan Brand threw a block party in downtown Houston at Root Memorial Square Park to launch it. Fans played carnival games for prizes and lined up for early access to the shoe. At the party, Scott teased what was next by wearing an unreleased olive pair and a purple pair.",
        ],
        cite: ["sneakerNews", "houseOfHeat", "houstonPress", "niceKicks", "complex"],
        learn: [
          {
            label: "Shopify: Limited Drops",
            url: "https://www.shopify.com/blog/limited-drops",
            note: ". It explains how drops use urgency and scarcity, and how brand collaborations build hype for free.",
          },
          {
            label: "Queue-it: What Is a Product Drop?",
            url: "https://queue-it.com/blog/product-drop/",
            note: ". It gives limited sneaker colorways and one-off brand collabs as examples, and includes a free checklist for running a drop.",
          },
        ],
        images: [asset("air-jordan-4-cactus-jack", "02-release.png")],
      },
    ],
    sources: {
      stadiumGoods: { label: "Stadium Goods", url: "https://www.stadiumgoods.com/blogs/news/5-year-anniversary-travis-scott-air-jordan-4-cactus-jack" },
      abc13: { label: "ABC13", url: "https://abc13.com/travis-scott-hosts-block-party-ahead-of-shoe-release/3579156/" },
      soleSupplier: { label: "The Sole Supplier", url: "https://thesolesupplier.co.uk/release-dates/nike/air-jordan-4/travis-scott-x-jordan-4-cactus-jack-308497-406/" },
      sneakerNews: { label: "Sneaker News", url: "https://sneakernews.com/?p=768130" },
      houseOfHeat: { label: "House of Heat", url: "https://houseofheat.co/jordan/detailed-look-travis-scott-x-air-jordan-4-houston-oilers" },
      houstonPress: { label: "Houston Press", url: "https://www.houstonpress.com/music/travis-scott-launches-new-shoes-with-fan-event-in-houston-10555690" },
      niceKicks: { label: "Nice Kicks", url: "https://nicekicks.com/?p=776078" },
      complex: { label: "Complex", url: "https://www.complex.com/sneakers/a/cmplxvictor-deng/travis-scott-air-jordan-4-olive" },
    },
  },
  {
    id: "cactus-jack-records",
    tileId: "27",
    title: "Cactus Jack Records",
    kind: "Label",
    years: [2017],
    discipline: "MUSIC",
    artist: "TRAVIS SCOTT",
    cover: asset("cactus-jack-records", "00-cover.png"),
    coverAspect: 1,
    steps: [
      {
        title: "Founding Idea",
        lesson: "How to start a label",
        paragraphs: [
          "Travis Scott founded it on January 10, 2017. It's a record label and music publishing company based in Houston. He announced it in a Numéro interview. He said he wasn't doing it for financial control over his own music. He wanted to help other artists and launch new names. His line was \"I want to do for them what happened to me, but better.\" \"Better\" meant not lying to artists about release dates or about video and album budgets.",
        ],
        cite: ["hypebeast"],
        learn: [
          {
            label: "Coursera: Berklee Music Business Specialization",
            url: "https://coursera.org/specializations/music-business",
            note: ". It has four courses: Music Business Foundations, Building Your Career in Music, Copyright Law, and Creativity and Entrepreneurship. You can enroll for free.",
          },
        ],
        images: [asset("cactus-jack-records", "01-founding-idea.png")],
      },
      {
        title: "Signing Talent",
        lesson: "How to scout and develop artists",
        paragraphs: [
          "Sheck Wes signed in February 2018. Don Toliver signed that August. Both broke out after appearing on *Astroworld*. SoFaygo signed in February 2021, around the time his song \"Knock Knock\" started to take off.",
        ],
        cite: [],
        learn: [
          {
            label: "Berklee: What Does an A&R Representative Do?",
            url: "https://www.berklee.edu/careers/roles/ar-representative",
            note: ". A&R reps spend most of their time listening to music, going to clubs, watching social media and tracking buzz to find new artists.",
          },
          { label: "Soundcharts: What Is A&R?", url: "https://soundcharts.com/blog/what-does-ar-mean-in-music" },
        ],
        images: [asset("cactus-jack-records", "02-signing-talent.png")],
      },
      {
        title: "Deal Structure",
        lesson: "How label deals work",
        paragraphs: [
          "Each artist is signed jointly with a major label. Scott is with Epic, Sheck Wes with GOOD and Interscope, and Don Toliver with Atlantic. DJ Chase B is with Columbia. Producer WondaGurl signed a worldwide publishing deal with Cactus Jack Publishing and Sony/ATV.",
        ],
        cite: [],
        learn: [
          { label: "Coursera: Recording Agreements Demystified (Music Business Foundations lecture)", url: "https://www.coursera.org/lecture/music-business-foundations/recording-agreements-demystified-FfIQ5" },
          {
            label: "Berklee Online: Music Business 101 syllabus",
            url: "https://online.berklee.edu/courses/music-business-101",
            note: ". The course is paid, but the syllabus is free to read. It lists the main deal types: royalties, advances, 360 deals, production deals, label deals and joint venture deals.",
          },
        ],
        images: [asset("cactus-jack-records", "03-deal-structure.png")],
      },
    ],
    sources: {
      wikipedia: { label: "Wikipedia: Cactus Jack Records", url: "https://en.wikipedia.org/wiki/Cactus_Jack_Records" },
      hypebeast: { label: "Hypebeast: Cactus Jack Records launch", url: "https://hypebeast.com/2017/3/travis-scott-cactus-jack-records" },
    },
  },
  {
    id: "jackboys",
    tileId: "29",
    title: "JACKBOYS",
    kind: "Compilation Albums",
    years: [2019, 2025],
    discipline: "MUSIC",
    artist: "JACKBOYS",
    cover: asset("jackboys", "00-cover.png"),
    coverAspect: 1,
    steps: [
      {
        title: "Concept",
        lesson: "How to launch a collective",
        paragraphs: [
          "The label's artists together are called the hip-hop group JackBoys. The first album has seven songs from Scott, Sheck Wes, Don Toliver and Chase B, with guests including Young Thug, Offset and Quavo. It runs 21 minutes. Six of the seven songs made the Hot 100. The one that missed was \"JACKBOYS,\" a 47-second interlude.",
        ],
        cite: [],
        learn: [],
        images: [asset("jackboys", "01-concept.png")],
      },
      {
        title: "Collaboration",
        lesson: "How to split credit with co-writers",
        paragraphs: [
          "\"Gang Gang\" has uncredited vocals from Don Toliver, Travis Scott and Luxury Tax. Group projects make it easy for credit to get messy.",
        ],
        cite: [],
        learn: [
          { label: "Songtrust: Free Split Sheet Download", url: "https://www.songtrust.com/en/split-sheet-download" },
          {
            label: "CD Baby: Co-Writes and Split Sheets",
            url: "https://diymusician.cdbaby.com/music-rights/business-songwriting-co-writes-split-sheets",
            note: ". It advises making a split sheet right after you finish a song, before any royalties come in.",
          },
        ],
        images: [asset("jackboys", "02-collaboration.png")],
      },
      {
        title: "Rollout and Merch",
        lesson: "How to market a release",
        paragraphs: [
          "Scott announced the album on Twitter along with a new merch line. It sold 154,000 units in week one. That included 79,000 traditional sales, and most of those came from merch/album bundles. It was the first No. 1 album of the 2020s.",
          "One lesson worth noting: Billboard tightened its bundle rules starting Jan. 3, 2020. In July 2020 it said it would stop counting album sales from ticket and merch bundles entirely. Scott had earlier sent *Astroworld* back to No. 1 months after release by bundling it with Cyber Monday merch.",
        ],
        cite: [],
        learn: [],
        images: [asset("jackboys", "03-rollout-and-merch.png")],
      },
      {
        title: "Sequel Hype",
        lesson: "How to build anticipation",
        paragraphs: [
          "Scott announced *JACKBOYS 2* in late March 2025 at Miami's LIV nightclub. A trailer followed about a month later, then the single \"2000 EXCURSION.\" The trailer was made with White Trash Tyler and Harmony Korine. Scott also reportedly sent Lamborghinis with the Jackboys logo to other artists. It dropped on a Sunday, July 13, for \"713 Day,\" a nod to Houston's area code. It had 17 songs and was hosted by Bun B. It moved 232,000 units in week one, with 160,000 copies sold and 94.86 million streams. It did that in only five days of tracking.",
        ],
        cite: [],
        learn: [
          { label: "Spotify for Artists: New Release Guide", url: "https://artists.spotify.com/new-releases" },
          {
            label: "Spotify for Artists: Preparing for Release Day",
            url: "https://artists.spotify.com/en/blog/release-guide-preparing-for-release-day",
            note: ". Spotify says nearly 70% of users who pre-save an album stream it in the first week.",
          },
        ],
        images: [asset("jackboys", "04-sequel-hype.png")],
      },
    ],
    sources: {
      wikipedia: { label: "Wikipedia: JackBoys (album)", url: "https://en.wikipedia.org/wiki/JackBoys" },
      hypebeast: { label: "Hypebeast: JACKBOYS No. 1", url: "https://hypebeast.com/2020/1/travis-scott-cactus-jack-jackboys-album-debut-no-1-billboard-200-merch-bundles" },
      rollingStone: { label: "Rolling Stone: JACKBOYS 2 release date", url: "https://www.rollingstone.com/music/music-news/travis-scott-jackboys-2-release-date-1235383410/" },
    },
  },
  {
    id: "astronomical",
    tileId: "34",
    title: "Astronomical",
    kind: "Fortnite Virtual Concert",
    years: [2020],
    discipline: "LIVE",
    artist: "TRAVIS SCOTT",
    cover: asset("astronomical", "00-cover.png"),
    coverAspect: 678 / 452,
    steps: [
      {
        title: "Concept",
        lesson: "How to design a virtual experience",
        paragraphs: [
          "Epic described it as an \"other-worldly experience\" inspired by Cactus Jack's creations and \"built from the ground up in Fortnite.\" The event ran about ten minutes. Scott used it to debut a new song with Kid Cudi, \"The Scotts.\" Players weren't just watching. They bounced, flew and swam through Scott's virtual world.",
        ],
        cite: [],
        learn: [],
        images: [asset("astronomical", "01-concept.png")],
      },
      {
        title: "Team and Production",
        lesson: "How to work with a tech partner",
        paragraphs: [
          "The Cactus Jack creative team worked with Epic on the concept and execution. Scott kept final creative control, and the team learned Unreal Engine to make it feel authentic. They storyboarded with Epic to bring iconic imagery from Scott's world into Fortnite. About a year of conversations led to a creative brief, and production started before the pandemic. The hardest part was working from home with team members around the world, including in China.",
        ],
        cite: [],
        learn: [
          { label: "Epic: Introduction to UEFN (free tutorial)", url: "https://dev.epicgames.com/community/learning/tutorials/l4n9/fortnite-introduction-to-uefn" },
          {
            label: "Fortnite for Developers",
            url: "https://fortnite.com/create",
            note: ". It features a Metallica experience built in Fortnite that's meant to show artists how to make their own music content with UEFN.",
          },
        ],
        images: [asset("astronomical", "02-team-and-production.png")],
      },
      {
        title: "Rollout",
        lesson: "How to turn a show into a launch",
        paragraphs: [
          "Scott joined Fortnite's Icon Series, and his outfits and emotes went on sale April 21. In-game challenges unlocked a free spray, banner and emote. Epic didn't hold one show. It staggered the event across several \"tour dates\" around the world. After the show, the Cactus Jack team dropped new merch every day, including clothing, action figures and Nerf guns. The physical merch sold out within minutes. His manager said fans want things that say \"I was there,\" even in a digital space.",
        ],
        cite: [],
        learn: [],
        images: [asset("astronomical", "03-rollout.png")],
      },
      {
        title: "Results",
        lesson: "How to measure an event",
        paragraphs: [
          "12.3 million players were in it at the same time, an all-time record. The previous record was Marshmello's 10.7 million in February 2019. Epic also reported 27.7M unique players across 45.8M sessions. That means millions of players watched more than once. The 12.3 million only counts players in the game. Many more watched on Twitch and YouTube.",
        ],
        cite: [],
        learn: [],
        images: [asset("astronomical", "04-results.png")],
      },
    ],
    sources: {
      pollstar: { label: "Pollstar: Q&A with David Stromberg", url: "https://news.pollstar.com/?p=363990" },
      cannesLions: { label: "Cannes Lions: Astronomical entry", url: "https://www.lovethework.com/work-awards/entries/594489" },
      variety: { label: "Variety via Yahoo: Fortnite record", url: "https://www.yahoo.com/entertainment/travis-scott-destroys-fortnite-time-130120551.html" },
    },
  },
];

/** Every built-in case study: the featured ones above, plus those generated
 *  from the master-list spreadsheet (see sheetCaseStudies.ts). */
export const allCaseStudies: CaseStudy[] = [
  ...caseStudies,
  ...sheetCaseStudies,
];

export const caseStudyByTile = new Map(
  allCaseStudies.map((study) => [study.tileId, study]),
);

// Community entries added through the site. They load at runtime and are
// merged into caseStudyByTile so the archive treats them like built-in ones.
let remoteStudies: CaseStudy[] = [];

export const getRemoteStudies = () => remoteStudies;

export function setRemoteStudies(studies: CaseStudy[]) {
  remoteStudies.forEach((study) => caseStudyByTile.delete(study.tileId));
  remoteStudies = studies
    .filter((study) => !allCaseStudies.some((own) => own.tileId === study.tileId))
    .map((study) => ({ ...study, remote: true }));
  remoteStudies.forEach((study) => caseStudyByTile.set(study.tileId, study));
}

export const isExplorable = (study: CaseStudy | undefined) =>
  Boolean(study?.steps?.length);
