"""Collect official Dinh Doc Lap reference candidates with stable IDs and provenance."""
import hashlib
import importlib.util
import json
import re
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from PIL import Image, ImageDraw, ImageOps

spec = importlib.util.spec_from_file_location("collector", Path(__file__).with_name("collect-palace-images.py"))
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)

ARTICLE_PAGES = [
    {
        "url": "https://dinhdoclap.gov.vn/anh-dinh-doc-lap-noi-luu-giu-dau-an-sau-50-nam-giai-phong/",
        "slug": "article",
        "split_group": "official-article-session",
        "author": "See official article / original photo credit",
    },
    {
        "url": "https://dinhdoclap.gov.vn/kien-truc-dinh-doc-lap/",
        "slug": "arch",
        "split_group": "official-architecture-session",
        "author": "Dinh Doc Lap official architecture page",
    },
    {
        "url": "https://dinhdoclap.gov.vn/ghe-tham-dinh-doc-lap-nhung-ngay-thang-4-lich-su/",
        "slug": "april",
        "split_group": "official-april-vgp-le-anh",
        "author": "VGP / Le Anh (official Dinh Doc Lap feature)",
    },
    {
        "url": "https://dinhdoclap.gov.vn/trung-bay/hinh-anh/",
        "slug": "display",
        "split_group": "official-display-gallery",
        "author": "Dinh Doc Lap exhibition gallery",
    },
    {
        "url": "https://dinhdoclap.gov.vn/doi-moi-lo-trinh-tham-quan/",
        "slug": "route",
        "split_group": "official-route-article",
        "author": "Dinh Doc Lap official route article",
    },
    {
        "url": "https://dinhdoclap.gov.vn/tham-quan/",
        "slug": "visit",
        "split_group": "official-visit-page",
        "author": "Dinh Doc Lap official visit page",
    },
    {
        "url": "https://dinhdoclap.gov.vn/dinh-doc-lap-bieu-tuong-hoa-binh-giua-long-do-thi-hien-dai/",
        "slug": "peace",
        "split_group": "official-peace-essay",
        "author": "Dinh Doc Lap official peace feature",
    },
    {
        "url": "https://dinhdoclap.gov.vn/dau-tich-su-kien-nem-bom-dinh-doc-lap-ngay-08-04-1975/",
        "slug": "bombing",
        "split_group": "official-bombing-article",
        "author": "Dinh Doc Lap official bombing traces article",
    },
]

SKIP_TOKENS = ("logo", "icon", "avatar", "qr-code", "qrcode", "banner", "widget", "favicon")
WP_DIM_RE = re.compile(r"-(\d+x\d+)(?=\.(?:jpe?g|png|webp)$)", re.IGNORECASE)


def canonical_media_url(url: str) -> str:
    """Normalize WordPress upload URLs by stripping resized dimension suffixes."""
    parts = urlsplit(url)
    path = WP_DIM_RE.sub("", parts.path)
    return f"{parts.scheme}://{parts.netloc}{path}"


def best_srcset_url(srcset: str, base_url: str) -> str | None:
    """Pick the highest-width image candidate from an HTML srcset attribute."""
    best_url, best_w = None, -1
    for item in (srcset or "").split(","):
        tokens = item.strip().split()
        if not tokens:
            continue
        candidate = urljoin(base_url, tokens[0])
        width = 0
        if len(tokens) > 1 and tokens[1].endswith("w"):
            try:
                width = int(tokens[1][:-1])
            except ValueError:
                width = 0
        if width >= best_w:
            best_w = width
            best_url = candidate
    return best_url


class ArticleImages(HTMLParser):
    """Extract images, links, and nearby captions from official WordPress article bodies."""

    def __init__(self, base_url: str):
        super().__init__()
        self.base_url = base_url
        self.images: list[dict] = []
        self._link_stack: list[str] = []
        self._in_figure = False
        self._in_figcaption = False
        self._figcaption_buf: list[str] = []
        self._figure_img_indices: list[int] = []
        self._skip_depth = 0

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        cls = (attrs_dict.get("class") or "").lower()
        if tag in ("header", "footer", "nav", "aside") or any(
            k in cls for k in ("related", "sidebar", "site-header", "site-footer", "breadcrumb", "menu")
        ):
            self._skip_depth += 1
            return
        if self._skip_depth > 0:
            self._skip_depth += 1
            return

        if tag == "a":
            href = attrs_dict.get("href", "")
            self._link_stack.append(urljoin(self.base_url, href) if href else "")
        elif tag == "figure":
            self._in_figure = True
            self._figcaption_buf = []
            self._figure_img_indices = []
        elif tag == "figcaption" and self._in_figure:
            self._in_figcaption = True
        elif tag == "img":
            raw_src = (
                attrs_dict.get("data-full-url")
                or attrs_dict.get("data-orig-file")
                or attrs_dict.get("data-large-file")
                or best_srcset_url(attrs_dict.get("srcset") or attrs_dict.get("data-srcset") or "", self.base_url)
                or attrs_dict.get("data-src")
                or attrs_dict.get("data-lazy-src")
                or attrs_dict.get("data-original")
                or attrs_dict.get("src")
                or ""
            )
            if not raw_src or raw_src.startswith("data:"):
                return
            img_url = urljoin(self.base_url, raw_src)
            if "/wp-content/uploads/" not in img_url:
                return
            if any(tok in img_url.lower() for tok in SKIP_TOKENS):
                return
            link_url = self._link_stack[-1] if self._link_stack else ""
            if link_url and "/wp-content/uploads/" in link_url and re.search(r"\.(?:jpe?g|png|webp)$", urlsplit(link_url).path, re.I):
                download_url = link_url
            else:
                download_url = img_url
            idx = len(self.images)
            self.images.append({
                "download_url": download_url,
                "fallback_url": img_url,
                "canonical_url": canonical_media_url(download_url),
                "alt": (attrs_dict.get("alt") or "").strip(),
                "title": (attrs_dict.get("title") or "").strip(),
                "caption": "",
            })
            if self._in_figure:
                self._figure_img_indices.append(idx)

    def handle_endtag(self, tag):
        if self._skip_depth > 0:
            self._skip_depth -= 1
            return
        if tag == "a" and self._link_stack:
            self._link_stack.pop()
        elif tag == "figcaption":
            self._in_figcaption = False
        elif tag == "figure":
            caption = " ".join("".join(self._figcaption_buf).split())
            if caption:
                for idx in self._figure_img_indices:
                    self.images[idx]["caption"] = caption
            self._in_figure = False
            self._figcaption_buf = []
            self._figure_img_indices = []

    def handle_data(self, data):
        if self._skip_depth == 0 and self._in_figcaption:
            self._figcaption_buf.append(data)


def fetch_image_bytes(record: dict) -> bytes:
    """Fetch full-resolution image bytes with fallback to canonical or original src URL."""
    candidates = [record["download_url"]]
    canon = record.get("canonical_url")
    if canon and canon not in candidates:
        candidates.insert(0, canon)
    fb = record.get("fallback_url")
    if fb and fb not in candidates:
        candidates.append(fb)
    last_err = None
    for url in candidates:
        try:
            resp = c.get(url)
            record["resolved_url"] = url
            return resp.content
        except Exception as err:
            last_err = err
    raise last_err


def save(record: dict) -> dict:
    """Download an official image safely, skip tiny icons, and record immutable hashes."""
    path = c.OUT / "candidates/official" / (record["id"] + ".jpg")
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        if not path.exists():
            raw = fetch_image_bytes(record)
            with Image.open(BytesIO(raw)) as source:
                if min(source.size) < 320:
                    record["download_error"] = f"Skipped small image {source.size[0]}x{source.size[1]}"
                    record["review_status"] = "skipped_small"
                    return record
                image = ImageOps.exif_transpose(source).convert("RGB")
                image.thumbnail((1280, 1280))
                image.save(path, quality=90)
        raw_bytes = path.read_bytes()
        record["file_sha256"] = hashlib.sha256(raw_bytes).hexdigest()
        with Image.open(path) as image:
            rgb = image.convert("RGB")
            record["width"], record["height"] = rgb.size
            record["pixel_sha256"] = hashlib.sha256(rgb.tobytes()).hexdigest()
        record.setdefault("review_status", "pending")
        record.setdefault("label", None)
        record["local_path"] = path.relative_to(c.OUT).as_posix()
        record["rights_status"] = "reuse_license_not_verified"
    except Exception as error:
        record["download_error"] = str(error)[:200]
    return record


def main():
    c.OUT.mkdir(parents=True, exist_ok=True)
    manifest_path = c.OUT / "official-manifest.json"
    existing = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else []

    # Preserve existing official-scene_* records and existing URL->ID assignments.
    records: list[dict] = []
    existing_by_url: dict[str, dict] = {}
    existing_by_canon: dict[str, dict] = {}
    seen_ids: set[str] = set()

    for rec in existing:
        if rec["id"].startswith("official-scene_"):
            records.append(rec)
            seen_ids.add(rec["id"])
        elif rec["id"].startswith("official-"):
            url = rec.get("download_url", "")
            existing_by_url[url] = rec
            canon = canonical_media_url(url) if url else ""
            if canon:
                existing_by_canon[canon] = rec

    # Keep all previously recorded article items first in exact order so IDs remain immutable.
    seen_canon_urls: set[str] = set()
    for rec in existing:
        if rec["id"].startswith("official-article-") or (rec["id"].startswith("official-") and not rec["id"].startswith("official-scene_")):
            if rec["id"] not in seen_ids:
                updated = save(dict(rec))
                records.append(updated)
                seen_ids.add(updated["id"])
                if rec.get("download_url"):
                    seen_canon_urls.add(canonical_media_url(rec["download_url"]))

    for page_cfg in ARTICLE_PAGES:
        page_url = page_cfg["url"]
        try:
            html_text = c.get(page_url).text
        except Exception as err:
            print(f"Failed to fetch {page_url}: {err}", flush=True)
            continue
        parser = ArticleImages(page_url)
        parser.feed(html_text)
        added = 0
        for item in parser.images:
            canon = item["canonical_url"]
            dl_url = item["download_url"]
            if dl_url in existing_by_url or canon in existing_by_canon or canon in seen_canon_urls:
                # Enrich caption/alt if missing on an existing entry without touching its ID or path.
                match = existing_by_url.get(dl_url) or existing_by_canon.get(canon)
                if match:
                    for rec in records:
                        if rec["id"] == match["id"]:
                            if not rec.get("description") and (item["caption"] or item["alt"]):
                                rec["description"] = item["caption"] or item["alt"]
                            rec.setdefault("canonical_url", canon)
                seen_canon_urls.add(canon)
                continue
            seen_canon_urls.add(canon)
            url_hash = hashlib.sha256(canon.encode("utf-8")).hexdigest()[:8]
            new_id = f"official-{page_cfg['slug']}-{url_hash}"
            if new_id in seen_ids:
                continue
            desc = " | ".join(part for part in (item["caption"], item["alt"], item["title"]) if part)
            rec = {
                "id": new_id,
                "source_page": page_url,
                "download_url": dl_url,
                "fallback_url": item["fallback_url"],
                "canonical_url": canon,
                "description": desc,
                "suggested_label": None,
                "split_group": page_cfg["split_group"],
                "author": page_cfg["author"],
                "license": None,
                "transformations": "Resized to maximum 1280px, JPEG quality 90",
            }
            rec = save(rec)
            records.append(rec)
            seen_ids.add(new_id)
            if rec.get("local_path"):
                added += 1
        print(f"Official page {page_cfg['slug']}: +{added} new images", flush=True)
        c.write_json(manifest_path, records)

    c.write_json(manifest_path, records)
    available = [r for r in records if r.get("local_path")]
    for start in range(0, len(available), 40):
        sheet = Image.new("RGB", (1200, 8 * 150), "white")
        draw = ImageDraw.Draw(sheet)
        for i, record in enumerate(available[start:start + 40]):
            with Image.open(c.OUT / record["local_path"]) as source:
                x, y = (i % 5) * 240, (i // 5) * 150
                sheet.paste(ImageOps.contain(source, (232, 110)), (x, y))
                short = record["id"].replace("official-", "")
                draw.text((x, y + 112), short[:33], fill="black")
                draw.text((x, y + 125), short[33:66], fill="black")
        sheet.save(c.OUT / f"official-review-{start // 40 + 1:02}.jpg", quality=90)
    print("Total official downloaded candidates:", len(available), flush=True)


if __name__ == "__main__":
    main()
