"""GoatCounter から前の週（日本時間の月曜〜日曜）の合計を取り、analytics/weekly/<月曜の日付>.json に保存する。

リポジトリは公開なので、保存するのは合計の数字だけ。参照元はドメインまでに丸める。
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

BASE = os.environ.get("GOATCOUNTER_BASE", "https://aotphud.goatcounter.com") + "/api/v0"
JST = timezone(timedelta(hours=9))
COUNT_START = date(2026, 12, 26)  # 計測を始めた日。これより前に終わった週は保存しない
OUT = Path("analytics/weekly")


def get(path, **params):
    req = urllib.request.Request(
        f"{BASE}{path}?{urllib.parse.urlencode(params)}",
        headers={"Authorization": f"Bearer {os.environ['GOATCOUNTER_TOKEN']}",
                 "Content-Type": "application/json", "User-Agent": "weekly-stats"})
    for attempt in range(4):
        time.sleep(0.5)  # 上限は1秒に4回
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                sys.exit(f"GoatCounter に拒否されました（{e.code}）。GOATCOUNTER_TOKEN と Read statistics の権限を確認してください。")
            if e.code not in (404, 429) and e.code < 500 or attempt == 3:  # 404 が一時的に返ることがある
                sys.exit(f"GoatCounter のエラー {e.code}（{path}）: {e.read(500).decode(errors='replace')}")
        except urllib.error.URLError:
            if attempt == 3:
                raise
        time.sleep(5 * (attempt + 1))


def utc(d, end=False):
    """日本時間の日付の始まり（または終わり）を UTC の文字列にする。"""
    t = datetime(d.year, d.month, d.day, tzinfo=JST)
    if end:
        t += timedelta(days=1, seconds=-1)
    return t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def host(name):
    name = name.strip()
    if not name:
        return "(直接・不明)"
    return urllib.parse.urlsplit(name if "://" in name else "//" + name).netloc or name


def named(stats):
    # 端末の種類は name が空で、id（phone / desktop など）だけが入っている
    out = Counter()
    for s in stats:
        out[s["name"] or s.get("id") or "(不明)"] += s["count"]
    return dict(+out)


def collect(monday, sunday):
    rng = {"start": utc(monday), "end": utc(sunday, end=True)}

    total = get("/stats/total", **rng)
    hits = get("/stats/hits", limit=100, **rng)
    # 内訳はページの閲覧だけで数える（ボタンを押した記録が混ざると参照元が水増しされるため）
    ids = ",".join(str(h["path_id"]) for h in hits["hits"] if not h["event"])

    def breakdown(page, **params):
        return get(f"/stats/{page}", include_paths=ids, **params)["stats"] if ids else []

    refs = Counter()
    for s in breakdown("toprefs", limit=100, **rng):
        refs[host(s["name"])] += s["count"]
    # 端末と国は GoatCounter 側が UTC の日単位で数えるため、上の数字とは最大9時間ずれる
    days = {"start": f"{monday}T00:00:00Z", "end": f"{sunday}T23:59:59Z"}

    return {
        "week": f"{monday}/{sunday}",
        "collected_at": datetime.now(JST).isoformat(timespec="minutes"),
        "visits": total["total"] - total["total_events"],
        "pages": {h["path"]: h["count"] for h in hits["hits"] if not h["event"]},
        "events": {h["path"]: h["count"] for h in hits["hits"] if h["event"]},
        "referrers": dict(refs.most_common(20)),
        "campaigns": named(breakdown("campaigns", limit=20, **days)),
        "devices": named(breakdown("sizes", **days)),
        "countries": named(breakdown("locations", limit=10, **days)),
    }


def main():
    if not os.environ.get("GOATCOUNTER_TOKEN"):
        sys.exit("GOATCOUNTER_TOKEN がまだ登録されていません（Settings → Secrets and variables → Actions）。")
    today = datetime.now(JST).date()
    this_monday = today - timedelta(days=today.weekday())
    if os.environ.get("GITHUB_EVENT_NAME") != "schedule":
        # 手動や仕組みの変更で動かしたときは、今週の途中経過をログに出す（保存はしない）
        now = collect(this_monday, this_monday + timedelta(days=6))
        print("今週の途中経過:", json.dumps(now, ensure_ascii=False, indent=2))

    monday, sunday = this_monday - timedelta(days=7), this_monday - timedelta(days=1)
    if sunday < COUNT_START:
        print("前の週は計測を始める前なので、保存しません。")
        return
    data = collect(monday, sunday)
    OUT.mkdir(parents=True, exist_ok=True)
    f = OUT / f"{monday}.json"
    f.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{f} を保存しました。訪問 {data['visits']}")


if __name__ == "__main__":
    main()
