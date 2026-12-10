"use client";
import { useRef, useState, type PointerEvent } from "react";

/** Native HTML drag handles mouse; pointer capture supplies the same operation on touch screens. */
export function useTouchDrag(drop: (from: number, to: number) => void) {
  const start = useRef<{ index: number; x: number; y: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const [dragging, setDragging] = useState<number | null>(null);
  function onPointerDown(index: number, event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    ignoreClick.current = false;
    start.current = { index, x: event.clientX, y: event.clientY, moved: false };
  }
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const from = start.current;
    if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) < 10) return;
    from.moved = true; setDragging(from.index);
  }
  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const from = start.current;
    start.current = null; setDragging(null);
    if (!from?.moved) return;
    ignoreClick.current = true;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-pf-drop-index]");
    // A finger leaving the game must not drop into another UI surface.
    if (target && target.closest(".pf-game-view") === event.currentTarget.closest(".pf-game-view")) drop(from.index, Number(target.dataset.pfDropIndex));
  }
  function onPointerCancel() { start.current = null; setDragging(null); }
  function consumeClick() { const ignored = ignoreClick.current; ignoreClick.current = false; return ignored; }
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, consumeClick, dragging };
}
