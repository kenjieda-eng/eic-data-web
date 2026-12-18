#!/usr/bin/env python3
"""
EIC Data（data.eic-jp.org）の GA4 と Search Console の数字を、読み取り専用で取り出して CSV に保存する。
2026-12-17 リン作成。法人電気料金ナビと同じ方式（サービスアカウントに「見るだけ」の権限を付けて読む）。

- 鍵・プロパティ ID・サイト URL は eic-data-web/.env.local にだけ置く（.gitignore の .env* で除外済み。コミットしない）。
    GA4_PROPERTY_ID=123456789
    GSC_SITE_URL=https://data.eic-jp.org/        （ドメインのプロパティなら sc-domain:eic-jp.org）
    GOOGLE_APPLICATION_CREDENTIALS=C:\\path\\to\\key.json   （鍵ファイルのパス。どちらか一方）
    GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}   （鍵の中身を 1 行で。どちらか一方）
    ANALYTICS_OUT_DIR=（省略可。既定は eic-data/_analytics。リポの外）
- 出力はリポの外（既定 eic-data/_analytics/）。リポは公開なので、アクセスの数字はリポに入れない。
    latest/*.csv          最新の取得結果（ファイルごとに置き換え。失敗した取得元の CSV は消す）
    history/YYYY-MM-DD/   その日の取得結果の写し（その回に取れたものを上書き）
    _run_tmp/             1 回分の作業用（フォルダは消さず、中のファイルだけ入れ替える）
  ★ フォルダは消さない: OneDrive は同期するフォルダに読み取り専用の属性を付けるため、Windows ではフォルダの削除が
    失敗する（2026-12-18 に CC が確認）。ファイルの置き換え（os.replace）とファイルの削除だけで済ませる。
    run_log.csv           実行の記録（成否・行数。鍵や設定の誤りで止まった回も残す）
  CSV は UTF-8（BOM 付き）。Excel でダブルクリックしても文字化けしない。
  行数の上限は設けず、API のページ送りで全部取る（念のため 1 表 50,000 行で打ち切り、打ち切ったら run_log に書く）。
- 使い方（eic-data-web のルートで）:  py scripts\\analytics\\fetch_analytics.py [--days 90] [--top-days 28]
- 鍵の中身・ID は画面に出さない。
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import shutil
import stat
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]          # eic-data-web
DEFAULT_OUT = ROOT.parent / "_analytics"            # eic-data/_analytics（リポの外）
HOST = "data.eic-jp.org"
SCOPES = [
    "https://www.googleapis.com/auth/analytics.readonly",
    "https://www.googleapis.com/auth/webmasters.readonly",
]
JST = dt.timezone(dt.timedelta(hours=9))
MAX_ROWS = 50_000
TRUNCATED: list[str] = []


def gsc_today() -> dt.date:
    """Search Console の日付は米国太平洋時間。tzdata が無い Windows では UTC-8 で代用する。"""
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo("America/Los_Angeles")).date()
    except Exception:  # noqa: BLE001
        return dt.datetime.now(dt.timezone(dt.timedelta(hours=-8))).date()


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            v = v.strip()
            if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
                v = v[1:-1]
            env[k.strip()] = v
    for k in ("GA4_PROPERTY_ID", "GSC_SITE_URL", "GOOGLE_APPLICATION_CREDENTIALS",
              "GOOGLE_SERVICE_ACCOUNT_JSON", "ANALYTICS_OUT_DIR"):
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


def credentials(env: dict[str, str]):  # 鍵が無ければ SystemExit
    from google.oauth2 import service_account
    if env.get("GOOGLE_SERVICE_ACCOUNT_JSON"):
        info = json.loads(env["GOOGLE_SERVICE_ACCOUNT_JSON"])
        return service_account.Credentials.from_service_account_info(info, scopes=SCOPES)
    if env.get("GOOGLE_APPLICATION_CREDENTIALS"):
        return service_account.Credentials.from_service_account_file(
            env["GOOGLE_APPLICATION_CREDENTIALS"], scopes=SCOPES)
    raise SystemExit("NG: .env.local に GOOGLE_APPLICATION_CREDENTIALS か GOOGLE_SERVICE_ACCOUNT_JSON がない")


def _force_rmtree(path: Path) -> None:
    """読み取り専用の属性を外しながら消す（OneDrive のフォルダ用）。失敗しても止めない。"""
    def on_err(func, p, *_):
        try:
            os.chmod(p, stat.S_IWRITE)
            func(p)
        except OSError:
            pass
    if sys.version_info >= (3, 12):
        shutil.rmtree(path, onexc=on_err)
    else:
        shutil.rmtree(path, onerror=on_err)


def cleanup_legacy(out_root: Path) -> None:
    """2026-12-18 までの版が残した作業フォルダ（_latest_old、_run_tmp_<日時>）を片付ける。"""
    for p in list(out_root.glob("_latest_old*")) + list(out_root.glob("_run_tmp_*")):
        if p.is_dir():
            _force_rmtree(p)


def write_csv(path: Path, header: list[str], rows: list[list]) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    return len(rows)


# ---------------- GA4 ----------------

def ga_report(client, prop: str, start: str, end: str, dims: list[str], mets: list[str],
              order_metric: str | None, page: int = 10_000):
    from google.analytics.data_v1beta.types import (
        DateRange, Dimension, Metric, OrderBy, RunReportRequest)
    order = ([OrderBy(metric=OrderBy.MetricOrderBy(metric_name=order_metric), desc=True)] if order_metric
             else [OrderBy(dimension=OrderBy.DimensionOrderBy(dimension_name=dims[0]))])
    rows: list[list] = []
    while True:
        req = RunReportRequest(
            property=f"properties/{prop}",
            date_ranges=[DateRange(start_date=start, end_date=end)],
            dimensions=[Dimension(name=d) for d in dims],
            metrics=[Metric(name=m) for m in mets],
            order_bys=order,
            limit=page,
            offset=len(rows),
        )
        res = client.run_report(req)
        got = [[v.value for v in r.dimension_values] + [v.value for v in r.metric_values] for r in res.rows]
        rows.extend(got)
        total = getattr(res, "row_count", 0) or 0
        if not got or len(rows) >= total:
            break
        if len(rows) >= MAX_ROWS:
            TRUNCATED.append(f"GA4 {'+'.join(dims)} {len(rows)}/{total}")
            break
    return dims + mets, rows


def fetch_ga(creds, prop: str, days: int, top: int, out: Path) -> dict[str, int]:
    from google.analytics.data_v1beta import BetaAnalyticsDataClient
    client = BetaAnalyticsDataClient(credentials=creds)
    n = {}
    h, rows = ga_report(client, prop, f"{days}daysAgo", "yesterday", ["date"],
                        ["sessions", "activeUsers", "newUsers", "screenPageViews",
                         "engagementRate", "averageSessionDuration"], None)
    for r in rows:
        r[0] = f"{r[0][:4]}-{r[0][4:6]}-{r[0][6:]}"
    n["ga_daily"] = write_csv(out / "ga_daily.csv", h, rows)
    h, rows = ga_report(client, prop, f"{top}daysAgo", "yesterday", ["pagePath"],
                        ["screenPageViews", "activeUsers", "userEngagementDuration"], "screenPageViews")
    n["ga_pages"] = write_csv(out / f"ga_pages_{top}d.csv", h, rows)
    h, rows = ga_report(client, prop, f"{top}daysAgo", "yesterday",
                        ["sessionDefaultChannelGroup", "sessionSource"],
                        ["sessions", "activeUsers", "engagementRate"], "sessions")
    n["ga_channels"] = write_csv(out / f"ga_channels_{top}d.csv", h, rows)
    h, rows = ga_report(client, prop, f"{top}daysAgo", "yesterday", ["eventName"],
                        ["eventCount", "totalUsers"], "eventCount")
    n["ga_events"] = write_csv(out / f"ga_events_{top}d.csv", h, rows)
    return n


# ---------------- Search Console ----------------

def fetch_gsc(creds, site: str, days: int, top: int, out: Path) -> dict[str, int]:
    from googleapiclient.discovery import build
    svc = build("searchconsole", "v1", credentials=creds, cache_discovery=False)
    today = gsc_today()

    def query(start: dt.date, end: dt.date, dims: list[str], page: int = 25_000):
        out: list[list] = []
        while True:
            body = {"startDate": start.isoformat(), "endDate": end.isoformat(),
                    "dimensions": dims, "rowLimit": page, "startRow": len(out)}
            if site.startswith("sc-domain:"):   # ドメインのプロパティなら data.eic-jp.org のページだけ
                body["dimensionFilterGroups"] = [{"filters": [
                    {"dimension": "page", "operator": "contains", "expression": HOST}]}]
            got = svc.searchanalytics().query(siteUrl=site, body=body).execute().get("rows", [])
            out.extend([*r["keys"], r["clicks"], r["impressions"], round(r["ctr"], 4), round(r["position"], 1)]
                       for r in got)
            if len(got) < page:
                break
            if len(out) >= MAX_ROWS:
                TRUNCATED.append(f"GSC {'+'.join(dims)} {len(out)}")
                break
        return out

    n = {}
    head = ["clicks", "impressions", "ctr", "position"]
    n["gsc_daily"] = write_csv(out / "gsc_daily.csv", ["date"] + head,
                               query(today - dt.timedelta(days=days), today - dt.timedelta(days=1), ["date"]))
    # 直近 2〜3 日は未確定なので、3 日前までの top 日で集計する
    s, e = today - dt.timedelta(days=top + 2), today - dt.timedelta(days=3)
    n["gsc_queries"] = write_csv(out / f"gsc_queries_{top}d.csv", ["query"] + head, query(s, e, ["query"]))
    n["gsc_pages"] = write_csv(out / f"gsc_pages_{top}d.csv", ["page"] + head, query(s, e, ["page"]))
    return n


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=90, help="日別の表の日数")
    ap.add_argument("--top-days", type=int, default=28, help="ページ別・検索語別などの集計日数")
    a = ap.parse_args()

    env: dict[str, str] = {}
    results: list[str] = []
    ok = True
    try:
        env = load_env(ROOT / ".env.local")
    except Exception as e:  # noqa: BLE001
        results.append(f"設定: NG .env.local を読めない {type(e).__name__}")
        ok = False
    out_root = Path(env.get("ANALYTICS_OUT_DIR") or DEFAULT_OUT)
    out_root.mkdir(parents=True, exist_ok=True)
    cleanup_legacy(out_root)
    tmp = out_root / "_run_tmp"
    tmp.mkdir(exist_ok=True)
    for p in tmp.glob("*.csv"):
        try:
            p.unlink()
        except OSError:
            pass

    creds = None
    if ok:
        try:
            creds = credentials(env)
        except BaseException as e:  # noqa: BLE001  （SystemExit も含めて記録する）
            results.append(f"鍵: NG {type(e).__name__}: {str(e)[:120]}")
            ok = False

    if creds is not None:
        for name, need, fn in (
            ("GA4", "GA4_PROPERTY_ID", lambda: fetch_ga(creds, env["GA4_PROPERTY_ID"], a.days, a.top_days, tmp)),
            ("GSC", "GSC_SITE_URL", lambda: fetch_gsc(creds, env["GSC_SITE_URL"], a.days, a.top_days, tmp)),
        ):
            if not env.get(need):
                results.append(f"{name}: NG .env.local に {need} がない")
                ok = False
                continue
            try:
                n = fn()
                results.append(f"{name}: OK " + ", ".join(f"{k}={v}" for k, v in n.items()))
            except Exception as e:  # noqa: BLE001
                msg = str(e).replace("\n", " ")[:300]
                results.append(f"{name}: NG {type(e).__name__}: {msg}")
                ok = False
                for p in tmp.glob(("ga_" if name == "GA4" else "gsc_") + "*.csv"):
                    p.unlink()   # 途中まで書けた表は残さない
    if TRUNCATED:
        results.append("打ち切り: " + ", ".join(TRUNCATED))

    stamp = dt.datetime.now(JST)
    produced = sorted(tmp.glob("*.csv"))
    # history: その日のフォルダにファイルを上書きで写す（フォルダは消さない）
    if produced:
        hist = out_root / "history" / stamp.strftime("%Y-%m-%d")
        hist.mkdir(parents=True, exist_ok=True)
        for p in produced:
            try:
                shutil.copyfile(p, hist / p.name)
            except OSError as e:
                results.append(f"history {p.name}: NG {type(e).__name__}（Excel などで開いていないか）")
                ok = False
    # latest: ファイルごとに os.replace で置き換える。開かれていて置き換えられないファイルは古いまま残し、NG を記録する
    latest = out_root / "latest"
    latest.mkdir(exist_ok=True)
    names = {p.name for p in produced}
    for p in produced:
        try:
            os.replace(p, latest / p.name)
        except OSError as e:
            results.append(f"latest {p.name}: NG {type(e).__name__}（Excel などで開いていないか。古いまま）")
            ok = False
    # 今回取れなかった表の古い CSV は latest から消す（古い数字を新しいものと取り違えないため）
    for p in latest.glob("*.csv"):
        if p.name not in names:
            try:
                p.unlink()
            except OSError as e:
                results.append(f"latest {p.name}: 古い CSV を消せない {type(e).__name__}")
                ok = False
    log = out_root / "run_log.csv"
    new = not log.exists()
    try:
        with log.open("a", encoding="utf-8-sig" if new else "utf-8", newline="") as f:
            w = csv.writer(f)
            if new:
                w.writerow(["run_at_jst", "ok", "result"])
            w.writerow([stamp.strftime("%Y-%m-%d %H:%M"), "OK" if ok else "NG", " / ".join(results)])
    except OSError as e:  # run_log.csv 自体を Excel が開いている
        side = out_root / f"run_log_{stamp.strftime('%Y%m%d_%H%M')}.csv"
        with side.open("w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerow([stamp.strftime("%Y-%m-%d %H:%M"), "OK" if ok else "NG",
                                    " / ".join(results) + f" / run_log: NG {type(e).__name__}"])
        ok = False

    print("\n".join(results))
    print(f"出力: {out_root}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
