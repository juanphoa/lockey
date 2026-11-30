import { useEffect, useLayoutEffect, useRef } from "react";
import { KEY_COUNT, KEYS, keyColor } from "@/lib/scales";

type KeyCarouselProps = {
  selected: number;
  onSelect: (key: number) => void;
  tally: number;
  tallyFading: boolean;
};

export function KeyCarousel({ selected, onSelect, tally, tallyFading }: KeyCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const fromScroll = useRef(false);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  function scrollToIndex(index: number, behavior: ScrollBehavior) {
    const scroller = scrollerRef.current;
    const slot = slotRefs.current[index];
    if (!scroller || !slot) return;
    const scrollerBox = scroller.getBoundingClientRect();
    const slotBox = slot.getBoundingClientRect();
    const delta = slotBox.left + slotBox.width / 2 - (scrollerBox.left + scrollerBox.width / 2);
    scroller.scrollTo({ left: scroller.scrollLeft + delta, behavior });
  }

  useLayoutEffect(() => {
    if (fromScroll.current) {
      fromScroll.current = false;
      return;
    }
    // Wait a frame so container-query padding has resolved.
    const id = requestAnimationFrame(() => scrollToIndex(selected, "auto"));
    return () => cancelAnimationFrame(id);
  }, [selected]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    // Initial center after first paint / CSS padding.
    const boot = requestAnimationFrame(() => {
      requestAnimationFrame(() => scrollToIndex(selectedRef.current, "auto"));
    });

    let frame = 0;
    let settle: number | null = null;
    let touching = false;

    const nearestIndex = () => {
      const scrollerBox = scroller.getBoundingClientRect();
      const center = scrollerBox.left + scrollerBox.width / 2;
      let best = selectedRef.current;
      let bestDist = Infinity;
      slotRefs.current.forEach((slot, index) => {
        if (!slot) return;
        const box = slot.getBoundingClientRect();
        const mid = box.left + box.width / 2;
        const dist = Math.abs(mid - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = index;
        }
      });
      return best;
    };

    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const best = nearestIndex();
        if (best !== selectedRef.current) {
          fromScroll.current = true;
          onSelect(best);
        }
      });
      if (touching) return;
      if (settle != null) window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const best = nearestIndex();
        fromScroll.current = true;
        if (best !== selectedRef.current) onSelect(best);
        scrollToIndex(best, "smooth");
      }, 100);
    };

    const onPointerDown = () => {
      touching = true;
      if (settle != null) window.clearTimeout(settle);
    };
    const onPointerUp = () => {
      touching = false;
      if (settle != null) window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const best = nearestIndex();
        fromScroll.current = true;
        if (best !== selectedRef.current) onSelect(best);
        scrollToIndex(best, "smooth");
      }, 40);
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("pointerdown", onPointerDown);
    scroller.addEventListener("pointerup", onPointerUp);
    scroller.addEventListener("pointercancel", onPointerUp);
    return () => {
      cancelAnimationFrame(boot);
      cancelAnimationFrame(frame);
      if (settle != null) window.clearTimeout(settle);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("pointerdown", onPointerDown);
      scroller.removeEventListener("pointerup", onPointerUp);
      scroller.removeEventListener("pointercancel", onPointerUp);
    };
  }, [onSelect]);

  function goTo(index: number) {
    fromScroll.current = true;
    onSelect(index);
    requestAnimationFrame(() => scrollToIndex(index, "smooth"));
  }

  return (
    <div
      ref={scrollerRef}
      data-key-carousel
      className="key-carousel"
      role="listbox"
      aria-label="Color and scale"
      aria-activedescendant={`key-swatch-${selected}`}
    >
      <div className="key-carousel-track">
        {KEYS.map((key, index) => {
          const isSelected = index === selected;
          return (
            <button
              key={key.id}
              id={`key-swatch-${index}`}
              ref={(el) => {
                slotRefs.current[index] = el;
              }}
              type="button"
              role="option"
              aria-selected={isSelected}
              aria-label={`${key.name} (${key.id})`}
              className={`key-slot${isSelected ? " is-selected" : ""}`}
              onClick={() => goTo(index)}
            >
              <span className="key-swatch" style={{ backgroundColor: keyColor(index) }}>
                {isSelected && tally > 0 && (
                  <span
                    data-tally={tally}
                    className={`key-swatch-tally${tallyFading ? " is-done" : ""}`}
                    aria-live="polite"
                  >
                    {tally}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <span className="sr-only">
        {KEY_COUNT} keys. Selected key is centered and larger. Swipe or tap to change.
      </span>
    </div>
  );
}
