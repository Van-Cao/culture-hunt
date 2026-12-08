"""Collect independent CC/public Flickr and Openverse Palace photo candidates with author groups."""
import hashlib
import importlib.util
import json
import re
import time
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps

spec = importlib.util.spec_from_file_location("collector", Path(__file__).with_name("collect-palace-images.py"))
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)

OUT = c.OUT
FOLDER = OUT / "candidates/community"
MANIFEST = OUT / "community-manifest.json"

FLICKR_TAGS = [
    ("reunificationpalace,bunker", "all"),
    ("reunification,palace,bunker", "all"),
    ("independence,palace,bunker", "all"),
    ("reunification,palace,basement", "all"),
    ("independence,palace,basement", "all"),
    ("reunification,palace,corridor", "all"),
    ("independence,palace,corridor", "all"),
    ("reunification,palace,communications", "all"),
    ("independence,palace,communications", "all"),
    ("reunification,palace,teletype", "all"),
    ("reunification,palace,telegraph", "all"),
    ("reunification,palace,radio", "all"),
    ("reunification,palace,warroom", "all"),
    ("reunification,palace,helicopter", "all"),
    ("independence,palace,helicopter", "all"),
    ("reunification,palace,cabinet", "all"),
    ("independence,palace,cabinet", "all"),
    ("reunification,palace,reception", "all"),
    ("independence,palace,reception", "all"),
    ("dinhdoclap", "all"),
    ("reunificationpalace,teletype", "all"),
    ("reunificationpalace,basement", "all"),
    ("reunificationpalace,communications", "all"),
    ("independencepalace,teletype", "all"),
    ("independencepalace,communications", "all"),
    ("independencepalace,corridor", "all"),
    ("saigon,bunker", "all"),
    ("hochiminhcity,bunker", "all"),
    ("hochiminh,bunker", "all"),
    ("reunification,bunker", "all"),
    ("independence,bunker", "all"),
    ("reunification,palace,underground", "all"),
    ("independence,palace,underground", "all"),
    ("reunification,palace,radio,bunker", "all"),
    ("reunification,palace,facade", "all"),
    ("independence,palace,facade", "all"),
    ("teletype,saigon", "all"),
    ("teletype,vietnam", "all"),
    ("teleprinter,vietnam", "all"),
    ("teleprinter,saigon", "all"),
    ("reunification,palace,command", "all"),
    ("independence,palace,command", "all"),
    ("reunification,palace,map", "all"),
    ("independence,palace,map", "all"),
    ("reunification,palace,secret", "all"),
    ("independence,palace,secret", "all"),
    ("reunificationpalace,war", "all"),
    ("independencepalace,war", "all"),
    ("reunification,palace,1975", "all"),
    ("independence,palace,1975", "all"),
    ("reunification,palace,radio", "all"),
    ("independence,palace,radio", "all"),
    ("saigon,palace,bunker", "all"),
    ("vietnam,palace,bunker", "all"),
    ("reunification,palace,hallway", "all"),
    ("independence,palace,hallway", "all"),
]

OPENVERSE_QUERIES = [
    "Reunification Palace bunker",
    "Independence Palace bunker",
    "Reunification Palace basement",
    "Reunification Palace corridor",
    "Reunification Palace communications",
    "Reunification Palace cabinet",
    "Reunification Palace reception",
    "Reunification Palace helicopter",
    "Reunification Palace war room",
    "Independence Palace war room",
    "Reunification Palace command",
    "Independence Palace communications",
    "Reunification Palace radio",
    "Independence Palace radio",
    "Saigon bunker",
    "Reunification Palace Saigon",
    "Independence Palace Saigon",
]


def flickr_candidates() -> list[dict]:
    """Fetch public Flickr feed candidates for Palace tags."""
    items_by_id: dict[str, dict] = {}
    for tags, mode in FLICKR_TAGS:
        time.sleep(0.25)
        try:
            resp = c.SESSION.get(
                "https://www.flickr.com/services/feeds/photos_public.gne",
                params={"tags": tags, "tagmode": mode, "format": "json", "nojsoncallback": 1},
                timeout=25,
            )
            if resp.status_code != 200:
                continue
            data = resp.json()
        except Exception as err:
            print("Flickr feed error:", tags, err, flush=True)
            continue
        for it in data.get("items", []):
            link = it.get("link", "")
            m = re.search(r"/photos/[^/]+/(\d+)/?", link)
            pid = m.group(1) if m else hashlib.sha256(link.encode()).hexdigest()[:12]
            cid = f"flickr-{pid}"
            if cid in items_by_id:
                continue
            media_m = it.get("media", {}).get("m", "")
            # Upgrade _m.jpg to large (_b.jpg) with fallback to _c/_z/_m
            dl_urls = []
            if media_m.endswith("_m.jpg"):
                base = media_m[:-6]
                dl_urls = [base + "_b.jpg", base + "_c.jpg", base + "_z.jpg", media_m]
            elif media_m:
                dl_urls = [media_m]
            author_id = it.get("author_id") or "unknown"
            author_raw = it.get("author") or author_id
            m_name = re.search(r'\("([^"]+)"\)', author_raw)
            author_name = m_name.group(1) if m_name else author_raw
            items_by_id[cid] = {
                "id": cid,
                "source": "flickr_feed",
                "query_tag": tags,
                "source_page": link,
                "download_url": dl_urls[0] if dl_urls else "",
                "fallback_urls": dl_urls[1:],
                "description": f"{it.get('title', '')} | tags: {it.get('tags', '')}",
                "author": author_name,
                "author_id": author_id,
                "license": "Flickr public feed (rights_status unverified)",
                "rights_status": "reuse_license_not_verified",
                "split_group": "flickr-author-" + hashlib.sha256(author_id.encode()).hexdigest()[:16],
                "label": None,
                "review_status": "pending",
            }
    return list(items_by_id.values())


def openverse_candidates() -> list[dict]:
    """Fetch CC-licensed Openverse candidates for Palace queries."""
    items_by_id: dict[str, dict] = {}
    for query in OPENVERSE_QUERIES:
        for page in (1, 2):
            time.sleep(0.4)
            try:
                resp = c.SESSION.get(
                    "https://api.openverse.org/v1/images/",
                    params={"q": query, "page_size": 20, "page": page},
                    timeout=25,
                )
                if resp.status_code != 200:
                    break
                results = resp.json().get("results", [])
                if not results:
                    break
            except Exception as err:
                print("Openverse error:", query, err, flush=True)
                break
            for it in results:
                title_and_tags = " ".join([
                    it.get("title") or "",
                    " ".join(t.get("name", "") for t in (it.get("tags") or [])),
                ]).lower()
                # Skip clearly unrelated results (e.g. Topkapi Palace / England)
                if not any(k in title_and_tags for k in ("palace", "saigon", "ho chi minh", "vietnam", "bunker", "dinh", "war room", "reunification", "independence")):
                    continue
                if any(bad in title_and_tags for bad in ("sultan", "topkapi", "harem", "birminghan", "birmingham", "buckingham", "versailles")):
                    continue
                oid = (it.get("id") or "")[:12]
                cid = f"openverse-{oid}"
                if cid in items_by_id:
                    continue
                creator = (it.get("creator") or it.get("source") or oid).strip()
                # Match Flickr author group if URL is staticflickr and creator looks like Flickr handle
                source_url = it.get("foreign_landing_url") or it.get("url") or ""
                dl_url = it.get("url") or ""
                items_by_id[cid] = {
                    "id": cid,
                    "source": f"openverse_{it.get('source', 'web')}",
                    "query_tag": query,
                    "source_page": source_url,
                    "download_url": dl_url,
                    "fallback_urls": [it.get("thumbnail")] if it.get("thumbnail") else [],
                    "description": f"{it.get('title', '')} | creator: {creator}",
                    "author": creator,
                    "license": f"{it.get('license', '')} {it.get('license_version', '')}".strip(),
                    "rights_status": "open_license" if it.get("license") else "reuse_license_not_verified",
                    "split_group": "openverse-creator-" + hashlib.sha256(creator.lower().encode()).hexdigest()[:16],
                    "label": None,
                    "review_status": "pending",
                }
    return list(items_by_id.values())


def main():
    FOLDER.mkdir(parents=True, exist_ok=True)
    existing = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else []
    by_id = {r["id"]: r for r in existing}
    candidates = flickr_candidates() + openverse_candidates()
    print(f"Discovered {len(candidates)} community candidates", flush=True)
    for rec in candidates:
        cid = rec["id"]
        if cid in by_id and by_id[cid].get("local_path") and (OUT / by_id[cid]["local_path"]).exists():
            continue
        path = FOLDER / f"{cid}.jpg"
        try:
            if not path.exists():
                raw = None
                for url in [rec["download_url"], *rec.get("fallback_urls", [])]:
                    if not url:
                        continue
                    try:
                        resp = c.SESSION.get(url, timeout=25)
                        resp.raise_for_status()
                        with Image.open(BytesIO(resp.content)) as src:
                            if min(src.size) < 380:
                                continue
                            rgb = ImageOps.exif_transpose(src).convert("RGB")
                            rgb.thumbnail((1280, 1280))
                            rgb.save(path, quality=90)
                        rec["resolved_url"] = url
                        raw = True
                        break
                    except Exception:
                        continue
                if not raw:
                    rec["download_error"] = "No >=380px downloadable URL"
                    by_id[cid] = rec
                    continue
            rec["file_sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
            with Image.open(path) as im:
                rgb = im.convert("RGB")
                rec["width"], rec["height"] = rgb.size
                rec["pixel_sha256"] = hashlib.sha256(rgb.tobytes()).hexdigest()
            rec["local_path"] = path.relative_to(OUT).as_posix()
            rec["transformations"] = "EXIF transpose; max 1280px; JPEG quality 90"
        except Exception as err:
            rec["download_error"] = str(err)[:180]
        by_id[cid] = rec
        if len(by_id) % 20 == 0:
            c.write_json(MANIFEST, list(by_id.values()))
        time.sleep(0.05)
    records = list(by_id.values())
    c.write_json(MANIFEST, records)
    downloaded = [r for r in records if r.get("local_path")]
    print(f"Total community downloaded: {len(downloaded)}", flush=True)


if __name__ == "__main__":
    main()
