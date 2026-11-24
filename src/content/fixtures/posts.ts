import { doc, h, li, p, ul } from "@/content/fixtures/richtext";
import type { PublicPost } from "@/content/contract";

/**
 * Blog fixtures — docs/03 section 3.8.
 *
 * Placeholder articles written for this project: each is about something the
 * agency genuinely does, so the blog templates can be judged on real-shaped
 * copy rather than lorem. The client replaces them, and nothing here states a
 * figure or a date that would need verifying.
 */
export const categories = [
  { id: "corridors", slug: "corridors", name: "Corridors" },
  { id: "process", slug: "process", name: "Process" },
  { id: "compliance", slug: "compliance", name: "Compliance" },
] as const;

export const posts: PublicPost[] = [
  {
    id: "what-a-demand-letter-should-say",
    slug: "what-a-demand-letter-should-say",
    title: "What a demand letter should say before sourcing starts",
    excerpt:
      "Most delays we see trace back to a demand letter that left something open. Here is what we ask every employer to settle first.",
    categoryId: "process",
    categoryName: "Process",
    cover: "/img/intro-office.jpg",
    coverAlt: "A meeting around a boardroom table",
    publishedAt: "2026-10-14",
    readingMinutes: 4,
    author: { name: "Mehman Global Services", role: "Operations desk" },
    seo: {
      title: "What a demand letter should say before sourcing starts",
      description:
        "The terms an overseas demand letter has to settle — trade, headcount, salary, hours, accommodation, insurance and ticketing — before a single CV is sourced.",
      noIndex: false,
    },
    body: doc(
      p(
        "A demand letter is the only document everyone downstream reads: the sourcing team, the medical centre, the attestation desk and, eventually, the worker. Anything it leaves vague becomes a dispute at the site gate.",
      ),
      h(2, "Settle these before sourcing"),
      ul(
        li("Trade and grade, with the test criteria the employer will accept"),
        li("Headcount per trade, and whether staged departures are acceptable"),
        li("Salary, overtime basis, and the currency it is paid in"),
        li("Accommodation, transport and food — who provides what"),
        li("Insurance, ticketing and contract duration"),
      ),
      h(2, "Why it saves time later"),
      p(
        "Every item above is something a candidate will ask about at the briefing. If the answer is not in the demand letter, someone invents one, and the first time the worker hears the real terms is after arrival.",
      ),
    ),
  },
  {
    id: "trade-testing-before-travel",
    slug: "trade-testing-before-travel",
    title: "Why we test before travel, not after arrival",
    excerpt:
      "A certificate is a claim. A recorded practical test against the employer's own criteria is evidence.",
    categoryId: "process",
    categoryName: "Process",
    cover: "/img/card-welding.jpg",
    coverAlt: "A welder at work with sparks flying",
    publishedAt: "2026-09-29",
    readingMinutes: 3,
    author: { name: "Mehman Global Services", role: "Assessment centre" },
    seo: {
      title: "Why we test before travel, not after arrival",
      description:
        "Practical trade testing against the employer's criteria, recorded and shared, so the crew that boards is the crew that was approved.",
      noIndex: false,
    },
    body: doc(
      p(
        "Most disputes on site trace back to a skill gap nobody checked. The paperwork was complete; the test was not.",
      ),
      h(2, "What a recorded test contains"),
      ul(
        li("The employer's own acceptance criteria, written down before the test"),
        li("Who witnessed it and where"),
        li("The result per check, not a single pass or fail"),
        li("A reference the employer can quote back to us"),
      ),
      p("It costs a day. Replacing a worker who cannot do the job costs a mobilisation."),
    ),
  },
  {
    id: "gulf-documentation-route",
    slug: "gulf-documentation-route",
    title: "The documentation route for a Gulf deployment, step by step",
    excerpt:
      "Passport, medical, attestation, visa stamping and the arrival report — what happens in which order, and where files usually stall.",
    categoryId: "compliance",
    categoryName: "Compliance",
    cover: "/img/card-construction.jpg",
    coverAlt: "A construction site with heavy works",
    publishedAt: "2026-09-02",
    readingMinutes: 5,
    author: { name: "Mehman Global Services", role: "Documentation desk" },
    seo: {
      title: "The documentation route for a Gulf deployment",
      description:
        "Each stage of a Gulf deployment file, in order, and the three points where a file most often stalls.",
      noIndex: false,
    },
    body: doc(
      p(
        "A deployment file passes through more desks than most employers realise. Handing it between agents at each one is what turns six weeks into four months.",
      ),
      h(2, "The order"),
      ul(
        li("Passport check and candidate verification"),
        li("GAMCA medical"),
        li("Attestation of the demand letter and contract"),
        li("Visa stamping"),
        li("Pre-departure briefing and ticketing"),
        li("Arrival report back to the employer"),
      ),
      h(2, "Where files stall"),
      p(
        "Almost always at a handover: a medical booked by one party and chased by another, or an attestation submitted without the matching contract copy. We hold the file in one team for exactly this reason.",
      ),
    ),
  },
  {
    id: "reading-a-corridor",
    slug: "reading-a-corridor",
    title: "Reading a corridor: what makes one worth opening",
    excerpt:
      "A corridor is a live employer relationship with its own documentation route — not a country on a map.",
    categoryId: "corridors",
    categoryName: "Corridors",
    cover: "/img/reach-gulf.jpg",
    coverAlt: "An industrial plant at dusk",
    publishedAt: "2026-08-18",
    readingMinutes: 4,
    author: { name: "Mehman Global Services", role: "Corridor desk" },
    seo: {
      title: "Reading a corridor: what makes one worth opening",
      description:
        "What an agency should know about a destination before claiming to serve it: the documentation route, the trades in demand, and who signs the demand letter.",
      noIndex: false,
    },
    body: doc(
      p(
        "Listing a country is easy. Serving it means knowing the documentation route, the trades actually in demand, and the employer who signs the demand letter.",
      ),
      h(2, "What we check first"),
      ul(
        li("Which authority attests, and how long it currently takes"),
        li("Whether the trades in demand match the candidates we can test"),
        li("What the arrival process looks like on the employer's side"),
      ),
      p("If we cannot answer all three, the corridor is not open yet, whatever the brochure says."),
    ),
  },
];

export const postById = new Map(posts.map((post) => [post.id, post]));

/** post id → path, which is what `resolveLink` needs for `kind: "post"`. */
export const postPathIndex: Record<string, string> = Object.fromEntries(
  posts.map((post) => [post.id, `/blog/${post.slug}`]),
);
