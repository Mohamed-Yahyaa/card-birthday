import type { ElementType, ReactNode } from "react";

interface SplitTextProps {
  text: string;
  /** chars: per-letter spans (class "char"). words: per-word spans (class "word"). */
  by?: "chars" | "words";
  as?: ElementType;
  className?: string;
  charClassName?: string;
}

/**
 * Splits text into inline-block spans for GSAP reveals, keeping words intact so
 * lines wrap naturally, and exposing the full sentence to screen readers.
 */
export function SplitText({ text, by = "chars", as: Tag = "span", className = "", charClassName = "" }: SplitTextProps) {
  const words = text.split(" ");
  const content: ReactNode[] = words.map((word, wi) => {
    const inner =
      by === "chars"
        ? Array.from(word).map((ch, ci) => (
            <span key={ci} className={`char inline-block will-change-transform ${charClassName}`}>
              {ch}
            </span>
          ))
        : word;
    return (
      <span key={wi} className={`${by === "words" ? "word" : ""} inline-block whitespace-nowrap will-change-transform`}>
        {inner}
        {wi < words.length - 1 ? <span className="inline-block">&nbsp;</span> : null}
      </span>
    );
  });

  return (
    <Tag className={className} aria-label={text}>
      <span aria-hidden>{content}</span>
    </Tag>
  );
}
