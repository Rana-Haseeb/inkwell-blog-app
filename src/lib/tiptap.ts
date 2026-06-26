import type { Extensions } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";

/**
 * The extension set used to render stored TipTap documents. Kept in sync with
 * the editor (`rich-text-editor.tsx`) so authored content renders identically
 * when read back. Placeholder is intentionally omitted — it's editor-only.
 */
export function getTiptapExtensions(): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: {
        openOnClick: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      },
    }),
    Image.configure({ inline: false }),
  ];
}
