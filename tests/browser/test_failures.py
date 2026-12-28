"""Failure tests: damaged storage, slow uploads, two tabs, bad input, wrong AI answers, bad files.

Serves dist/ with the real _headers file, so the content security policy is tested too.
Run after `npm run build`.
"""
import functools
import http.server
import json
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
DIST = REPO / "dist"
DEALS = REPO / "tests" / "fixtures" / "deals"
KEY = "shariahos-officer-review-v2"
HEADERS = [line.strip().split(": ", 1) for line in (DIST / "_headers").read_text().splitlines() if line.startswith("  ")]
FILE_WAIT_MS = 700


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        for name, value in HEADERS:
            self.send_header(name, value)
        super().end_headers()


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(DIST)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}/"
URL = BASE + "review.html?reader=1"
results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("PASS" if ok else "FAIL") + " | " + name + ("" if ok else f" | {str(detail)[:400]}"))


fixture = json.loads((DEALS / "A-clean.expected-facts.json").read_text())["facts"]
CLEAN_TEXT = (DEALS / "A-clean.txt").read_text()


def ai_facts(**changes):
    facts = {k: {"value": v["value"], "quote": v.get("quote") or "", "locator": "", "confidence": 0.9, "state": v["state"]} for k, v in fixture.items()}
    facts.update(changes)
    return facts


def answer(facts, **extra):
    return dict(status=200, content_type="application/json", body=json.dumps({"mode": "live", "facts": facts, **extra}))


with sync_playwright() as p:
    browser = p.chromium.launch()

    def new_page(**options):
        context = browser.new_context(viewport={"width": 1366, "height": 820}, accept_downloads=True, **options)
        page = context.new_page()
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)[:200]))
        page.on("console", lambda m: page.errors.append(m.text[:200]) if m.type == "error" and "favicon" not in str(m.location) else None)
        page.on("dialog", lambda d: d.accept())
        page.goto(URL)
        page.wait_for_function("!document.getElementById('file-upload').disabled")
        return context, page

    def stored(page):
        return json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))

    def upload(page, name="deal.txt", data=None):
        page.set_input_files("#file-upload", {"name": name, "mimeType": "application/octet-stream", "buffer": CLEAN_TEXT.encode() if data is None else data})

    def step(page, n):
        page.click(f'#stepper button[data-step="{n}"]')

    def sign_clean(page, officer="A. Officer"):
        page.click("#btn-load-sample")
        page.fill("#officer-name", officer)
        step(page, 4)
        page.select_option("#deal-stage", "draft")
        page.click("#btn-sign")

    # 1. Damaged storage never gives a blank page or a crash
    damaged = {
        "not json": "{oops",
        "a list": "[1,2]",
        "step 99": {"step": 99},
        "unknown filter": {"step": 3, "filter": "zzz"},
        "bad audit log": {"step": 5, "auditLog": [None, 5, {"action": None, "detail": {"x": 1}}]},
        "facts as list": {"step": 2, "facts": [1, 2]},
        "bad decisions": {"step": 4, "decisions": {"R2": "x", "R7": None, "R1": {"choice": "zzz", "reason": 5}}, "checks": {"R1.1": 7}, "dealStage": {}},
        "name is an object": {"step": 1, "officerName": {"a": 1}, "documentName": 5},
        "bad signed date": {"step": 5, "signedAt": "yesterday"},
        "bad frozen copy": {"step": 5, "signedAt": "2026-12-24T10:00:00.000Z", "frozen": {"sources": [], "clauses": {}, "evaluation": {"rules": [{}], "summary": {}}}},
        "wrong value types": {"step": 2, "facts": {"costPrice": {"value": {"x": 1}, "state": "found"}, "saleDate": {"value": [], "state": "weird"}, "promiseType": {"value": "zzz", "state": "found"}}},
    }
    for name, value in damaged.items():
        context, page = new_page()
        page.evaluate("([k,v]) => localStorage.setItem(k, v)", [KEY, value if isinstance(value, str) else json.dumps(value)])
        page.reload()
        page.wait_for_timeout(200)
        panels = page.evaluate("[...document.querySelectorAll('main section.panel')].filter(s => !s.classList.contains('hidden')).length")
        cards = page.locator("#findings-list .rule-card").count()
        page.locator("#stepper button").nth(1).click()
        rows = page.locator("[data-fact-row]").count()
        check("damaged storage: " + name, panels == 1 and cards == 16 and rows == 41 and not page.errors, (panels, cards, rows, page.errors))
        context.close()

    # 2. A slow upload never wipes newer work
    context, page = new_page()
    held = []
    page.route("**/extract", lambda route: held.append(route))
    upload(page)
    page.wait_for_timeout(300)
    body = json.loads(held[0].request.post_data)
    check("only the text is sent, not the file name", list(body) == ["text"], list(body))
    sign_clean(page)
    held[0].fulfill(**answer(ai_facts()))
    page.wait_for_timeout(400)
    check("late upload does not touch a signed record", page.is_visible("#locked-banner") and stored(page)["documentName"] == "Clean deal")
    check("officer is told the late result was dropped", "result was not used" in page.inner_text("#sync-notice"))
    context.close()

    context, page = new_page()
    held = []
    page.route("**/extract", lambda route: held.append(route))
    upload(page)
    page.wait_for_timeout(300)
    step(page, 5)
    page.click("#btn-start-new-review")
    page.click("#confirm-new-review")
    held[0].fulfill(**answer(ai_facts()))
    page.wait_for_timeout(400)
    check("late upload does not fill a cleared review", stored(page)["documentName"] == "No deal loaded")
    context.close()

    # 3. Two tabs
    context, page = new_page()
    page.click("#btn-load-sample")
    other = context.new_page()
    other.goto(URL)
    other.wait_for_timeout(300)
    page.fill("#officer-name", "A. Officer")
    step(page, 4)
    page.select_option("#deal-stage", "draft")
    page.click("#btn-sign")
    page.wait_for_timeout(200)
    check("other tab shows the signed record", other.is_visible("#locked-banner") and other.is_disabled("#officer-name"))
    check("other tab says why it changed", "another tab" in other.inner_text("#sync-notice"))
    context.close()

    context, page = new_page()
    page.click("#btn-load-sample")
    signed = json.dumps({**stored(page), "signedAt": "2026-12-24T10:00:00.000Z", "officerName": "Other Tab"})
    # Same page writes do not fire a storage event, so this is a tab that missed the event.
    page.evaluate("([k,v]) => localStorage.setItem(k, v)", [KEY, signed])
    page.fill("#officer-name", "B")
    page.wait_for_timeout(150)
    check("a stale tab cannot overwrite a signed record", stored(page)["signedAt"] and stored(page)["officerName"] == "Other Tab" and page.is_visible("#locked-banner"))
    context.close()

    # 4. Keyboard and mouse: focus and clicks survive an update
    context, page = new_page()
    page.click("#btn-load-sample")
    page.fill("#officer-name", "A. Officer")
    page.focus("#fact-input-costPrice")
    page.keyboard.press("Control+A")
    page.keyboard.type("500000")
    page.keyboard.press("Tab")
    page.wait_for_timeout(100)
    check("Tab after an edit goes to the next control", page.evaluate("document.activeElement.dataset.confirmFact") == "costPrice", page.evaluate("document.activeElement.outerHTML.slice(0,120)"))
    page.keyboard.press("Enter")
    page.wait_for_timeout(100)
    check("focus stays on Confirm after Enter", page.evaluate("document.activeElement.dataset.confirmFact") == "costPrice")
    page.click("#fact-input-assetDescription")
    page.keyboard.press("Control+A")
    page.keyboard.type("One new milling machine with a long description text")
    page.locator('[data-confirm-fact="assetDescription"]').click()
    page.wait_for_timeout(100)
    fact = stored(page)["facts"]["assetDescription"]
    check("type then click Confirm works in one go", fact["confirmedBy"] == "A. Officer" and fact["value"].startswith("One new"), fact)
    page.locator("[data-confirm-group]").first.click()
    check("group confirm logs each fact", any("with its group" in e["detail"] for e in stored(page)["auditLog"]))

    # 5. Numbers and dates
    def type_fact(fact_id, text):
        page.fill(f"#fact-input-{fact_id}", text)
        page.dispatch_event(f"#fact-input-{fact_id}", "change")
        row = page.locator(f'[data-fact-row="{fact_id}"]')
        return stored(page)["facts"][fact_id]["value"], row.locator(".fact-error").count()

    for text, expected in {"1,250,000.50": 1250000.5, "12,50,000": 1250000, "500 000": 500000, "\u0661\u0662\u0663": 123, "\u0665\u0660\u0660\u066c\u0660\u0660\u0660": 500000, "0": 0}.items():
        check(f"amount {text!r} is read", type_fact("costPrice", text) == (expected, 0), type_fact("costPrice", text))
    type_fact("costPrice", "777")
    for text in ["1.250,00", "1.250", "1,2,3", "-500", "1e5", "AED 500", "9999999999999", "abc"]:
        got = type_fact("costPrice", text)
        check(f"amount {text!r} is refused, old value kept", got == (777, 1), got)
    check("error says what is still saved", "The saved value is AED 777" in page.locator('[data-fact-row="costPrice"] .fact-error').inner_text())
    for text in ["250", "-1", "abc"]:
        type_fact("supplierClientOwnershipPct", "10")
        got = type_fact("supplierClientOwnershipPct", text)
        check(f"ownership {text!r} is refused", got == (10, 1), got)
    check("ownership 50.5% is read", type_fact("supplierClientOwnershipPct", "50.5%") == (50.5, 0))
    type_fact("saleDate", "2026-10-09")
    for text in ["2026-02-30", "09/10/2026", "2062-1-1", "0226-10-09", "2226-10-09"]:
        got = type_fact("saleDate", text)
        check(f"date {text!r} is refused", got == ("2026-10-09", 1), got)
    page.fill('[data-source-fact="costPrice"]', "p.3, clause 2")
    page.dispatch_event('[data-source-fact="costPrice"]', "change")
    step(page, 5)
    check("source of a typed value is in the record", "Manual entry: p.3, clause 2" in page.inner_text("#record-content"))
    check("no script errors while editing", not page.errors, page.errors)
    context.close()

    # 6. Wrong AI answers are never shown as found
    context, page = new_page()
    bad = ai_facts()
    bad["costPrice"]["value"] = 999999
    bad["saleDate"]["value"] = "2026-12-31"
    bad["saleContractSeparate"] = {"value": True, "quote": "the", "locator": "p.77", "confidence": 1, "state": "found"}
    bad["supplierName"] = {"value": "Ghost Trading", "quote": "This text is not in the document", "locator": "p.1", "confidence": 1, "state": "found"}
    page.route("**/extract", lambda route: route.fulfill(**answer(bad)))
    upload(page)
    page.wait_for_selector("#step-2:not(.hidden)")
    facts = stored(page)["facts"]
    check("AI number not in its quote is ambiguous", facts["costPrice"]["state"] == "ambiguous" and "different number" in facts["costPrice"]["note"], facts["costPrice"])
    check("AI date not in its quote is ambiguous", facts["saleDate"]["state"] == "ambiguous", facts["saleDate"])
    check("one-word quote proves nothing", facts["saleContractSeparate"]["state"] == "ambiguous", facts["saleContractSeparate"])
    check("quote not in the document is dropped", facts["supplierName"]["state"] == "missing")
    check("officer sees the reason next to the fact", "Check this: The quote shows a different number." in page.inner_text('[data-fact-row="costPrice"]'))
    notes = page.inner_text("#extraction-warning")
    check("reading notes count the problems", "3 values do not match" in notes and "1 AI answer was dropped" in notes, notes)
    page.reload()
    check("reading notes survive a reload", page.inner_text("#extraction-warning") == notes)
    context.close()

    context, page = new_page()
    page.route("**/extract", lambda route: route.fulfill(**answer({})))
    upload(page)
    page.wait_for_selector("#step-2:not(.hidden)")
    check("empty AI answer is called out", "No facts were found" in page.inner_text("#extraction-warning"))
    context.close()

    context, page = new_page()
    lease = {k: {"value": None, "quote": "", "state": "missing"} for k in fixture}
    lease["currency"] = {"value": "AED", "quote": "Annual rent is AED 120,000", "state": "found"}
    page.route("**/extract", lambda route: route.fulfill(**answer(lease)))
    upload(page, data=b"OFFICE LEASE. Annual rent is AED 120,000.")
    page.wait_for_selector("#step-2:not(.hidden)")
    check("a file of another kind is called out", "may not be a Murabaha document" in page.inner_text("#extraction-warning"))
    context.close()

    context, page = new_page()
    page.route("**/extract", lambda route: route.fulfill(status=502, content_type="application/json", body=json.dumps({"error": "Model relay request failed.", "upstreamStatus": 503})))
    upload(page)
    page.wait_for_timeout(500)
    check("a busy AI service is explained", "busy" in page.inner_text("#reader-status"), page.inner_text("#reader-status"))
    context.close()

    for status, text in {413: "too long for the AI service", 429: "busy", 403: "Origin not permitted", 502: "relay"}.items():
        context, page = new_page()
        page.route("**/extract", lambda route: route.fulfill(status=status, content_type="application/json", body=json.dumps({"error": "Origin not permitted." if status == 403 else "Model relay request failed."})))
        upload(page)
        page.wait_for_timeout(500)
        check(f"relay error {status} has a clear message", text in page.inner_text("#reader-status"), page.inner_text("#reader-status"))
        context.close()

    # 7. Hostile text stays text
    x = "<img src=x onerror=window.__x=1>"
    context, page = new_page()
    page.route("**/extract", lambda route: route.fulfill(**answer(ai_facts(customerName={"value": x, "quote": x, "locator": x, "confidence": 1, "state": "found"}))))
    page.fill("#issc-ref", x)
    page.fill("#officer-unit", x)
    page.fill("#officer-name", x)
    upload(page, name=x.replace("/", "") + ".txt", data=(x + "\n" + CLEAN_TEXT).encode())
    page.wait_for_selector("#step-2:not(.hidden)")
    page.locator('[data-confirm-fact="customerName"]').click()
    for n in (2, 3, 4, 5):
        step(page, n)
    check("hostile text does not run", page.evaluate("window.__x || 0") == 0 and x in page.inner_text("#record-content"))
    check("no policy or script errors", not page.errors, page.errors)
    context.close()

    # 8. Bad files get a plain message
    context, page = new_page()
    for name, (data, text) in {
        "fake.pdf": (b"not a pdf", "not a real .pdf file"),
        "fake.docx": (b"junk junk", "not a real .docx file"),
        "fake.xlsx": (b"junk junk", "not a real .xlsx file"),
        "locked.xlsx": (b"\xd0\xcf\x11\xe0 old office", "password protected"),
        "broken.PDF": (b"%PDF-1.4 broken", "Could not read"),
        "broken.docx": (b"PK\x03\x04junk", "Could not read"),
        "noext": (b"abc", "Unsupported file type"),
        "old.doc": (b"abc", "Unsupported file type"),
        "blank.txt": (b"   \n  ", "No readable text"),
        "cp1256.txt": ("\u0627\u0644\u062b\u0645\u0646".encode("cp1256"), "Save it as UTF-8"),
        "big.txt": (b"a" * (5 * 1024 * 1024 + 1), "5 MB"),
    }.items():
        upload(page, name=name, data=data)
        page.wait_for_timeout(FILE_WAIT_MS)
        message = page.inner_text("#reader-status") if page.is_visible("#reader-status") else ""
        check("bad file " + name, text in message and page.is_visible("#step-1"), message)
    context.close()

    # Real files of each type still work under the security policy
    for name in ("A-clean.txt", "A-clean.docx", "A-clean.xlsx", "A-clean.pdf"):
        path = DEALS / name
        if not path.exists():
            continue
        context, page = new_page()
        sent = []
        page.route("**/extract", lambda route: (sent.append(json.loads(route.request.post_data)["text"]), route.fulfill(**answer(ai_facts()))))
        page.set_input_files("#file-upload", str(path))
        page.wait_for_timeout(1500)
        check("real file " + name, page.is_visible("#step-2") and sent and "210" in sent[0] and not page.errors, (page.errors, page.inner_text("#reader-status") if page.is_visible("#reader-status") else ""))
        context.close()

    # 9. A signed record keeps the rules it was signed with
    context, page = new_page()
    sign_clean(page)
    before = page.inner_text("#record-content")
    changed = (DIST / "engine" / "rulepack.js").read_text().replace("v3-draft", "v9-new").replace("Own and possess before sale", "Changed rule title")
    page.route("**/engine/rulepack.js", lambda route: route.fulfill(content_type="application/javascript", body=changed))
    page.reload()
    step(page, 5)
    check("signed record is frozen", page.inner_text("#record-content") == before and "v9-new" not in before)
    with page.expect_download() as download:
        page.click("#btn-download-json")
    exported = json.loads(Path(download.value.path()).read_text())
    check("signed export uses the signed rules", exported["rulepackVersion"] == "v3-draft" and exported["recordStatus"] == "Signed" and exported["dealStage"].startswith("Draft"))
    check("file is named after the deal", re.fullmatch(r"shariahos-review-[A-Za-z0-9._-]+\.json", download.value.suggested_filename) and "clean" not in download.value.suggested_filename, download.value.suggested_filename)
    context.close()

    # 10. Officer powers: signed deal, hand checks, outcome wording
    context, page = new_page()
    page.select_option("#sample-select", "mixed")
    page.click("#btn-load-sample")
    page.fill("#officer-name", "A. Officer")
    step(page, 4)
    page.check('input[name="dec-R2"][value="return"]')
    page.check('input[name="dec-R7"][value="close"]')
    page.fill("#dec-reason-R7", "ok")
    check("a two-letter reason does not close a finding", "needs a written reason" in page.inner_text("#sign-blockers"))
    page.fill("#dec-reason-R7", "Promise letter of 14 Oct says it is binding.")
    page.check('input[name="dec-R8"][value="refer"]')
    check("signing needs the deal stage", page.is_disabled("#btn-sign") and "already signed" in page.inner_text("#sign-blockers"))
    page.locator("#hand-checks summary").click()
    page.select_option("#check-R8-2", "return")
    page.select_option("#deal-stage", "signed")
    check("signed deal: an issue can only go to the ISSC", page.locator('input[name="dec-R2"]').count() == 1 and page.locator('input[name="dec-R2"][value="refer"]').count() == 1)
    state = stored(page)
    check("signed deal: old return actions are cleared", "R2" not in state["decisions"] and "R8.2" not in state["checks"], state["decisions"])
    page.check('input[name="dec-R2"][value="refer"]')
    page.select_option("#check-R8-2", "refer")
    page.select_option("#check-R16-1", "ok")
    page.click("#btn-sign")
    record = page.inner_text("#record-content")
    check("outcome lists what was not done", "Refer to ISSC. Not done:" in record and "facts not confirmed by the officer" in record and "22 hand checks not answered" in record, record[:600])
    check("record shows hand checks, stage and sources", all(t in record for t in ["Problem: refer to ISSC", "Sale contract already signed", "uaelegislation.gov.ae/en/legislations/4011", "22 of 24 hand checks were not answered"]))
    context.close()

    context, page = new_page()
    step(page, 5)
    check("unsigned record says so", "Unsigned draft" in page.inner_text("#record-content"))
    page.goto(BASE + "404.html")
    check("404 page works from any folder", page.locator('a[href="/review.html"]').count() == 1 and "Page not found" in page.inner_text("h1"))
    for name in ("index.html", "commodity.html"):
        page.goto(BASE + name)
        page.wait_for_timeout(200)
        check(f"{name} loads under the security policy", not page.errors, page.errors)
    context.close()
    browser.close()

print(f"FAILURE TESTS SUMMARY: {sum(results)}/{len(results)} PASSED, {len(results) - sum(results)} FAILED")
if not all(results):
    raise SystemExit(1)
