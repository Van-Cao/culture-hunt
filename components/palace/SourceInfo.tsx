"use client";

import Image from "next/image";
import { ArrowUpRight, Info } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import stationAssets from "@/content/palace/stations/assets.json";
import learningAssets from "@/content/palace/learning-assets.json";
import { getCheckpoints } from "@/lib/palace/checkpoints";
import "./source-info.css";

type AssetSource = {
  src: string;
  credit: string;
  source: string;
  license?: string;
  note?: string;
};

const stationSources: AssetSource[] = Object.entries(stationAssets).map(([src, entry]) => ({ src, ...entry }));
const learningSources: AssetSource[] = Object.values(learningAssets);
const radioPhoto = "/images/stations/tang-ham/m4-may-vo-tuyen-demo.jpg";

export function isRadioSourcePhoto(src: string) {
  return src === radioPhoto;
}

function SourceDetails({ entry }: { entry: AssetSource }) {
  const { t } = useLanguage();
  const [credit, ...details] = entry.credit.split(" · ");
  const license = details.find(value => /^(CC BY|Public domain)/.test(value));
  const year = details.find(value => /^\d{4}$/.test(value)) ??
    entry.source.match(/_(\d{4})-\d{2}-\d{2}(?:_|\.)/)?.[1];
  const cc = license?.match(/^CC BY(-SA)? ([\d.]+)$/);
  const licenseUrl = entry.license ?? (cc ? `https://creativecommons.org/licenses/${cc[1] ? "by-sa" : "by"}/${cc[2]}/` : undefined);
  const supplied = entry.source.startsWith("attachment:");
  const suppliedDocument = credit === "Original question document / supplied illustration";
  const suppliedPhoto = credit === "Tư liệu do người dùng cung cấp";
  const author = suppliedDocument || suppliedPhoto ? null : credit === "Di tích Dinh Độc Lập"
    ? t("Di tích Dinh Độc Lập", "Independence Palace Historic Site")
    : credit;
  return (
    <dl className="source-details">
      <div><dt>{t("Tác giả / đơn vị", "Creator / institution")}</dt><dd>{author ?? t("Không ghi tên", "Not credited in the supplied material")}</dd></div>
      <div><dt>{t("Giấy phép", "License")}</dt><dd>{licenseUrl && license
        ? <a href={licenseUrl} target="_blank" rel="noreferrer">{license}</a>
        : license === "Public domain" ? t("Phạm vi công cộng", "Public domain") : t("Không ghi rõ", "Not specified")}</dd></div>
      <div><dt>{t("Năm", "Year")}</dt><dd>{year ?? t("Không ghi rõ", "Not specified")}</dd></div>
      <div><dt>{t("Nguồn gốc", "Original source")}</dt><dd>{supplied ? (
        suppliedDocument ? t("Minh họa trong tài liệu câu hỏi", "Illustration in the supplied question document")
          : suppliedPhoto ? t("Tư liệu do người dùng cung cấp", "User-supplied material")
          : t("Minh họa của dự án", "Project illustration")
      ) : <a href={entry.source} target="_blank" rel="noreferrer">{t("Mở nguồn gốc", "Open original source")} <ArrowUpRight size={15} aria-hidden="true" /></a>}</dd></div>
      {cc && <div><dt>{t("Cách dùng", "How it is used")}</dt><dd>{entry.note?.match(/crop/i)
        ? t("Ảnh được cắt khung để làm nổi bật chi tiết.", "The image was cropped to show a detail.")
        : t("Ảnh được chuyển định dạng và có thể được cắt khung khi hiển thị.", "The image was converted and may be cropped for display.")}</dd></div>}
      {isRadioSourcePhoto(entry.src) && <div><dt>{t("Cách dùng", "How it is used")}</dt><dd>{t("Khung hiển thị được cắt ở mép trên. Ảnh gốc không thay đổi.", "The display is cropped at the top. The original file is unchanged.")}</dd></div>}
    </dl>
  );
}

export function SourceDirectory() {
  const { locale, t } = useLanguage();
  const references = getCheckpoints(locale).map(checkpoint => ({
    src: checkpoint.photo,
    source: checkpoint.source,
    credit: "Di tích Dinh Độc Lập",
    label: checkpoint.name,
  }));
  const groups: { heading: string; entries: (AssetSource & { label?: string })[] }[] = [
    { heading: t("Ảnh mẫu các trạm", "Checkpoint samples"), entries: references },
    { heading: t("Ảnh và minh họa minigame", "Minigame photos and illustrations"), entries: stationSources },
    { heading: t("Ảnh tư liệu Dinh Độc Lập", "Palace reference photographs"), entries: learningSources },
  ];
  return (
    <details className="profile-section source-directory">
      <summary><Info size={20} aria-hidden="true" />{t("Ghi công & nguồn ảnh", "Credits & image sources")}</summary>
      <p>{t("Ảnh mẫu giúp bạn trải nghiệm hành trình mà không cần có mặt tại Dinh. Dùng ảnh mẫu không xác nhận bạn đã đến địa điểm.", "Sample photos let you explore the journey remotely. Using a sample does not verify that you visited in person.")}</p>
      {groups.map(({ heading, entries }) => (
        <section key={heading}>
          <h3>{heading}</h3>
          <ul>
            {entries.map((entry, index) => (
              <li key={entry.src} className="source-directory-entry">
                <div className="source-directory-thumb" data-radio-crop={isRadioSourcePhoto(entry.src) || undefined}>
                  <Image src={entry.src} alt="" fill sizes="88px" />
                </div>
                <div>
                  <h4>{entry.label || `${heading} · ${index + 1}`}</h4>
                  <SourceDetails entry={entry} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </details>
  );
}
