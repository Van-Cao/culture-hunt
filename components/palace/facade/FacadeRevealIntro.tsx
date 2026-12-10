"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import Image from "next/image";
import { facadeAssets } from "@/lib/palace/facade-content";
import { SheetSkeleton } from "../SheetMotion";

// Shared, irregular seams keep all four fragments registered to the same photograph.
// Only transform/opacity change during separation; clip geometry stays constant.
const fragments = [
  "polygon(0% 0%,50% 0%,49.4% 8%,50.7% 15%,49.6% 23%,50.5% 31%,49.5% 40%,50% 50%,41% 49.3%,33% 50.7%,25% 49.4%,17% 50.6%,8% 49.4%,0% 50%)",
  "polygon(50% 0%,100% 0%,100% 50%,92% 50.6%,84% 49.3%,75% 50.7%,67% 49.4%,59% 50.5%,50% 50%,49.5% 40%,50.5% 31%,49.6% 23%,50.7% 15%,49.4% 8%)",
  "polygon(0% 50%,8% 49.4%,17% 50.6%,25% 49.4%,33% 50.7%,41% 49.3%,50% 50%,50.7% 59%,49.3% 67%,50.6% 75%,49.4% 84%,50.6% 92%,50% 100%,0% 100%)",
  "polygon(50% 50%,59% 50.5%,67% 49.4%,75% 50.7%,84% 49.3%,92% 50.6%,100% 50%,100% 100%,50% 100%,50.6% 92%,49.4% 84%,50.6% 75%,49.3% 67%,50.7% 59%)",
];

export default function FacadeRevealIntro({ onComplete, image = facadeAssets.front }: { onComplete: () => void; image?: string }) {
  const [photoUrl, setPhotoUrl] = useState("");
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) onComplete();
  }, [onComplete, reduced]);
  if (reduced) return null;

  return <div className="pf-reveal-intro" data-loaded={Boolean(photoUrl)} aria-hidden="true" onAnimationEnd={event => {
    if (event.target === event.currentTarget) onComplete();
  }}>
    {!photoUrl && <SheetSkeleton />}
    <Image className="pf-intro-master" src={image} alt="" fill sizes="(max-width:700px) 90vw, 650px" priority onLoad={event => setPhotoUrl(event.currentTarget.currentSrc)} onError={onComplete} />
    {photoUrl && fragments.map((clipPath, i) => <div
      key={clipPath}
      className="pf-intro-fragment"
      style={{
        clipPath,
        backgroundImage: `url("${photoUrl}")`,
        "--fragment-x": i % 2 ? "6%" : "-6%",
        "--fragment-y": i < 2 ? "-7%" : "7%",
        "--fragment-turn": i === 0 || i === 3 ? "-4deg" : "4deg",
      } as CSSProperties}
    />)}
  </div>;
}
