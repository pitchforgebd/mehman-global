import { Node } from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";

import { mediaImgProps } from "@/lib/media-url";
import { ownMediaSrc } from "@/lib/rich-doc";
import { parseVideoLink, readVideoRef, videoEmbedUrl } from "@/lib/video-link";

/**
 * Pictures, videos and tables for a long description (D-169).
 *
 * A pasted picture is taken only when it is already one of our uploads, so
 * nothing arrives as base64 or keeps loading from somebody else's server. A
 * pasted iframe is taken only when it is YouTube or Vimeo.
 */
const RichImage = Node.create({
  name: "image",
  group: "block",
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      mediaId: { default: null },
      width: { default: null },
      height: { default: null },
    };
  },
  parseHTML() {
    return [
      {
        tag: "img[data-src]",
        getAttrs: (element) => {
          const src = ownMediaSrc(element.getAttribute("data-src"));
          if (!src) return false;
          return {
            src,
            alt: element.getAttribute("alt") ?? "",
            mediaId: element.getAttribute("data-media-id"),
            width: Number(element.getAttribute("width")) || null,
            height: Number(element.getAttribute("height")) || null,
          };
        },
      },
    ];
  },
  renderHTML({ node }) {
    const { src, alt, mediaId, width, height } = node.attrs as Record<string, string | number>;
    return [
      "img",
      {
        src: mediaImgProps(String(src)).src,
        "data-src": src,
        "data-media-id": mediaId,
        alt,
        width,
        height,
      },
    ];
  },
});

const RichVideo = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { provider: { default: null }, videoId: { default: null }, title: { default: "" } };
  },
  parseHTML() {
    return [
      {
        tag: "div[data-video]",
        getAttrs: (element) => {
          const [provider, videoId] = (element.getAttribute("data-video") ?? "").split(":");
          return readVideoRef(provider, videoId) ?? false;
        },
      },
      {
        tag: "iframe[src]",
        getAttrs: (element) => parseVideoLink(element.getAttribute("src") ?? "") ?? false,
      },
    ];
  },
  renderHTML({ node }) {
    const video = readVideoRef(node.attrs["provider"], node.attrs["videoId"]);
    // A label rather than a player: the dashboard's policy allows no frames.
    return [
      "div",
      { "data-video": video ? `${video.provider}:${video.videoId}` : "" },
      video ? `Video: ${videoEmbedUrl(video).split("?")[0]}` : "Video",
    ];
  },
});

export const richMediaExtensions = [
  RichImage,
  RichVideo,
  TableKit.configure({ table: { resizable: false } }),
];
