import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
URL = (REPO / "review.html").as_uri()

results = []


def record(width, name, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    results.append((width, name, ok))
    suffix = f" | {detail}" if detail else ""
    print(f"{status} | {width} | {name}{suffix}")


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for width in (390, 1366):
            context = browser.new_context(viewport={"width": width, "height": 900})
            page = context.new_page()
            blocked_requests = []
            console_errors = []
            page_errors = []

            page.on(
                "request",
                lambda request: blocked_requests.append(request.url)
                if "/vendor/" in request.url or "extract" in request.url
                else None,
            )
            page.on(
                "console",
                lambda message: console_errors.append(message.text)
                if message.type == "error"
                else None,
            )
            page.on("pageerror", lambda error: page_errors.append(str(error)))

            page.goto(URL, wait_until="load")
            page.evaluate("localStorage.clear()")
            page.reload(wait_until="load")

            file_inputs = page.locator('input[type="file"]').count()
            record(width, "no file input in default DOM", file_inputs == 0, f"count={file_inputs}")

            body_text = page.locator("body").inner_text()
            planned_text = "Document upload is off on this link"
            record(width, "upload-off message present", planned_text in body_text)

            record(
                width,
                "no vendor or extract requests",
                not blocked_requests,
                str(blocked_requests),
            )

            page.select_option("#sample-select", "mixed")
            page.click("#btn-load-sample")
            page.fill("#officer-name", "Dr. Browser Test")
            page.click('#stepper button[data-step="4"]')
            for rule_id in ("R2", "R7", "R8"):
                page.check(f'input[name="dec-{rule_id}"][value="return"]')
            page.select_option("#deal-stage", "draft")
            page.click("#btn-sign")

            signed_state = page.evaluate(
                """() => {
                  const stored = JSON.parse(localStorage.getItem('shariahos-officer-review-v2') || '{}');
                  const banner = document.getElementById('locked-banner');
                  return Boolean(
                    stored.signedAt &&
                    document.getElementById('step-5').classList.contains('hidden') === false &&
                    banner &&
                    !banner.classList.contains('hidden') &&
                    banner.textContent.includes('Record signed and locked by')
                  );
                }"""
            )
            record(width, "Mixed issues reaches signed state", signed_state)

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
    print(f"\nDEFAULT OFF SUMMARY: {passed}/{total} PASSED, {failed} FAILED")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
