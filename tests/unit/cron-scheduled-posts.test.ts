import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

const { db } = vi.hoisted(() => ({
  db: { post: { findMany: vi.fn(), updateMany: vi.fn() } },
}));

const { publishContent } = vi.hoisted(() => ({ publishContent: vi.fn() }));
const { recordAudit } = vi.hoisted(() => ({ recordAudit: vi.fn() }));

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/cache/publish", () => ({ publishContent }));
vi.mock("@/server/services/audit", () => ({ recordAudit }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const cron = () => import("@/server/cron/scheduled-posts");

describe("runScheduledPostsCron", () => {
  it("does nothing, and never bumps the content version, when nothing is due", async () => {
    const { runScheduledPostsCron } = await cron();
    db.post.findMany.mockResolvedValue([]);

    const result = await runScheduledPostsCron();

    expect(result).toEqual({ published: 0 });
    expect(db.post.updateMany).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("publishes every due post in one update and bumps the content version once", async () => {
    const { runScheduledPostsCron } = await cron();
    db.post.findMany.mockResolvedValue([{ id: "post_1" }, { id: "post_2" }]);

    const now = new Date("2026-06-01T00:00:00Z");
    const result = await runScheduledPostsCron(now);

    expect(result).toEqual({ published: 2 });
    expect(db.post.findMany).toHaveBeenCalledWith({
      where: { status: "SCHEDULED", publishedAt: { lte: now } },
      select: { id: true },
    });
    expect(db.post.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["post_1", "post_2"] } },
      data: { status: "PUBLISHED" },
    });
    expect(publishContent).toHaveBeenCalledTimes(1);
    expect(publishContent).toHaveBeenCalledWith(["posts"]);
    expect(recordAudit).toHaveBeenCalledWith({
      actorId: null,
      action: "cron.scheduled_posts",
      summary: "2 post(s) published",
    });
  });
});
