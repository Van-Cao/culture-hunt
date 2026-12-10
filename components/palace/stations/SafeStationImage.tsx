"use client";
import Image from "next/image";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ImageOff } from "lucide-react";
import credits from "@/content/palace/stations/assets.json";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { isRadioSourcePhoto } from "../SourceInfo";
import ZoomableImage from "../ZoomableImage";

export function stationImageSize(src: string) {
  const entry = (credits as Record<string, { width: number; height: number }>)[src];
  return { width: entry?.width || 1600, height: entry?.height || 1000 };
}

export default function SafeStationImage({ src, alt, className = "", children, sizes, frame }: { src: string; alt: string; className?: string; children?: ReactNode; sizes?: string; frame?: "thumbnail" | "observation" }) {
  const { t } = useLanguage();
  const [failedSrc, setFailedSrc] = useState("");
  const [loadedSrc, setLoadedSrc] = useState("");
  const size = stationImageSize(src);
  return <div className={`station-image ${frame ? "palace-image-frame" : ""} ${frame ? "palace-image-frame--" + frame : ""} ${className}`} data-radio-crop={isRadioSourcePhoto(src) || undefined} data-load-state={sizes && loadedSrc !== src && failedSrc !== src ? "loading" : undefined}>
    {failedSrc === src ? <div className="station-image-fallback" role="img" aria-label={alt || t("Không tải được ảnh", "Image unavailable")}><ImageOff aria-hidden="true" size={28}/><strong>{alt || t("Không tải được ảnh", "Image unavailable")}</strong></div>
      : <Image src={src} alt={alt} {...size} sizes={sizes} unoptimized={!sizes} onLoad={sizes ? () => setLoadedSrc(src) : undefined} onError={() => setFailedSrc(src)} />}
    {children}
  </div>;
}
export function ZoomableStationImage({ src, alt, large = false, compact = false, inlineFocus }: {
  src: string;
  alt: string;
} & Pick<ComponentProps<typeof ZoomableImage>, "large" | "compact" | "inlineFocus">) {
  return <div className="observation-source-frame">
    <ZoomableImage src={src} alt={alt} large={large} compact={compact} inlineFocus={inlineFocus} {...stationImageSize(src)} />
  </div>;
}
