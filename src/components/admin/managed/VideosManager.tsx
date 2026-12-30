"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { addVideo, removeVideo, saveVideo, saveVideoOrder } from "@/actions/videos";
import {
  FormButtons,
  FormError,
  HiddenPill,
  Thumb,
  firstError,
} from "@/components/admin/managed/FormParts";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { settled, type FieldErrors } from "@/lib/result";
import { parseYouTubeId, youtubeWatchUrl } from "@/lib/youtube";
import type { VideoRow } from "@/server/repositories/managed-admin";

/**
 * `/admin/videos` — YouTube videos for the public video sections.
 *
 * Paste any YouTube link. Only the 11-character id is stored, and the website
 * plays it from youtube-nocookie.com after a click, so a video costs the page
 * nothing until somebody wants it. A poster image is optional: without one
 * YouTube's own thumbnail is used.
 */
export function VideosManager({
  videos,
  canEdit,
  canUpload,
}: {
  videos: readonly VideoRow[];
  canEdit: boolean;
  canUpload: boolean;
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {canEdit ? (
        <div>
          <Button type="button" icon="plus" iconPosition="start" onClick={() => setAdding(true)}>
            Add video
          </Button>
        </div>
      ) : null}

      {videos.length === 0 ? (
        <p className="text-sm text-ink-2">No videos yet.</p>
      ) : (
        <ManagedRows
          rows={videos}
          label="Videos, in display order"
          canEdit={canEdit}
          nameOf={(row) => row.title}
          editTitle="Edit video"
          onReorder={(ids) => saveVideoOrder({ ids })}
          onDelete={(id) => removeVideo({ id })}
          summary={(row) => (
            <div className="flex min-w-0 items-center gap-3">
              <Thumb src={row.posterSrc} icon="youtube" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-ink">{row.title}</span>
                <a
                  href={youtubeWatchUrl(row.youtubeId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate text-xs text-ink-3 underline-offset-2 hover:underline"
                >
                  youtube.com/watch?v={row.youtubeId}
                </a>
              </span>
              {row.isVisible ? null : <HiddenPill />}
            </div>
          )}
          editor={(row, done) => <VideoForm row={row} canUpload={canUpload} done={done} />}
        />
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add video" size="lg">
        {adding ? (
          <VideoForm row={null} canUpload={canUpload} done={() => setAdding(false)} />
        ) : null}
      </Dialog>
    </div>
  );
}

function VideoForm({
  row,
  canUpload,
  done,
}: {
  row: VideoRow | null;
  canUpload: boolean;
  done: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const key = row?.id ?? "new";
  const [title, setTitle] = useState(row?.title ?? "");
  const [link, setLink] = useState(row ? youtubeWatchUrl(row.youtubeId) : "");
  const [posterMediaId, setPosterMediaId] = useState<string | null>(row?.posterMediaId ?? null);
  const [duration, setDuration] = useState(row?.duration ?? "");
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  const previewId = parseYouTubeId(link);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const payload = {
      title,
      link,
      posterMediaId,
      duration: duration.trim() ? duration : null,
      isVisible,
    };
    const result = await settled(() =>
      row ? saveVideo({ id: row.id, ...payload }) : addVideo(payload),
    );
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast(row ? "Video saved." : "Video added.");
    done();
    router.refresh();
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <FormError message={error} />

      <Field
        id={`video-link-${key}`}
        label="YouTube link"
        required
        error={firstError(fieldErrors, "link")}
        help="Any youtube.com or youtu.be link, or just the video id."
      >
        {(props) => (
          <Input
            {...props}
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            autoComplete="off"
            inputMode="url"
          />
        )}
      </Field>

      {previewId ? (
        <p className="rounded-sm border border-rule bg-paper-2 px-3 py-2 text-sm text-ink-2">
          Recognised YouTube video {previewId}.
        </p>
      ) : link.trim() ? (
        <p className="text-sm text-ink-3">That does not look like a YouTube link yet.</p>
      ) : null}

      <Field
        id={`video-title-${key}`}
        label="Title"
        required
        error={firstError(fieldErrors, "title")}
      >
        {(props) => (
          <Input
            {...props}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
          />
        )}
      </Field>

      <Field
        id={`video-duration-${key}`}
        label="Length"
        help="Optional, shown on the card. For example 2:14."
        error={firstError(fieldErrors, "duration")}
      >
        {(props) => (
          <Input
            {...props}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            maxLength={8}
            placeholder="2:14"
          />
        )}
      </Field>

      <MediaPicker
        id={`video-poster-${key}`}
        label="Poster image"
        help="Optional. Left empty, the video's own YouTube thumbnail is used."
        value={posterMediaId}
        onChange={setPosterMediaId}
        canUpload={canUpload}
        folder="videos"
      />

      <Checkbox
        id={`video-visible-${key}`}
        label="Show this video on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />

      <FormButtons pending={pending} submitLabel={row ? "Save video" : "Add video"} />
    </form>
  );
}
