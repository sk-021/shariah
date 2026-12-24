import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
URL = (REPO / "review.html").as_uri()
SHOTS_DIR = REPO / "tests" / "browser" / "out"
SHOTS_DIR.mkdir(parents=True, exist_ok=True)

WIDTHS = [390, 820, 1366]
SCHEMES = ["light", "dark"]

results = []
def record(check, width, scheme, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    results.append((check, width, scheme, status, detail))
    print(f"{status} | {width} | {scheme} | {check}" + (f" | {detail}" if detail else ""))

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in WIDTHS:
        for scheme in SCHEMES:
            context = browser.new_context(
                viewport={"width": width, "height": 900},
                color_scheme=scheme,
                accept_downloads=True
            )
            page = context.new_page()
            page.on("dialog", lambda dialog: dialog.accept())
            console_errors = []
            page_errors = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            page.goto(URL, wait_until="domcontentloaded")
            page.evaluate("localStorage.clear()")
            page.reload(wait_until="domcontentloaded")

            # Step 1 screenshot for 390 and 1366
            if width in (390, 1366):
                page.screenshot(path=str(SHOTS_DIR / f"step1-upload-{width}-{scheme}.png"), full_page=True)

            # No horizontal scroll on step 1
            sw = page.evaluate("document.documentElement.scrollWidth")
            iw = page.evaluate("window.innerWidth")
            record("no horizontal scroll (step 1)", width, scheme, sw <= iw + 1, f"{sw}<= {iw}")

            # Test each sample
            for sample_key, expected_check in [
                ("clean", lambda s, r: all(r[k] == "green" for k in ["R1","R2","R3","R10","R4","R5","R6","R7","R8","R9"]) and s["itemsToResolve"] == 0),
                ("r1Issue", lambda s, r: r["R1"] == "red"),
                ("mixed", lambda s, r: r["R2"] == "red" and r["R7"] == "amber" and r["R8"] == "amber"),
                ("sparse", lambda s, r: s["grey"] == 10),
            ]:
                page.click('#stepper button[data-step="1"]')
                page.select_option("#sample-select", sample_key)
                page.click("#btn-load-sample")
                # Now on Step 2 (Facts); jump to Step 3 (Findings)
                if sample_key == "mixed" and width in (390, 1366):
                    page.screenshot(path=str(SHOTS_DIR / f"step2-facts-{width}-{scheme}.png"), full_page=True)
                sw2 = page.evaluate("document.documentElement.scrollWidth")
                iw2 = page.evaluate("window.innerWidth")
                if sample_key == "mixed":
                    record("no horizontal scroll (step 2)", width, scheme, sw2 <= iw2 + 1, f"{sw2}<= {iw2}")

                page.click('#stepper button[data-step="3"]')
                if sample_key == "mixed" and width in (390, 1366):
                    page.screenshot(path=str(SHOTS_DIR / f"step3-findings-{width}-{scheme}.png"), full_page=True)
                sw3 = page.evaluate("document.documentElement.scrollWidth")
                iw3 = page.evaluate("window.innerWidth")
                if sample_key == "mixed":
                    record("no horizontal scroll (step 3)", width, scheme, sw3 <= iw3 + 1, f"{sw3}<= {iw3}")

                ev = page.evaluate("window.ShariahEngine.evaluate(JSON.parse(localStorage.getItem('shariahos-officer-review-v2')).facts, window.RULEPACK)")
                flag_map = {x["id"]: x["flag"] for x in ev["rules"]}
                ok = expected_check(ev["summary"], flag_map)
                record(f"sample {sample_key} flags", width, scheme, ok, f"summary={ev['summary']}")

            # Edit fact test on clean sample -> R1 should flip to red & audit log gains entry
            page.click('#stepper button[data-step="1"]')
            page.select_option("#sample-select", "clean")
            page.click("#btn-load-sample")
            before_audit = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2')).auditLog.length")
            page.fill("#fact-input-saleDate", "2026-09-01")
            page.dispatch_event("#fact-input-saleDate", "change")
            after_state = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2'))")
            after_ev = page.evaluate("window.ShariahEngine.evaluate(JSON.parse(localStorage.getItem('shariahos-officer-review-v2')).facts, window.RULEPACK)")
            r1_flag = {x["id"]: x["flag"] for x in after_ev["rules"]}["R1"]
            record("edit fact flips R1 to red + audit", width, scheme, r1_flag == "red" and len(after_state["auditLog"]) > before_audit, f"R1={r1_flag}, audit={before_audit}->{len(after_state['auditLog'])}")

            # Sign gating + Override validation on mixed sample
            page.click('#stepper button[data-step="1"]')
            page.select_option("#sample-select", "mixed")
            page.click("#btn-load-sample")
            page.click('#stepper button[data-step="4"]')
            sign_disabled_init = page.is_disabled("#btn-sign")
            record("sign disabled initially", width, scheme, sign_disabled_init)

            # Enter officer name
            page.fill("#officer-name", "Dr. Tariq Al-Mansoor")
            # Close R7 without a reason
            page.check('input[name="dec-R7"][value="close"]')
            err_visible = page.locator('[data-verdict-rule="R7"] .inline-error').is_visible()
            err_text = page.locator('[data-verdict-rule="R7"] .inline-error').inner_text() if err_visible else ""
            record("close without reason shows error", width, scheme, err_visible and "A written reason is required to close a finding." in err_text, err_text)

            # Still disabled until all decisions + override reason
            sign_disabled_partial = page.is_disabled("#btn-sign")
            record("sign disabled before all decisions", width, scheme, sign_disabled_partial)

            # Provide reason and complete R7, R8
            page.fill("#dec-reason-R7", "Signed promise letter states it is binding.")
            page.check('input[name="dec-R2"][value="return"]')
            page.check('input[name="dec-R8"][value="refer"]')
            page.select_option("#deal-stage", "draft")
            if width in (390, 1366):
                page.screenshot(path=str(SHOTS_DIR / f"step4-verdict-{width}-{scheme}.png"), full_page=True)
            sw4 = page.evaluate("document.documentElement.scrollWidth")
            iw4 = page.evaluate("window.innerWidth")
            record("no horizontal scroll (step 4)", width, scheme, sw4 <= iw4 + 1, f"{sw4}<= {iw4}")

            sign_enabled_ready = not page.is_disabled("#btn-sign")
            record("sign enabled when ready", width, scheme, sign_enabled_ready)
            page.click("#btn-sign")

            # Now on Step 5 (Record)
            if width in (390, 1366):
                page.screenshot(path=str(SHOTS_DIR / f"step5-record-{width}-{scheme}.png"), full_page=True)
            sw5 = page.evaluate("document.documentElement.scrollWidth")
            iw5 = page.evaluate("window.innerWidth")
            record("no horizontal scroll (step 5)", width, scheme, sw5 <= iw5 + 1, f"{sw5}<= {iw5}")

            # JSON export check
            with page.expect_download() as dl_info:
                page.click("#btn-download-json")
            dl = dl_info.value
            dl_path = SHOTS_DIR / f"export-{width}-{scheme}.json"
            dl.save_as(str(dl_path))
            exported = json.loads(dl_path.read_text(encoding="utf-8"))
            json_ok = exported.get("rulepackVersion") == "v3-draft" and bool(exported.get("signedAt")) and len(exported.get("auditLog", [])) > 0
            record("JSON export valid + version", width, scheme, json_ok, f"version={exported.get('rulepackVersion')}")

            # Print emulation check
            page.emulate_media(media="print")
            record_visible = page.locator("#step-5").is_visible()
            nav_hidden = not page.locator(".site-header").is_visible()
            if width == 1366 and scheme == "light":
                page.screenshot(path=str(SHOTS_DIR / "step5-print-1366-light.png"), full_page=True)
            page.emulate_media(media="screen")
            record("print emulation readable", width, scheme, record_visible and nav_hidden, f"recordVisible={record_visible}, navHidden={nav_hidden}")

            # Console & page errors
            record("no console or page errors", width, scheme, len(console_errors) == 0 and len(page_errors) == 0, f"console={len(console_errors)}, page={len(page_errors)}")
            context.close()
    browser.close()

total = len(results)
passed = sum(1 for r in results if r[3] == "PASS")
failed = total - passed
print(f"\nSUMMARY: {passed}/{total} PASSED, {failed} FAILED")
if failed > 0:
    raise SystemExit(1)
