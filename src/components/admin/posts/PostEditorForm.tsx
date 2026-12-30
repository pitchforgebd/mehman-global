"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { findOrCreateTagAction } from "@/actions/post-taxonomy";
import { savePostFormAction, type FormState } from "@/actions/posts";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { RichTextField, type RichTextDoc } from "@/components/admin/pages/RichTextField";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import type {
  AuthorOption,
  CategoryOption,
  PostDetail,
  TagOption,
} from "@/server/repositories/posts";
import { keepValues } from "@/lib/keep-values";

const STATUSES = [
  { value: "DRAFT", label: "Draft" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

/** `Date` → the value a `type="date"` input wants, in UTC — the same rule as elsewhere in this admin. */
function dateInputValue(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

/**
 * The post editor's Content tab — one form, one save, covering everything
 * docs/04 section 7's post editor brief lists: title, slug, excerpt, cover,
 * body, categories, tags (with inline creation), author, byline, status and
 * `publishedAt`.
 *
 * A post has no `hasUnpublishedChanges` column and no separate Settings tab
 * the way a page does (`SettingsTab.tsx`), so this is one save rather than
 * several: `savePostFormAction` is both "save the draft" and "publish",
 * decided entirely by which `status` the form submits, exactly the rule
 * `updatePost`'s own comment explains.
 */
export function PostEditorForm({
  post,
  categories,
  tags,
  authors,
  canEdit,
  canUpload,
}: {
  post: PostDetail;
  categories: readonly CategoryOption[];
  tags: readonly TagOption[];
  authors: readonly AuthorOption[];
  canEdit: boolean;
  /** `media:upload`, checked server-side — `MediaPicker` defaults this to
      false, which had silently left the cover image search-only. */
  canUpload: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePostFormAction, null);
  const router = useRouter();

  const [coverId, setCoverId] = useState<string | null>(post.coverId);
  const [body, setBody] = useState<RichTextDoc>(
    (post.body as RichTextDoc | undefined) ?? { type: "doc", content: [{ type: "paragraph" }] },
  );
  const [categoryIds, setCategoryIds] = useState<Set<string>>(new Set(post.categoryIds));
  const [tagIds, setTagIds] = useState<Set<string>>(new Set(post.tagIds));
  const [extraTags, setExtraTags] = useState<TagOption[]>([]);
  const [newTagName, setNewTagName] = useState("");
  const [newTagError, setNewTagError] = useState<string | null>(null);
  const [addingTag, setAddingTag] = useState(false);
  const [status, setStatus] = useState(post.status);
  const [publishedAt, setPublishedAt] = useState(dateInputValue(post.publishedAt));
  const [slug, setSlug] = useState(post.slug);

  // Purely informational, same as the page editor's own Settings tab —
  // `updatePost`'s own comment is what actually creates the `Redirect` row,
  // keyed on the post having already been published, not on today's status.
  const slugChanged = slug.trim() !== post.slug;
  const showRedirectNotice = slugChanged && post.status === "PUBLISHED";

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) router.refresh();
  }, [state, router]);

  const allTags = useMemo(() => {
    const known = new Map(tags.map((tag) => [tag.id, tag]));
    for (const tag of extraTags) known.set(tag.id, tag);
    return [...known.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [tags, extraTags]);

  function toggle(set: Set<string>, id: string): Set<string> {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }

  async function addTag() {
    const name = newTagName.trim();
    if (!name) return;
    setAddingTag(true);
    setNewTagError(null);
    const result = await findOrCreateTagAction({ name });
    setAddingTag(false);
    if (!result.ok) {
      setNewTagError(result.error);
      return;
    }
    setExtraTags((current) => [...current, { ...result.data, postCount: 0 }]);
    setTagIds((current) => new Set(current).add(result.data.id));
    setNewTagName("");
  }

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-3xl flex-col gap-6 py-6">
      <input type="hidden" name="id" value={post.id} />
      <input type="hidden" name="coverId" value={coverId ?? ""} />
      <input type="hidden" name="body" value={JSON.stringify(body)} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="publishedAt" value={status === "SCHEDULED" ? publishedAt : ""} />
      {[...categoryIds].map((id) => (
        <input key={id} type="hidden" name="categoryIds" value={id} />
      ))}
      {[...tagIds].map((id) => (
        <input key={id} type="hidden" name="tagIds" value={id} />
      ))}

      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Field
        id="title"
        label="Title"
        required
        {...(state?.fieldErrors?.title?.[0] ? { error: state.fieldErrors.title[0] } : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="title"
            defaultValue={post.title}
            maxLength={200}
            disabled={!canEdit}
          />
        )}
      </Field>

      <Field
        id="slug"
        label="Address"
        required
        help="Lower-case letters, numbers and hyphens."
        {...(state?.fieldErrors?.slug?.[0] ? { error: state.fieldErrors.slug[0] } : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="slug"
            value={slug}
            maxLength={191}
            disabled={!canEdit}
            onChange={(event) => setSlug(event.target.value)}
          />
        )}
      </Field>

      {showRedirectNotice ? (
        <AuthNotice tone="info">
          Saving will redirect /blog/{post.slug} → /blog/{slug.trim()} — visitors and search engines
          who still use the old address will land on the new one.
        </AuthNotice>
      ) : null}

      <Field id="excerpt" label="Excerpt" help="Shown on the blog index and in search results.">
        {(props) => (
          <Textarea
            {...props}
            name="excerpt"
            defaultValue={post.excerpt ?? ""}
            maxLength={300}
            rows={3}
            disabled={!canEdit}
          />
        )}
      </Field>

      <MediaPicker
        id="cover"
        label="Cover image"
        value={coverId}
        onChange={setCoverId}
        canEdit={canEdit}
        canUpload={canUpload}
      />

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-ink">Body</label>
        {canEdit ? (
          <RichTextField id="body-editor" label="Post text" value={body} onChange={setBody} />
        ) : (
          <p className="text-sm text-ink-3">Read-only.</p>
        )}
      </div>

      <fieldset className="flex flex-col gap-3 rounded-md border border-rule p-4">
        <p className="text-sm font-medium text-ink">Categories</p>
        {categories.length === 0 ? (
          <p className="text-sm text-ink-3">No categories yet.</p>
        ) : (
          categories.map((category) => (
            <Checkbox
              key={category.id}
              id={`category-${category.id}`}
              label={category.name}
              checked={categoryIds.has(category.id)}
              disabled={!canEdit}
              onChange={() => setCategoryIds((current) => toggle(current, category.id))}
            />
          ))
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-md border border-rule p-4">
        <p className="text-sm font-medium text-ink">Tags</p>
        {allTags.length === 0 ? <p className="text-sm text-ink-3">No tags yet.</p> : null}
        {allTags.map((tag) => (
          <Checkbox
            key={tag.id}
            id={`tag-${tag.id}`}
            label={tag.name}
            checked={tagIds.has(tag.id)}
            disabled={!canEdit}
            onChange={() => setTagIds((current) => toggle(current, tag.id))}
          />
        ))}

        {canEdit ? (
          <div className="flex items-end gap-3 pt-2">
            <Field id="new-tag" label="Add a tag" className="flex-1">
              {(props) => (
                <Input
                  {...props}
                  value={newTagName}
                  placeholder="Type a new tag name"
                  onChange={(event) => setNewTagName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void addTag();
                    }
                  }}
                />
              )}
            </Field>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={addingTag}
              onClick={() => void addTag()}
            >
              {addingTag ? "Adding…" : "Add"}
            </Button>
          </div>
        ) : null}
        {newTagError ? <p className="text-sm text-danger">{newTagError}</p> : null}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="authorId" label="Author">
          {(props) => (
            <Select
              {...props}
              name="authorId"
              defaultValue={post.authorId ?? ""}
              disabled={!canEdit}
            >
              <option value="">No author</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="status" label="Status">
          {(props) => (
            <Select
              {...props}
              value={status}
              disabled={!canEdit}
              onChange={(event) => setStatus(event.target.value as typeof status)}
            >
              {STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      {status === "SCHEDULED" ? (
        <Field
          id="publishedAtInput"
          label="Publish on"
          help="Visible to visitors once this date passes."
          {...(state?.fieldErrors?.publishedAt?.[0]
            ? { error: state.fieldErrors.publishedAt[0] }
            : {})}
        >
          {(props) => (
            <Input
              {...props}
              type="date"
              value={publishedAt}
              disabled={!canEdit}
              onChange={(event) => setPublishedAt(event.target.value)}
            />
          )}
        </Field>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="bylineName" label="Byline name" help="e.g. “Assessment centre”.">
          {(props) => (
            <Input
              {...props}
              name="bylineName"
              defaultValue={post.bylineName ?? ""}
              maxLength={80}
              disabled={!canEdit}
            />
          )}
        </Field>

        <Field id="bylineRole" label="Byline role">
          {(props) => (
            <Input
              {...props}
              name="bylineRole"
              defaultValue={post.bylineRole ?? ""}
              maxLength={80}
              disabled={!canEdit}
            />
          )}
        </Field>
      </div>

      {canEdit ? (
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Saving…" : status === "PUBLISHED" ? "Save & publish" : "Save"}
        </Button>
      ) : null}
    </form>
  );
}
