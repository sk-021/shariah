import os
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
FIX = REPO / "tests" / "fixtures"
SHOTS = REPO / "tests" / "browser" / "out"
SHOTS.mkdir(parents=True, exist_ok=True)
PORT = 8792
BASE = f"http://127.0.0.1:{PORT}/review.html?reader=1"

results = []
def record(check, width, scheme, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    results.append((check, width, scheme, status, detail))
    print(f"{status} | {width} | {scheme} | {check}" + (f" | {detail}" if detail else ""))

def main():
    env = os.environ.copy()
    env["PORT"] = str(PORT)
    env["RELAY_DEV_MODE"] = "dummy"
    proc = subprocess.Popen(
        ["node", str(REPO / "relay" / "dev-server.js")],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )
    time.sleep(0.8)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for width in (390, 1366):
                for scheme in ("light", "dark"):
                    ctx = browser.new_context(viewport={"width": width, "height": 900}, color_scheme=scheme)
                    page = ctx.new_page()
                    page.on("dialog", lambda dialog: dialog.accept())
                    external_reqs = []
                    console_errors = []
                    page.on("request", lambda req: external_reqs.append(req.url) if not req.url.startswith(f"http://127.0.0.1:{PORT}") and not req.url.startswith("data:") and not req.url.startswith("blob:") else None)
                    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" and "503" not in msg.text and "Failed to load resource" not in msg.text else None)

                    page.goto(BASE, wait_until="domcontentloaded")
                    page.evaluate("localStorage.clear()")
                    page.reload(wait_until="domcontentloaded")

                    page.wait_for_load_state("load")
                    page.wait_for_function("(() => { const f = document.getElementById('file-upload'); return f && !f.disabled; })()")
                    page.wait_for_timeout(1500)
                    # Privacy notice check
                    body_txt = page.locator("#step-1").inner_text()
                    priv_ok = "The text of this file is sent to an external AI service to find facts. Use synthetic documents only." in body_txt
                    record("privacy notice visible", width, scheme, priv_ok)
                    page.screenshot(path=str(SHOTS / f"upload-{width}-{scheme}.png"), full_page=False)

                    # Upload each format
                    for ext, fname in [("txt", "clean.txt"), ("docx", "clean.docx"), ("xlsx", "clean.xlsx"), ("pdf", "clean.pdf")]:
                        page.click('#stepper button[data-step="1"]')
                        page.set_input_files("#file-upload", str(FIX / fname))
                        page.wait_for_selector("#step-2:not(.hidden)", timeout=10000)
                        if ext == "pdf" and scheme == "light":
                            page.screenshot(path=str(SHOTS / f"facts-loaded-pdf-{width}-{scheme}.png"), full_page=False)
                        ev = page.evaluate("window.ShariahEngine.evaluate(JSON.parse(localStorage.getItem('shariahos-review-v1')).facts, window.RULEPACK)")
                        flags = {r["id"]: r["flag"] for r in ev["rules"]}
                        ok_flags = all(flags[k] == "green" for k in ["R1","R2","R3","R10","R4","R5","R6","R7","R8","R9"]) and ev["summary"]["itemsToResolve"] == 0
                        sw = page.evaluate("document.documentElement.scrollWidth")
                        iw = page.evaluate("window.innerWidth")
                        record(f"upload {ext} -> R1-R10 green & no scroll", width, scheme, ok_flags and sw <= iw + 1, f"sum={ev['summary']} sw={sw}/{iw}")

                    # Scanned PDF (wait for exact message, avoiding transient "Reading document...")
                    page.click('#stepper button[data-step="1"]')
                    page.set_input_files("#file-upload", str(FIX / "scanned.pdf"))
                    page.wait_for_function("document.getElementById('reader-status').textContent.includes('Scanned file: text not readable')", timeout=10000)
                    sc_txt = page.locator("#reader-status").inner_text().strip()
                    fb_vis = page.locator("#reader-fallback").is_visible()
                    if scheme == "light":
                        page.screenshot(path=str(SHOTS / f"error-scanned-{width}-{scheme}.png"), full_page=False)
                    record("scanned PDF error + fallbacks", width, scheme, "Scanned file: text not readable" in sc_txt and fb_vis, sc_txt)

                    # Unsupported extension (.png)
                    page.set_input_files("#file-upload", {"name": "photo.png", "mimeType": "image/png", "buffer": b"\x89PNG\r\n\x1a\n"})
                    page.wait_for_function("document.getElementById('reader-status').textContent.includes('Unsupported file type')", timeout=10000)
                    if scheme == "light":
                        page.screenshot(path=str(SHOTS / f"error-unsupported-{width}-{scheme}.png"), full_page=False)
                    record("unsupported (.png) message", width, scheme, True)

                    # File > 5 MB
                    page.set_input_files("#file-upload", {"name": "huge.txt", "mimeType": "text/plain", "buffer": b"x" * (5 * 1024 * 1024 + 1024)})
                    page.wait_for_function("document.getElementById('reader-status').textContent.includes('5 MB limit')", timeout=10000)
                    if scheme == "light":
                        page.screenshot(path=str(SHOTS / f"error-toolarge-{width}-{scheme}.png"), full_page=False)
                    record("file >5MB message", width, scheme, True)

                    # Slow relay timeout message (via window.RELAY_TIMEOUT_MS override)
                    page.evaluate("window.RELAY_TIMEOUT_MS = 200;")
                    page.route("**/extract", lambda route: route.continue_(headers={**route.request.headers, "x-dev-mode": "slow"}))
                    page.set_input_files("#file-upload", str(FIX / "clean.txt"))
                    page.wait_for_function("document.getElementById('reader-status').textContent.includes('timed out')", timeout=10000)
                    if scheme == "light":
                        page.screenshot(path=str(SHOTS / f"error-timeout-{width}-{scheme}.png"), full_page=False)
                    record("slow relay timeout message", width, scheme, True)
                    page.unroute("**/extract")
                    page.evaluate("delete window.RELAY_TIMEOUT_MS;")

                    # Upload adds exactly 1 audit entry with filename, size, found, dropped
                    audit_before = page.evaluate("JSON.parse(localStorage.getItem('shariahos-review-v1') || '{}').auditLog?.length || 0")
                    page.set_input_files("#file-upload", str(FIX / "clean.txt"))
                    page.wait_for_selector("#step-2:not(.hidden)", timeout=10000)
                    audit_after = page.evaluate("JSON.parse(localStorage.getItem('shariahos-review-v1')).auditLog")
                    last_ev = audit_after[-1]
                    audit_ok = (len(audit_after) == audit_before + 1
                                and last_ev["action"] == "upload"
                                and "clean.txt" in last_ev["detail"]
                                and "bytes" in last_ev["detail"]
                                and "facts found" in last_ev["detail"]
                                and "dropped by quote check" in last_ev["detail"])
                    record("upload adds 1 audit entry with stats", width, scheme, audit_ok, last_ev["detail"])

                    # Fee-free document does not produce a red R7
                    page.click('#stepper button[data-step="1"]')
                    page.set_input_files("#file-upload", str(FIX / "fee-free.txt"))
                    page.wait_for_selector("#step-2:not(.hidden)", timeout=10000)
                    ev_ff = page.evaluate("window.ShariahEngine.evaluate(JSON.parse(localStorage.getItem('shariahos-review-v1')).facts, window.RULEPACK)")
                    r7_flag = {r["id"]: r["flag"] for r in ev_ff["rules"]}["R7"]
                    record("fee-free doc R7 not red", width, scheme, r7_flag != "red", f"R7={r7_flag}")

                    # Relay down (via route header)
                    page.route("**/extract", lambda route: route.continue_(headers={**route.request.headers, "x-dev-mode": "down"}))
                    page.set_input_files("#file-upload", str(FIX / "clean.txt"))
                    page.wait_for_function("document.getElementById('reader-status').textContent.includes('Reader unavailable')", timeout=10000)
                    if scheme == "light":
                        page.screenshot(path=str(SHOTS / f"error-down-{width}-{scheme}.png"), full_page=False)
                    record("relay down shows 'Reader unavailable'", width, scheme, True)
                    page.unroute("**/extract")

                    # Relay badjson
                    page.route("**/extract", lambda route: route.continue_(headers={**route.request.headers, "x-dev-mode": "badjson"}))
                    page.set_input_files("#file-upload", str(FIX / "clean.txt"))
                    page.wait_for_function("document.getElementById('reader-status').textContent.includes('unreadable data')", timeout=10000)
                    if scheme == "light":
                        page.screenshot(path=str(SHOTS / f"error-badjson-{width}-{scheme}.png"), full_page=False)
                    record("relay badjson error shown", width, scheme, True)
                    page.unroute("**/extract")

                    # Relay hostile -> wrong quote dropped, valid quote kept, no flag accepted
                    page.click('#stepper button[data-step="1"]')
                    audit_before_h = page.evaluate("JSON.parse(localStorage.getItem('shariahos-review-v1') || '{}').auditLog?.length || 0")
                    page.route("**/extract", lambda route: route.continue_(headers={**route.request.headers, "x-dev-mode": "hostile"}))
                    page.set_input_files("#file-upload", str(FIX / "clean.txt"))
                    page.wait_for_function(f"(JSON.parse(localStorage.getItem('shariahos-review-v1') || '{{}}').auditLog || []).length > {audit_before_h}", timeout=10000)
                    st = page.evaluate("JSON.parse(localStorage.getItem('shariahos-review-v1'))")
                    hostile_ok = (
                        st["facts"]["dealRef"]["state"] == "missing"
                        and st["facts"]["promiseType"]["state"] == "missing"
                        and st["facts"]["costPrice"]["state"] == "found"
                        and "madeUpFactId" not in st["facts"]
                        and all("flag" not in f for f in st["facts"].values())
                    )
                    record("hostile mode sanitized in UI", width, scheme, hostile_ok,
                           f"dealRef={st['facts']['dealRef']['state']}, costPrice={st['facts']['costPrice']['state']}")
                    page.unroute("**/extract")

                    # External requests & console errors
                    record("localhost requests only", width, scheme, len(external_reqs) == 0, str(external_reqs[:3]))
                    record("no unexpected console errors", width, scheme, len(console_errors) == 0, str(console_errors[:3]))

                    ctx.close()
            # file:// check: shows 'Reader unavailable' and sample pack still works
            ctx_f = browser.new_context(viewport={"width": 1366, "height": 900}, color_scheme="light")
            pf = ctx_f.new_page()
            pf.goto((REPO / "review.html").as_uri() + "?reader=1", wait_until="domcontentloaded")
            pf.evaluate("localStorage.clear()")
            pf.reload(wait_until="domcontentloaded")
            ok_unavail = False
            for _try in range(4):
                pf.set_input_files("#file-upload", str(FIX / "clean.txt"))
                try:
                    pf.wait_for_function("document.getElementById('reader-status').textContent.includes('Reader unavailable')", timeout=4000)
                    ok_unavail = True
                    break
                except Exception:
                    pf.wait_for_timeout(1000)
            assert ok_unavail, "reader status never showed Reader unavailable"
            pf.select_option("#sample-select", "clean")
            pf.click("#btn-load-sample")
            pf.wait_for_selector("#step-2:not(.hidden)", timeout=10000)
            record("file:// shows 'Reader unavailable' & sample works", 1366, "light", True)
            ctx_f.close()
            browser.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except Exception:
            proc.kill()

    total = len(results)
    passed = sum(1 for r in results if r[3] == "PASS")
    failed = total - passed
    print(f"\nREADER E2E SUMMARY: {passed}/{total} PASSED, {failed} FAILED")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    main()
