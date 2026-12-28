import { Extension, Mark } from "@tiptap/react";

import { TEXT_COLORS, textAlignOf, textColorOf } from "@/lib/rich-style";

/**
 * Colour and alignment for a long description (D-170), written here rather
 * than taken from Tiptap's packages because those store any CSS value and
 * these store a name from `rich-style`.
 */
const TextColorMark = Mark.create({
  name: "color",
  addAttributes() {
    return { name: { default: null } };
  },
  parseHTML() {
    return [
      {
        tag: "span[data-color]",
        getAttrs: (element) => {
          const name = textColorOf(element.getAttribute("data-color"));
          return name ? { name } : false;
        },
      },
    ];
  },
  renderHTML({ mark }) {
    const name = textColorOf(mark.attrs["name"]);
    return ["span", name ? { "data-color": name, class: TEXT_COLORS[name].className } : {}, 0];
  },
});

const TextAlignment = Extension.create({
  name: "alignment",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          align: {
            default: null,
            parseHTML: (element) => textAlignOf(element.style.textAlign),
            renderHTML: ({ align }) => {
              const known = textAlignOf(align);
              return known ? { style: `text-align: ${known}` } : {};
            },
          },
        },
      },
    ];
  },
});

export const richStyleExtensions = [TextColorMark, TextAlignment];
