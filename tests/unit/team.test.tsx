import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TeamListPage } from "@/components/site/TeamPage";
import { initials } from "@/components/site/TeamCard";
import { EMPTY_MANAGED, type ManagedContent, type ManagedTeamMember } from "@/content/contract";
import { readTeamHeading, TEAM_HEADING } from "@/content/team";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import { sectionSchema } from "@/sections/section";
import { homeTeam } from "@/sections/team/render";

import { validEnv } from "../helpers/valid-env";

/**
 * The Team section and screen (D-173): the people and the heading live on the
 * Team screen, Home shows those marked for it, `/team` shows everyone.
 */
const { db, publishContent } = vi.hoisted(() => ({
  db: {
    media: { findMany: vi.fn() },
    teamMember: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    siteSetting: { upsert: vi.fn() },
    $transaction: vi.fn(),
  },
  publishContent: vi.fn(),
}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/cache/publish", () => ({ publishContent }));

let previousEnv: NodeJS.ProcessEnv;
beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});
afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const service = () => import("@/server/services/team");

const member = (n: number, showOnHome = true, photo = true): ManagedTeamMember => ({
  id: `t${n}`,
  name: `Person Number ${n}`,
  designation: `Role ${n}`,
  ...(photo ? { photo: `/media/2026/12/person-${n}` } : {}),
  photoAlt: `Person Number ${n}`,
  showOnHome,
});

function render(team: readonly ManagedTeamMember[], extra: Partial<ManagedContent> = {}) {
  const ctx = {
    linkIndex: { pages: {}, posts: {}, files: {} },
    settings: { offices: [] },
    services: [],
    posts: [],
    breadcrumbs: [],
    managed: { ...EMPTY_MANAGED, team, ...extra },
  } as unknown as SectionContext;
  const section = sectionSchema.parse({
    id: "team",
    type: "team",
    variant: "carousel",
    theme: "inverse",
    spacing: "default",
    data: { showAllLink: true },
  });
  return renderToStaticMarkup(<SectionRenderer sections={[section]} ctx={ctx} />);
}

describe("the Team section", () => {
  it("is left out while no one is added", () => {
    expect(render([])).toBe("");
  });

  it("shows the heading from the Team screen, the cards and a link to everyone", () => {
    const html = render([member(1), member(2)], {
      teamHeading: { eyebrow: "People", title: "Who you will meet", intro: "" },
    });
    expect(html).toContain("Who you will meet");
    expect(html).toContain("People");
    expect(html).toContain("Person Number 2");
    expect(html).toContain("Role 1");
    expect(html).toContain('href="/team"');
    expect(html).toContain('alt="Person Number 1"');
  });

  it("shows those marked for the home page, or the first eight when none is", () => {
    const team = [member(1, false), member(2), member(3, false)];
    expect(homeTeam(team).map((m) => m.id)).toEqual(["t2"]);
    const unmarked = Array.from({ length: 10 }, (_, n) => member(n, false));
    expect(homeTeam(unmarked)).toHaveLength(8);
  });

  it("keeps a card without a photo the same shape, with the initials", () => {
    const html = render([member(1, true, false)]);
    expect(html).toContain(">P1<");
    expect(initials("Md Rahim Uddin")).toBe("MU");
    expect(initials("Farzana")).toBe("F");
  });
});

describe("the /team page", () => {
  it("lists everyone under the same heading, and says so when the list is empty", () => {
    const heading = { ...TEAM_HEADING, title: "Our people" };
    const html = renderToStaticMarkup(
      <TeamListPage team={[member(1, false), member(2)]} heading={heading} />,
    );
    expect(html).toContain("<h1");
    expect(html).toContain("Our people");
    expect(html).toContain("Person Number 1");
    const empty = renderToStaticMarkup(<TeamListPage team={[]} heading={heading} />);
    expect(empty).toContain("introduced here soon");
  });
});

describe("the heading", () => {
  it("falls back to the defaults when nothing valid is stored", () => {
    expect(readTeamHeading(undefined)).toEqual(TEAM_HEADING);
    expect(readTeamHeading({ title: "" })).toEqual(TEAM_HEADING);
    expect(readTeamHeading({ eyebrow: "", title: "Ours", intro: "" }).title).toBe("Ours");
  });
});

describe("the team service", () => {
  const input = {
    name: "A Person",
    designation: "Coordinator",
    photoMediaId: null,
    photoAlt: null,
    showOnHome: true,
    isVisible: true,
  };

  it("adds a person at the end of the list and publishes", async () => {
    // Two people left after a deletion: a count would reuse a taken place.
    db.teamMember.aggregate.mockResolvedValue({ _max: { sortOrder: 2 } });
    db.teamMember.create.mockResolvedValue({ id: "new" });
    const result = await (await service()).saveTeamMember(null, input);
    expect(result).toEqual({ ok: true, data: { id: "new" } });
    expect(db.teamMember.create).toHaveBeenCalledWith({
      data: { ...input, sortOrder: 3 },
      select: { id: true },
    });
    expect(publishContent).toHaveBeenCalledWith(["managed"]);
  });

  it("refuses a photo that is not an image, and writes nothing", async () => {
    db.media.findMany.mockResolvedValue([{ id: "m1", kind: "PDF" }]);
    const result = await (await service()).saveTeamMember(null, { ...input, photoMediaId: "m1" });
    expect(result.ok).toBe(false);
    expect(db.teamMember.create).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("says so when the person being saved or deleted is gone", async () => {
    db.teamMember.findUnique.mockResolvedValue(null);
    const { saveTeamMember, deleteTeamMember } = await service();
    expect((await saveTeamMember("gone", input)).ok).toBe(false);
    expect((await deleteTeamMember("gone")).ok).toBe(false);
    expect(db.teamMember.update).not.toHaveBeenCalled();
    expect(db.teamMember.delete).not.toHaveBeenCalled();
  });

  it("refuses an order that does not hold exactly the people on the list", async () => {
    db.teamMember.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    const { reorderTeamMembers } = await service();
    expect((await reorderTeamMembers(["a"])).ok).toBe(false);
    expect((await reorderTeamMembers(["a", "a"])).ok).toBe(false);
    db.$transaction.mockResolvedValue([]);
    expect(await reorderTeamMembers(["b", "a"])).toEqual({ ok: true, data: { count: 2 } });
  });

  it("stores the heading as the team settings group and publishes", async () => {
    const heading = { eyebrow: "", title: "People", intro: "" };
    await (await service()).saveTeamHeading(heading, "u1");
    expect(db.siteSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { group: "team" } }),
    );
    expect(publishContent).toHaveBeenCalledWith(["managed"]);
  });
});
