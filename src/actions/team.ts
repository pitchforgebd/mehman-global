"use server";

import { z } from "zod";

import { teamHeadingSchema, type TeamHeading } from "@/content/team";
import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  deleteTeamMember,
  reorderTeamMembers,
  saveTeamHeading,
  saveTeamMember,
} from "@/server/services/team";

/** The Team screen's actions (D-173). Every one is `site_content:manage`. */
type Saved = { id: string };
type Deleted = { id: string; name: string };
type Reordered = { count: number };

const id = z.string().trim().min(1).max(30);
const required = (max: number, what: string) =>
  z.string().trim().min(1, `Enter ${what}`).max(max, `Keep this to ${max} characters`);

const memberSchema = z.strictObject({
  id: id.nullable(),
  name: required(80, "the name"),
  designation: required(80, "the designation"),
  photoMediaId: id.nullable(),
  photoAlt: z
    .string()
    .trim()
    .max(200, "Keep this to 200 characters")
    .nullable()
    .transform((value) => (value ? value : null)),
  showOnHome: z.boolean(),
  isVisible: z.boolean(),
});
const memberSave = createAction<typeof memberSchema, Saved>({
  access: "site_content:manage",
  schema: memberSchema,
  audit: ({ input, data }) => ({
    action: input.id ? "team_member.update" : "team_member.create",
    entityType: "team_member",
    entityId: data.id,
    summary: input.name,
  }),
  handler: async ({ input: { id: rowId, ...input } }) => await saveTeamMember(rowId, input),
});
export async function saveTeamMemberAction(input: unknown): Promise<Result<Saved>> {
  return await memberSave(input);
}

const idSchema = z.strictObject({ id });
const memberDelete = createAction<typeof idSchema, Deleted>({
  access: "site_content:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "team_member.delete",
    entityType: "team_member",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteTeamMember(input.id),
});
export async function deleteTeamMemberAction(input: unknown): Promise<Result<Deleted>> {
  return await memberDelete(input);
}

const orderSchema = z.strictObject({ ids: z.array(id).max(500) });
const memberReorder = createAction<typeof orderSchema, Reordered>({
  access: "site_content:manage",
  schema: orderSchema,
  audit: () => ({ action: "team_member.reorder", entityType: "team_member" }),
  handler: async ({ input }) => await reorderTeamMembers(input.ids),
});
export async function reorderTeamMembersAction(input: unknown): Promise<Result<Reordered>> {
  return await memberReorder(input);
}

const headingSchema = teamHeadingSchema.strict();
const headingSave = createAction<typeof headingSchema, TeamHeading>({
  access: "site_content:manage",
  schema: headingSchema,
  audit: ({ data }) => ({
    action: "settings.team_heading_updated",
    entityType: "site_setting",
    entityId: "team",
    summary: data.title,
  }),
  handler: async ({ input, user }) => await saveTeamHeading(input, user?.id ?? null),
});
export async function saveTeamHeadingAction(input: unknown): Promise<Result<TeamHeading>> {
  return await headingSave(input);
}
