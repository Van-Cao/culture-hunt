"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Award, BookOpen, ChevronRight, CloudCheck, Compass, Flag, Heart, History, LoaderCircle, LogOut, MapPin, ShieldCheck, WifiOff, Zap } from "lucide-react";
import type { PalaceGame } from "@/components/palace/usePalaceJourney";
import { SourceDirectory } from "@/components/palace/SourceInfo";
import { atlasBadges, atlasDestinations } from "@/lib/atlas/model";
import { getCheckpoints } from "@/lib/palace/checkpoints";
import { passportStamps } from "@/lib/passport/model";
import Stamp, { StampInkFilter } from "@/components/passport/Stamp";
import type { Place } from "./game-data";
import { useAccount } from "./AccountProvider";
import { useLanguage } from "./LanguageProvider";
import "./account.css";

type Props = {
  game: PalaceGame;
  campusProgress: number;
  savedCount: number;
  bookmarkCount: number;
  progressError: boolean;
  places: Place[];
  onExplore: (place: Place["id"]) => void;
  onCollection: (tab?: "map" | "badges" | "journal" | "saved") => void;
  onAccount: () => void;
};

export default function ExplorerProfile({ game, campusProgress, savedCount, bookmarkCount, progressError, places, onExplore, onCollection, onAccount }: Props) {
  const { t, locale } = useLanguage();
  const { data: session, signOut, error: accountError } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const user = session?.user;
  const discovered = game.state?.discovered.length || 0;
  const completed = discovered + campusProgress;
  const xp = (game.state?.xp || 0) + campusProgress * 150;
  const loaded = Boolean(game.state);
  const failed = progressError || Boolean(game.error || accountError);
  const runs = game.state?.runs || [];
  const active = runs.find(run => run.id === game.state?.activeRunId);
  const stamps = passportStamps(game.state);
  const stampCount = stamps.filter(stamp => stamp.done).length;
  const nextIndex = stamps.findIndex(stamp => !stamp.done);
  const nextStop = nextIndex < 0 ? null : getCheckpoints(locale)[nextIndex];
  const badges = atlasBadges(atlasDestinations(locale, game.state, campusProgress), locale);
  const badgeCount = badges.filter(badge => badge.earned).length;
  async function logout() {
    if (busy) return;
    setBusy(true); setError("");
    try { await signOut(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Chưa đăng xuất được. / Could not sign out."); }
    finally { setBusy(false); }
  }
  return <div className="explorer-profile">
    {game.error && <div className="progress-sync-error" role="alert"><p>{t("Chưa tải được nhật ký tại Dinh. Hãy kết nối lại để xem tiến độ.", "Could not load your Palace journal. Reconnect to see your progress.")}</p><button onClick={() => void game.reload()}>{t("Thử lại", "Retry")}</button></div>}
    <div className="profile-page-title"><div><span className="profile-kicker">CULTURE HUNT / {t("CÁ NHÂN", "PROFILE")}</span><h1>{t("Hành trình mang tên bạn.", "A journey of your own.")}</h1><p>{t("Những nơi đã đến. Những điều còn nhớ.", "The places you discover. The stories you keep.")}</p></div></div>

    <section className="explorer-ticket" aria-label={t("Vé khám phá", "Explorer ticket")}>
      <StampInkFilter />
      <div className="ticket-main">
        <div className="ticket-topline"><span><Compass aria-hidden="true" size={17} />{t("VÉ KHÁM PHÁ", "EXPLORER TICKET")} · CULTURE HUNT</span><span className="ticket-membership">{user ? t("THÀNH VIÊN", "MEMBER") : t("KHÁCH", "GUEST")}</span></div>
        <div className="ticket-person">
          <div className="ticket-avatar" aria-hidden="true">{user ? user.name.trim().charAt(0).toLocaleUpperCase(locale) : <UserCompass />}</div>
          <div><span className="ticket-label">{t("Người khám phá", "Explorer")}</span><h2>{user?.name || t("Khách", "Guest")}</h2><p className="ticket-email">{user?.email || t("Đăng nhập để ghi tên bạn lên vé.", "Sign in to put your name on this ticket.")}</p></div>
        </div>
        <dl className="ticket-fields">
          <div><dt>{t("Điểm đến", "Destination")}</dt><dd>{t("Dinh Độc Lập", "Independence Palace")}</dd></div>
          <div><dt>{t("Con dấu", "Stamps")}</dt><dd>{loaded ? `${stampCount}/${stamps.length}` : "—"}</dd></div>
          <div><dt>{t("Điểm kinh nghiệm", "Experience")}</dt><dd>{loaded ? `${xp} XP` : "—"}</dd></div>
          <div><dt>{t("Trạm kế tiếp", "Next stop")}</dt><dd>{!loaded ? "—" : nextStop ? nextStop.name : t("Đã đi hết", "All done")}</dd></div>
        </dl>
        <div className={`ticket-sync ${failed ? "has-error" : ""}`} role="status">{failed ? <WifiOff aria-hidden="true" size={16} /> : user ? <CloudCheck aria-hidden="true" size={17} /> : <ShieldCheck aria-hidden="true" size={17} />}<span>{failed ? t("Chưa kết nối được tiến độ. Hãy thử lại.", "Progress connection unavailable. Please retry.") : !loaded ? t("Đang tải tiến độ…", "Loading progress…") : user ? t("Tiến độ được lưu vào tài khoản", "Progress saved to your account") : t("Đang lưu theo trình duyệt này", "Saved for this browser")}</span></div>
      </div>
      <div className="ticket-stub">
        <span className="profile-kicker">{t("CÂU CHUYỆN TIẾP THEO", "YOUR NEXT STORY")}</span>
        <h3>{stampCount === stamps.length ? t("Bạn đã đủ 5 con dấu ở Dinh.", "You have all 5 Palace stamps.") : active ? t("Viết tiếp hành trình ở Dinh.", "Continue your Palace story.") : t("Bắt đầu hành trình ở Dinh.", "Begin your Palace journey.")}</h3>
        <div className="ticket-stamps" role="img" aria-label={t(`${stampCount} trên ${stamps.length} con dấu`, `${stampCount} of ${stamps.length} stamps`)}>
          {stamps.map(stamp => <span key={stamp.id} className={stamp.done ? "is-done" : undefined}><Stamp id={stamp.id} locale={locale} empty={!stamp.done} label="" /></span>)}
        </div>
        <button onClick={() => onExplore("palace")}>{active ? t("Tiếp tục khám phá", "Continue exploring") : t("Bắt đầu khám phá", "Start exploring")}<ArrowRight aria-hidden="true" size={17} /></button>
        <span className="ticket-barcode" aria-hidden="true" />
      </div>
    </section>

    {!user && <div className="profile-guest-note"><div><ShieldCheck aria-hidden="true" size={23} /><div><strong>{t("Giữ dấu ấn, kể cả khi đổi thiết bị.", "Take your discoveries to another device.")}</strong><p>{t("Tạo tài khoản để mang theo tiến độ khách và các câu chuyện đã lưu.", "Create an account to keep your guest progress and saved stories together.")}</p></div></div><button onClick={onAccount}>{t("Đăng nhập / Đăng ký", "Sign in / Join")}<ArrowRight aria-hidden="true" size={16} /></button></div>}

    <dl className="profile-stats">
      {[{ Icon: Zap, value: loaded ? xp : "—", label: t("XP tích lũy", "Lifetime XP") }, { Icon: Flag, value: loaded ? `${completed}/9` : "—", label: t("Điểm đã khám phá", "Checkpoints unlocked") }, { Icon: BookOpen, value: bookmarkCount, label: t("Câu chuyện đã lưu", "Bookmarked stories") }, { Icon: Heart, value: savedCount, label: t("Điểm đến yêu thích", "Saved destinations") }].map(({ Icon, value, label }) => <div key={label}><dt><Icon size={18} />{label}</dt><dd>{value}</dd></div>)}
    </dl>

    <div className="profile-grid">
      <section className="profile-section profile-journeys" aria-labelledby="profile-journeys-title"><div className="profile-section-heading"><div><span className="profile-kicker">01 / {t("ĐI ĐỂ HIỂU", "GO TO DISCOVER")}</span><h2 id="profile-journeys-title">{t("Hành trình của tôi", "My journeys")}</h2></div><MapPin aria-hidden="true" size={22} /></div>
        <div className="profile-destinations">{places.map(place => {
          const count = place.id === "palace" ? discovered : campusProgress;
          return <button className="profile-destination" key={place.id} onClick={() => onExplore(place.id)}><div className="profile-place-image"><Image src={place.coverImage} alt="" fill sizes="88px" /></div><span className="profile-place-copy"><strong>{place.shortName}</strong><span>{count === place.missions.length ? t("Đã hoàn thành hành trình", "Journey completed") : count > 0 ? t("Câu chuyện vẫn đang tiếp diễn", "Your story is still unfolding") : t("Sẵn sàng cho dấu ấn đầu tiên", "Ready for your first discovery")}</span><span className="profile-place-progress"><span role="progressbar" aria-label={place.shortName} aria-valuenow={count} aria-valuemin={0} aria-valuemax={place.missions.length}><i style={{ width: `${count / place.missions.length * 100}%` }} /></span><b>{count}/{place.missions.length}</b></span></span><ChevronRight aria-hidden="true" size={19} /></button>;
        })}</div>
        <button className="profile-section-link" onClick={() => onCollection("map")}>{t("Mở bản đồ dấu ấn", "Open my discovery map")}<ArrowRight aria-hidden="true" size={17} /></button>
      </section>
      <section className="profile-section profile-collection-summary" aria-labelledby="profile-collection-title">
        <div className="profile-section-heading"><div><span className="profile-kicker">02 / {t("NHỮNG ĐIỀU GIỮ LẠI", "WHAT YOU KEEP")}</span><h2 id="profile-collection-title">{t("Dấu ấn của bạn", "Your discoveries")}</h2></div><BookOpen aria-hidden="true" size={22} /></div>
        <p className="profile-collection-intro">{t("Con dấu, câu chuyện và nhật ký được giữ cùng nhau trong Dấu ấn.", "Your stamps, stories and journey log live together in Collection.")}</p>
        <div className="profile-collection-links">
          <button onClick={() => onCollection("badges")}><Award aria-hidden="true" size={22} /><span><strong>{t("Huy hiệu đã nhận", "Earned badges")}</strong><small>{loaded ? `${badgeCount}/${badges.length}` : "—"} {t("huy hiệu · Xem và chia sẻ", "badges · View and share")}</small></span><ArrowRight aria-hidden="true" size={18} /></button>
          <button onClick={() => onCollection("journal")}><History aria-hidden="true" size={22} /><span><strong>{t("Nhật ký khám phá", "Journey log")}</strong><small>{loaded ? `${runs.length} ${t("lượt chơi tại Dinh", "Palace runs")}` : t("Đang tải…", "Loading…")}</small></span><ArrowRight aria-hidden="true" size={18} /></button>
          <button onClick={() => onCollection("saved")}><Heart aria-hidden="true" size={22} /><span><strong>{t("Những điều đã lưu", "Saved discoveries")}</strong><small>{savedCount + bookmarkCount} {t("địa điểm và câu chuyện", "places and stories")}</small></span><ArrowRight aria-hidden="true" size={18} /></button>
        </div>
      </section>
    </div>

    <SourceDirectory />
    <div className="profile-account-footer"><div><ShieldCheck aria-hidden="true" size={19} /><p>{user ? t("Đăng nhập cùng tài khoản để tiếp tục trên thiết bị khác.", "Sign in with this account to continue on another device.") : t("Đăng nhập để giữ hành trình khi đổi trình duyệt.", "Sign in to keep your journey across browsers.")}</p></div>{user && <button className="profile-signout" disabled={busy} onClick={() => void logout()}>{busy ? <LoaderCircle aria-hidden="true" className="spin" size={17} /> : <LogOut aria-hidden="true" size={17} />}{busy ? t("Đang đăng xuất…", "Signing out…") : t("Đăng xuất", "Sign out")}</button>}</div>
    {error && <p className="account-status account-error" role="alert">{error.split(" / ")[locale === "en" ? 1 : 0] || error}</p>}
  </div>;
}

function UserCompass() { return <Compass aria-hidden="true" size={34} strokeWidth={1.3} />; }
