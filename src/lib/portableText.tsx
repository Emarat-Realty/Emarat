import Image from "next/image";
import type { ReactNode } from "react";
import { urlFor } from "@/sanity/lib/image";
import type { Image as SanityImage } from "sanity";

export interface PortableTextSpan {
  _type?: string;
  text?: string;
  marks?: string[];
}

export interface PortableTextBlock {
  _type?: string;
  style?: string;
  children?: PortableTextSpan[];
  markDefs?: Array<{ _key?: string; _type?: string; href?: string }>;
  listItem?: "bullet" | "number";
  level?: number;
  // image block fields
  asset?: { _type?: string; _ref?: string; url?: string };
}

/**
 * Sanity asset refs/URLs encode their pixel size, e.g.
 * "image-<hash>-72x72-png" or ".../<hash>-72x72.png". Parse it so a small
 * inline icon (like a bullet checkmark) isn't blown up to a full-width
 * 16:9 hero image — there's no separate "icon" block type, editors just
 * drop a small image into the body.
 */
function getImageDimensions(ref: string): { width: number; height: number } | null {
  const match = ref.match(/-(\d+)x(\d+)-|-(\d+)x(\d+)\./);
  if (!match) return null;
  const width = Number(match[1] ?? match[3]);
  const height = Number(match[2] ?? match[4]);
  if (!width || !height) return null;
  return { width, height };
}

const INLINE_ICON_MAX_DIMENSION = 160;

/**
 * Flatten Portable Text (or a plain string) to a plain string. Used for the
 * animated display headings (SplitReveal), which split text word-by-word and
 * therefore need a string, not formatted nodes.
 */
export function toPlainText(
  value: string | PortableTextBlock[] | undefined
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value
    .map((block) =>
      block && block._type === "block" && Array.isArray(block.children)
        ? block.children.map((child) => child.text || "").join("")
        : ""
    )
    .join("\n")
    .trim();
}

const HEADING_STYLES = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
const HEADING_CLASSES: Record<string, string> = {
  h1: "font-display text-3xl lg:text-5xl mt-10 mb-4",
  h2: "font-display text-2xl lg:text-4xl mt-10 mb-4",
  h3: "font-display text-xl lg:text-3xl mt-8 mb-3",
  h4: "font-display text-lg lg:text-2xl mt-6 mb-2",
  h5: "font-display text-base lg:text-xl mt-4 mb-2",
  h6: "font-display text-base mt-4 mb-2",
};

function renderSpans(
  children: PortableTextSpan[],
  markDefs: Array<{ _key?: string; _type?: string; href?: string }>,
  blockIndex: number
): ReactNode[] {
  return children.map((child, childIndex) => {
    const text = child.text || "";
    const marks = child.marks || [];
    const hrefMark = marks.find(
      (mark) => mark !== "strong" && mark !== "em" && mark !== "code"
    );

    let node: ReactNode = text;
    if (marks.includes("code"))
      node = <code key={`code-${blockIndex}-${childIndex}`}>{node}</code>;
    if (marks.includes("em"))
      node = <em key={`em-${blockIndex}-${childIndex}`}>{node}</em>;
    if (marks.includes("strong"))
      node = (
        <strong key={`strong-${blockIndex}-${childIndex}`}>{node}</strong>
      );

    if (hrefMark) {
      const linkDef = markDefs.find((def) => def._key === hrefMark);
      if (linkDef?.href) {
        node = (
          <a
            key={`link-${blockIndex}-${childIndex}`}
            href={linkDef.href}
            target="_blank"
            rel="noreferrer noopener"
            className="underline"
          >
            {node}
          </a>
        );
      }
    }

    return <span key={`span-${blockIndex}-${childIndex}`}>{node}</span>;
  });
}

const LIST_TAG: Record<"bullet" | "number", "ul" | "ol"> = {
  bullet: "ul",
  number: "ol",
};
const LIST_CLASSES: Record<"bullet" | "number", string> = {
  bullet: "my-5 list-disc space-y-2 pl-6",
  number: "my-5 list-decimal space-y-2 pl-6",
};

export function renderPortableText(
  value: string | PortableTextBlock[] | undefined
): ReactNode {
  if (!value) return null;
  if (typeof value === "string") return <p>{value}</p>;

  const nodes: ReactNode[] = [];
  let listBuffer: { type: "bullet" | "number"; items: ReactNode[] } | null = null;

  const flushList = () => {
    if (!listBuffer) return;
    const Tag = LIST_TAG[listBuffer.type];
    nodes.push(
      <Tag key={`list-${nodes.length}`} className={LIST_CLASSES[listBuffer.type]}>
        {listBuffer.items}
      </Tag>
    );
    listBuffer = null;
  };

  value.forEach((block, blockIndex) => {
    if (!block) return;

    // Inline image block uploaded by the importer
    if (block._type === "image") {
      flushList();
      let imgSrc: string | null = null;
      try {
        // Prefer pre-resolved url, fall back to building from asset ref
        if ((block as { asset?: { url?: string } }).asset?.url) {
          imgSrc = (block as { asset: { url: string } }).asset.url;
        } else if (block.asset?._ref) {
          imgSrc = urlFor(block as unknown as SanityImage).url();
        }
      } catch {
        imgSrc = null;
      }
      if (!imgSrc) return;

      const dims = getImageDimensions(block.asset?._ref ?? imgSrc);
      const isSmallIcon =
        !!dims &&
        dims.width <= INLINE_ICON_MAX_DIMENSION &&
        dims.height <= INLINE_ICON_MAX_DIMENSION;

      if (isSmallIcon && dims) {
        nodes.push(
          <Image
            key={`img-${blockIndex}`}
            src={imgSrc}
            alt=""
            width={dims.width}
            height={dims.height}
            className="my-2 inline-block h-6 w-6 align-middle"
          />
        );
        return;
      }

      nodes.push(
        <div
          key={`img-${blockIndex}`}
          className="relative my-8 aspect-[16/9] w-full overflow-hidden rounded-md"
        >
          <Image
            src={imgSrc}
            alt=""
            fill
            sizes="(min-width: 740px) 740px, 100vw"
            className="object-cover"
          />
        </div>
      );
      return;
    }

    if (block._type !== "block" || !Array.isArray(block.children)) {
      flushList();
      return;
    }

    const spans = renderSpans(
      block.children,
      block.markDefs ?? [],
      blockIndex
    );

    if (block.listItem === "bullet" || block.listItem === "number") {
      if (!listBuffer || listBuffer.type !== block.listItem) {
        flushList();
        listBuffer = { type: block.listItem, items: [] };
      }
      listBuffer.items.push(<li key={`li-${blockIndex}`}>{spans}</li>);
      return;
    }

    flushList();
    const style = block.style || "normal";

    if (HEADING_STYLES.has(style)) {
      // Every page renders its own h1, so an h1 in body copy becomes an h2.
      const Tag = (style === "h1" ? "h2" : style) as "h2" | "h3" | "h4" | "h5" | "h6";
      nodes.push(
        <Tag key={`block-${blockIndex}`} className={HEADING_CLASSES[style]}>
          {spans}
        </Tag>
      );
      return;
    }

    if (style === "blockquote") {
      nodes.push(
        <blockquote
          key={`block-${blockIndex}`}
          className="my-6 border-l-4 border-[color:var(--accent)] pl-5 italic text-[color:var(--muted)]"
        >
          {spans}
        </blockquote>
      );
      return;
    }

    nodes.push(
      <p key={`block-${blockIndex}`} className="mt-5 first:mt-0">
        {spans}
      </p>
    );
  });

  flushList();
  return nodes;
}
