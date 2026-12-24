import re
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

try:
    from pypdf import PdfReader
except ImportError:  # pragma: no cover - install fallback
    subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "pypdf"], check=False)
    from pypdf import PdfReader

REPO = Path(__file__).resolve().parents[2]
URL = (REPO / "review.html").as_uri()
OUT_DIR = REPO / "tests" / "browser" / "out"
BANNER = "Draft readiness check. Not a Shariah ruling."
RAW_TOKEN_RE = re.compile(r"\b(discuss|confirm|override|load_sample|fact_edit|fact_confirm|null)\b")
MONEY_RE = re.compile(r"\d,\d{3}")
TIER_RE = re.compile(r"^T\d")
OVERRIDE_ERROR = "A written reason is required to close a finding. Name the document or ruling."

results = []


def record(width, name, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    results.append((width, name, ok))
    suffix = f" | {detail}" if detail else ""
    print(f"{status} | {width} | {name}{suffix}")


def stored(page):
    return page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2') || '{}')")


def audit_count(page):
    return len(stored(page).get("auditLog") or [])


def decision_actions(page):
    return [e for e in (stored(page).get("auditLog") or []) if e.get("action") == "decision"]


def step_focus_checks(page, width, label, target):
    page.evaluate("window.scrollTo({top: document.body.scrollHeight, behavior: 'instant'})")
    page.wait_for_timeout(50)
    page.evaluate(f"document.querySelector('#stepper button[data-step=\"{target}\"]').click()")
    try:
        page.wait_for_function("window.scrollY === 0", timeout=2000)
        top_ok = True
    except Exception:
        top_ok = False
    scroll_y = page.evaluate("window.scrollY")
    record(width, f"{label} to step {target}: scrollY 0 after change", top_ok and scroll_y == 0, f"scrollY={scroll_y}")
    active_id = page.evaluate("document.activeElement ? document.activeElement.id : ''")
    record(
        width,
        f"{label} to step {target}: focus moves to step heading",
        active_id == f"step-{target}-title",
        f"activeElement={active_id}",
    )


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        OUT_DIR.mkdir(parents=True, exist_ok=True)

        for width in (390, 1366):
            context = browser.new_context(viewport={"width": width, "height": 900})
            page = context.new_page()
            console_errors = []
            page_errors = []
            page.on(
                "console",
                lambda message: console_errors.append(message.text)
                if message.type == "error"
                else None,
            )
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            page.on("dialog", lambda dialog: dialog.accept())

            page.goto(URL, wait_until="load")
            page.evaluate("localStorage.clear()")
            page.reload(wait_until="load")

            # T1 step navigation: scroll to top and focus the heading
            for target in (2, 3, 4, 5, 1):
                step_focus_checks(page, width, "stepper", target)
            page.click('#step-1 .step-nav [data-goto="2"]')
            try:
                page.wait_for_function("window.scrollY === 0", timeout=2000)
                next_top = page.evaluate("window.scrollY") == 0
            except Exception:
                next_top = False
            record(width, "Next button scrolls to top", next_top)
            page.click('#step-2 .step-nav [data-goto="1"]')
            try:
                page.wait_for_function("window.scrollY === 0", timeout=2000)
                back_top = page.evaluate("window.scrollY") == 0
            except Exception:
                back_top = False
            record(width, "Back button scrolls to top", back_top)

            # T3 fresh record on every sample load
            page.click('#stepper button[data-step="1"]')
            page.select_option("#sample-select", "r1Issue")
            page.click("#btn-load-sample")
            page.fill("#fact-input-dealRef", "SYN-EDITED-1")
            page.evaluate("document.getElementById('fact-input-dealRef').blur()")
            edited_audit = audit_count(page)
            page.click('#stepper button[data-step="1"]')
            page.select_option("#sample-select", "mixed")
            page.click("#btn-load-sample")
            mixed_state = stored(page)
            record(
                width,
                "loading a sample after edits leaves exactly 1 audit entry",
                len(mixed_state.get("auditLog") or []) == 1,
                f"editedAudit={edited_audit}, entries={len(mixed_state.get('auditLog') or [])}",
            )

            # T4 money inputs show thousands separators and keep numbers in state
            cost_value = page.input_value("#fact-input-costPrice")
            state_cost = mixed_state.get("facts", {}).get("costPrice", {}).get("value")
            record(
                width,
                "money inputs show thousands separators",
                bool(MONEY_RE.search(cost_value)),
                f"value={cost_value}",
            )
            record(
                width,
                "money facts stay numeric in state",
                isinstance(state_cost, (int, float)),
                f"stateValue={state_cost!r}",
            )
            page.fill("#fact-input-costPrice", "1,250,000")
            page.evaluate("document.getElementById('fact-input-costPrice').blur()")
            accepted = stored(page).get("facts", {}).get("costPrice", {}).get("value")
            record(width, "money input accepts commas", accepted == 1250000, f"stored={accepted!r}")

            # T8 close with an empty reason
            page.click('#stepper button[data-step="4"]')
            page.fill("#officer-name", "Dr. Fix Check")
            decisions_before = len(decision_actions(page))
            page.check('input[name="dec-R7"][value="close"]')
            decision_err = page.locator('[data-verdict-rule="R7"] .inline-error')
            err_text = decision_err.inner_text().strip() if decision_err.is_visible() else ""
            decisions_after = len(decision_actions(page))
            record(
                width,
                "close with empty reason adds no decision entry",
                decisions_after == decisions_before,
                f"{decisions_before}->{decisions_after}",
            )
            record(width, "close error text is exact", err_text == OVERRIDE_ERROR, err_text)

            # T9 tier chip and clauses on the verdict cards
            verdict_chips = page.evaluate(
                "Array.from(document.querySelectorAll('#verdict-list .tier-chip')).map(e => e.textContent.trim())"
            )
            record(
                width,
                "verdict cards show tier chip text",
                bool(verdict_chips) and all(TIER_RE.match(text) for text in verdict_chips),
                str(verdict_chips[:3]),
            )
            verdict_clauses = page.evaluate(
                "Array.from(document.querySelectorAll('#verdict-list .rule-meta > span:first-child')).map(e => e.textContent.trim())"
            )
            record(
                width,
                "verdict cards show clause line",
                bool(verdict_clauses) and all("AAOIFI SS8" in text for text in verdict_clauses),
                str(verdict_clauses[:1]),
            )

            # Complete the decisions and sign
            page.fill("#dec-reason-R7", "Signed promise letter states it is binding.")
            page.evaluate("document.getElementById('dec-reason-R7').blur()")
            page.check('input[name="dec-R2"][value="return"]')
            page.check('input[name="dec-R8"][value="refer"]')
            page.select_option("#deal-stage", "draft")
            signed = page.evaluate("!document.getElementById('btn-sign').disabled")
            record(width, "sign enabled once every decision is recorded", signed)
            if signed:
                page.click("#btn-sign")

            record_text = page.locator("#record-content").inner_text()
            token_matches = RAW_TOKEN_RE.findall(record_text)
            record(
                width,
                "record text has no raw action or state tokens",
                not token_matches,
                str(sorted(set(token_matches))),
            )
            record(
                width,
                "record text carries no null value",
                not re.search(r"\bnull\b", record_text, re.I),
            )
            record_chips = page.evaluate(
                "Array.from(document.querySelectorAll('#record-content .tier-chip')).map(e => e.textContent.trim())"
            )
            record(
                width,
                "record shows tier chip text",
                bool(record_chips) and all(TIER_RE.match(text) for text in record_chips),
                str(record_chips[:2]),
            )
            record_actions = page.evaluate(
                "Array.from(document.querySelectorAll('#record-content table'))[2]"
                " ? Array.from(document.querySelectorAll('#record-content table')[2].querySelectorAll('tbody tr'))"
                ".map(tr => tr.children[2] ? tr.children[2].textContent.trim() : '') : []"
            )
            record(
                width,
                "audit log uses plain action labels",
                bool(record_actions)
                and not any(re.search(r"[a-z]_[a-z]", text) for text in record_actions),
                str(record_actions[:3]),
            )

            # T2 print: the banner must appear on every PDF page
            if width == 1366:
                pdf_path = OUT_DIR / "fixes-print.pdf"
                page.emulate_media(media="print")
                page.pdf(path=str(pdf_path), format="A4", print_background=False)
                page.emulate_media(media="screen")
                reader = PdfReader(str(pdf_path))
                pages = [re.sub(r"\s+", " ", page_obj.extract_text() or "") for page_obj in reader.pages]
                missing = [index + 1 for index, text in enumerate(pages) if BANNER not in text]
                record(
                    width,
                    "print banner appears on every PDF page",
                    len(pages) > 0 and not missing,
                    f"pages={len(pages)}, missing={missing}",
                )
                joined = " ".join(pages)
                record(
                    width,
                    "record rule-pack line prints",
                    "No scholar or UAE lawyer has reviewed the rules yet" in joined,
                )
                record(
                    width,
                    "facts table prints",
                    "Facts and evidence" in joined,
                )

            record(
                width,
                "no console or page errors",
                not console_errors and not page_errors,
                f"console={console_errors}, page={page_errors}",
            )
            context.close()
        browser.close()

    total = len(results)
    passed = sum(1 for _, _, ok in results if ok)
    failed = total - passed
    print(f"\nCHECK FIXES SUMMARY: {passed}/{total} PASSED, {failed} FAILED")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
