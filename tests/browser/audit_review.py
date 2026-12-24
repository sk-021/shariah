import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
URL = (REPO / "review.html").as_uri()
OUT_DIR = REPO / "tests" / "browser" / "out"
OUT_DIR.mkdir(parents=True, exist_ok=True)
DUMP_PATH = OUT_DIR / "findings-dump.txt"

SAMPLES = ["clean", "r1Issue", "mixed", "sparse"]
FORBIDDEN_RE = re.compile(r"\b(compliant|non-compliant|halal|haram|approved)\b", re.I)
VALID_LABELS = {
    "[\u2713] Met",
    "[!] Issue found",
    "[~] Needs review",
    "[?] Missing evidence",
    "Planned. Not checked.",
}
ISO_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}")

# Extract fact IDs from engine/rulepack.js
rp_text = (REPO / "engine" / "rulepack.js").read_text(encoding="utf-8")
m_json = re.search(r"var RULEPACK = (\{.*\});\s*if \(typeof module", rp_text, re.S)
RULEPACK = json.loads(m_json.group(1))
FACT_IDS = [f["id"] for f in RULEPACK["facts"]]
FACT_ID_RE = re.compile(r"\b(" + "|".join(re.escape(fid) for fid in FACT_IDS) + r")\b")

checks = []
def log_check(section, name, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    checks.append((section, name, status, detail))
    print(f"[{section}] {status}: {name}" + (f" | {detail}" if detail else ""))

def extract_cards(page):
    return page.evaluate("""() => {
      return Array.from(document.querySelectorAll('#findings-list .rule-card')).map(card => {
        const id = card.getAttribute('data-rule-id') || '';
        const flagEl = card.querySelector('.flag-badge');
        const flag = flagEl ? flagEl.textContent.trim() : '';
        const reasonEl = card.querySelector('.rule-reason');
        const reason = reasonEl ? reasonEl.textContent.trim() : '';
        const metaSpans = card.querySelectorAll('.rule-meta > span');
        const clauses = metaSpans[0] ? metaSpans[0].textContent.trim() : '';
        const tierEl = card.querySelector('.tier-chip');
        const tier = tierEl ? tierEl.textContent.trim() : '';
        const tierTitle = tierEl ? (tierEl.getAttribute('title') || '') : '';
        const quotes = Array.from(card.querySelectorAll('.rule-quotes li'));
        const locs = quotes.map(li => {
          const l = li.querySelector('.locator-text');
          return l ? l.textContent.trim() : '';
        }).filter(Boolean);
        return { id, flag, reason, clauses, tier, tierTitle, quoteCount: quotes.length, locators: locs };
      });
    }""")

def find_unformatted_money(text):
    # Look for bare 4+ digit numbers not inside ISO dates or deal refs or IDs like BOL-88412 / WR-3321 / SYN-2026-003
    bad = []
    # Mask ISO dates/timestamps and ref codes
    cleaned = re.sub(r"\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)?", " ", text)
    cleaned = re.sub(r"\b[A-Z]{2,5}-\d{3,}(?:-\d+)?\b", " ", cleaned)
    # Check AED amounts or money contexts: "AED 500000" or "(895000)"
    for m in re.finditer(r"(?:AED|USD|EUR|GBP)\s+(\d{4,})(?!\d)", cleaned):
        bad.append(m.group(0))
    for m in re.finditer(r"\((\d{4,}(?:\.\d+)?)\)", cleaned):
        bad.append(m.group(0))
    return bad

CONTRAST_JS = r"""() => {
  function parseColor(c) {
    if (!c) return null;
    const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }
  function blend(fg, bg) {
    const a = fg.a;
    return {
      r: Math.round(fg.r * a + bg.r * (1 - a)),
      g: Math.round(fg.g * a + bg.g * (1 - a)),
      b: Math.round(fg.b * a + bg.b * (1 - a)),
      a: 1
    };
  }
  function effectiveBg(el) {
    const stack = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const c = parseColor(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) stack.push(c);
      cur = cur.parentElement;
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) {
      bg = blend(stack[i], bg);
    }
    return bg;
  }
  function lum(c) {
    const a = [c.r, c.g, c.b].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function ratio(c1, c2) {
    const l1 = lum(c1), l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  const issues = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    const fgRaw = parseColor(cs.color);
    if (!fgRaw) continue;
    const bg = effectiveBg(el);
    const fg = fgRaw.a < 1 ? blend(fgRaw, bg) : fgRaw;
    const r = ratio(fg, bg);
    const fontSize = parseFloat(cs.fontSize);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
    const min = isLarge ? 3.0 : 4.5;
    if (r < min) {
      issues.push({
        tag: el.tagName.toLowerCase(),
        cls: el.className,
        text: node.nodeValue.trim().slice(0, 40),
        ratio: +r.toFixed(2),
        min,
        fg: cs.color,
        bg: `rgb(${bg.r},${bg.g},${bg.b})`,
        disabled: !!el.disabled
      });
    }
  }
  return issues;
}"""

def main():
    dump_lines = []
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------------- A & B ----------------
        ctx = browser.new_context(viewport={"width": 1366, "height": 900}, color_scheme="light", accept_downloads=True)
        page = ctx.new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        page.goto(URL, wait_until="domcontentloaded")
        page.evaluate("localStorage.clear()")
        page.reload(wait_until="domcontentloaded")

        b1_bad, b2_bad, b3_bad, b4_bad, b5_bad, b6_bad, b7_bad, b8_bad, b9_bad, b10_bad = [], [], [], [], [], [], [], [], [], []
        TIER_LEGEND = "T1 is official UAE text. T2 is the AAOIFI standard"
        PLANNED_LEAK_RE = re.compile(r"for 24 Dec|Not implemented|Show as listed", re.I)

        for sk in SAMPLES:
            page.click('#stepper button[data-step="1"]')
            page.select_option("#sample-select", sk)
            page.click("#btn-load-sample")

            for step_num in (1, 2, 3, 4, 5):
                page.click(f'#stepper button[data-step="{step_num}"]')
                banner = page.locator(".readiness-banner").inner_text().strip()
                if banner != "Draft readiness check. Not a Shariah ruling.":
                    b4_bad.append(f"{sk}/s{step_num}: banner={banner!r}")
                sec_text = page.locator(f"#step-{step_num}").inner_text()
                fm = FORBIDDEN_RE.findall(sec_text)
                if fm:
                    b5_bad.append(f"{sk}/s{step_num}: {set(fm)}")
                um = find_unformatted_money(sec_text)
                if um:
                    b2_bad.append(f"{sk}/s{step_num}: {um[:5]}")

                if step_num in (3, 4, 5):
                    leaks = PLANNED_LEAK_RE.findall(sec_text)
                    if leaks:
                        b8_bad.append(f"{sk}/s{step_num}: {set(leaks)}")

                if step_num == 3:
                    notice = page.locator("#step-3 .inline-notice").inner_text().strip()
                    if not (notice.startswith("Rule pack v3-draft. Checked on 24 Dec 2026 against Decree-Law 50/2022") and notice.endswith("No scholar or UAE lawyer has reviewed the rules yet.")):
                        b4_bad.append(f"{sk}/s3: notice={notice!r}")
                    if TIER_LEGEND not in sec_text:
                        b9_bad.append(f"{sk}/s3: missing legend")
                    chip_missing_aria = page.evaluate("""() => {
                      return Array.from(document.querySelectorAll('#findings-list .tier-chip'))
                        .filter(el => !(el.getAttribute('aria-label') || '').trim()).length;
                    }""")
                    if chip_missing_aria > 0:
                        b10_bad.append(f"{sk}/s3: {chip_missing_aria} chips missing aria-label")
                    cards = extract_cards(page)
                    dump_lines.append(f"=== SAMPLE: {sk} (1366 light, step 3) ===")
                    for c in cards:
                        dump_lines.append(
                            f"{c['id']} | flag={c['flag']} | reason={c['reason']} | clauses={c['clauses']} | "
                            f"tier={c['tier']} (title={c['tierTitle']!r}) | quotes={c['quoteCount']} | locators={c['locators']}"
                        )
                        if c["id"] in ("R11", "R12", "R13", "R14", "R15", "R16"):
                            if c["flag"] != "Planned. Not checked.":
                                b3_bad.append(f"{sk}/{c['id']}: {c['flag']!r}")
                        if c["flag"] not in VALID_LABELS:
                            b6_bad.append(f"{sk}/{c['id']}: {c['flag']!r}")
                        rf = FACT_ID_RE.findall(c["reason"])
                        if rf:
                            b1_bad.append(f"{sk}/{c['id']}: {rf}")
                        um_r = find_unformatted_money(c["reason"])
                        if um_r:
                            b2_bad.append(f"{sk}/{c['id']}: {um_r}")
                    dump_lines.append("")

                    # B7: Filter buttons counts & itemsToResolve
                    ev = page.evaluate("window.ShariahEngine.evaluate(JSON.parse(localStorage.getItem('shariahos-officer-review-v2')).facts, window.RULEPACK)")
                    expected_counts = {
                        "all": len(ev["rules"]),
                        "red": ev["summary"]["red"],
                        "amber": ev["summary"]["amber"],
                        "grey": ev["summary"]["grey"],
                        "green": ev["summary"]["green"],
                    }
                    sum_text = page.locator("#findings-summary").inner_text()
                    if f"Items to resolve: {ev['summary']['itemsToResolve']}" not in sum_text:
                        b7_bad.append(f"{sk}: itemsToResolve mismatch in {sum_text!r}")
                    for fk, fcount in expected_counts.items():
                        page.click(f'.btn-filter[data-filter="{fk}"]')
                        shown = page.locator("#findings-list .rule-card").count()
                        if shown != fcount:
                            b7_bad.append(f"{sk}/filter={fk}: expected={fcount}, shown={shown}")
                        btn_txt = page.locator(f'.btn-filter[data-filter="{fk}"]').inner_text().strip()
                        if not re.search(r"\b" + str(fcount) + r"\b", btn_txt):
                            b7_bad.append(f"{sk}/filterBtn={fk}: label={btn_txt!r} missing count {fcount}")
                    page.click('.btn-filter[data-filter="all"]')

                if step_num == 5:
                    if TIER_LEGEND not in sec_text:
                        b9_bad.append(f"{sk}/s5: missing legend")
                    # Also check record flag badges
                    r_flags = page.evaluate("Array.from(document.querySelectorAll('#record-content .flag-badge')).map(e => e.textContent.trim())")
                    for rf_txt in r_flags:
                        if rf_txt not in VALID_LABELS:
                            b6_bad.append(f"{sk}/s5: {rf_txt!r}")

        DUMP_PATH.write_text("\n".join(dump_lines), encoding="utf-8")

        log_check("B", "1. No raw fact id in any reason", len(b1_bad) == 0, "; ".join(b1_bad[:5]))
        log_check("B", "2. Money >= 1000 has thousands separators", len(b2_bad) == 0, "; ".join(b2_bad[:5]))
        log_check("B", "3. R11-R16 exact text 'Planned. Not checked.'", len(b3_bad) == 0, "; ".join(b3_bad[:5]))
        log_check("B", "4. Exact banner + step 3 rulepack line", len(b4_bad) == 0, "; ".join(b4_bad[:5]))
        log_check("B", "5. No forbidden words", len(b5_bad) == 0, "; ".join(b5_bad[:5]))
        log_check("B", "6. Exact flag labels", len(b6_bad) == 0, "; ".join(b6_bad[:5]))
        log_check("B", "7. Filter button counts & itemsToResolve", len(b7_bad) == 0, "; ".join(b7_bad[:5]))
        log_check("B", "8. No 'for 24 Dec', 'Not implemented', or 'Show as listed' in steps 3-5", len(b8_bad) == 0, "; ".join(b8_bad[:5]))
        log_check("B", "9. Tier legend present on step 3 and step 5", len(b9_bad) == 0, "; ".join(b9_bad[:5]))
        log_check("B", "10. Every tier chip has aria-label", len(b10_bad) == 0, "; ".join(b10_bad[:5]))

        # ---------------- C. BEHAVIOUR ----------------
        page.evaluate("localStorage.clear()")
        page.reload(wait_until="domcontentloaded")
        page.select_option("#sample-select", "mixed")
        page.click("#btn-load-sample")

        # C1: Confirm and Sign blocked with empty officer name
        page.locator('[data-confirm-fact="dealRef"]').click()
        confirm_err = page.locator("#action-error").inner_text().strip()
        page.click('#stepper button[data-step="4"]')
        sign_disabled_empty_name = page.is_disabled("#btn-sign")
        sign_hint_empty = page.locator("#sign-hint").inner_text().strip()
        log_check("C", "1. Confirm & Sign blocked with empty officer name",
                  bool(confirm_err) and sign_disabled_empty_name,
                  f"confirmErr={confirm_err!r}, signHint={sign_hint_empty!r}")

        # C2: Confirm sets confirmedBy (+1 audit); Edit sets found, empty quote (+1 ISO audit); Decision adds +1 audit
        page.fill("#officer-name", "Dr. Amina Yusuf")
        page.click('#stepper button[data-step="2"]')
        st_before_confirm = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2'))")
        confirm_before = len(st_before_confirm["auditLog"])
        page.locator('[data-confirm-fact="dealRef"]').click()
        st_after_confirm = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2'))")
        confirmed_by = st_after_confirm["facts"]["dealRef"]["confirmedBy"]
        confirm_delta = len(st_after_confirm["auditLog"]) - confirm_before
        confirm_last = st_after_confirm["auditLog"][-1]
        audit_before = len(st_after_confirm["auditLog"])
        page.fill("#fact-input-supplierName", "Edited Supplier LLC")
        page.locator("#fact-input-supplierName").blur()
        st_after_edit = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2'))")
        edited = st_after_edit["facts"]["supplierName"]
        edit_delta = len(st_after_edit["auditLog"]) - audit_before
        last_audit = st_after_edit["auditLog"][-1]
        page.click('#stepper button[data-step="4"]')
        dec_before = len(st_after_edit["auditLog"])
        page.check('input[name="dec-R7"][value="refer"]')
        st_after_dec = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2'))")
        dec_delta = len(st_after_dec["auditLog"]) - dec_before
        dec_last = st_after_dec["auditLog"][-1]
        c2_ok = (confirmed_by == "Dr. Amina Yusuf"
                 and confirm_delta == 1
                 and confirm_last["action"] == "fact_confirm"
                 and edited["state"] == "found"
                 and edited["quote"] == ""
                 and edit_delta == 1
                 and last_audit["action"] == "fact_edit"
                 and bool(ISO_RE.match(last_audit["timestamp"]))
                 and dec_delta == 1
                 and dec_last["action"] == "decision")
        log_check("C", "2. Confirm (+1), Edit (+1 found, empty quote, ISO), Decision (+1)", c2_ok,
                  f"confirmDelta={confirm_delta}, editDelta={edit_delta}, decDelta={dec_delta}, confirmedBy={confirmed_by!r}, state={edited['state']}, quote={edited['quote']!r}, ts={last_audit['timestamp']}")

        # C3: Missing facts show "Missing evidence"
        page.click('#stepper button[data-step="1"]')
        page.select_option("#sample-select", "sparse")
        page.click("#btn-load-sample")
        missing_pills = page.locator("#facts-container .state-missing").count()
        missing_text_ok = "Missing evidence" in page.locator("#facts-container").inner_text()
        log_check("C", "3. Missing facts show 'Missing evidence'", missing_pills > 30 and missing_text_ok, f"missingPills={missing_pills}")

        # C4: Close needs a reason, only amber can close, Sign gating
        page.click('#stepper button[data-step="1"]')
        page.select_option("#sample-select", "mixed")
        page.click("#btn-load-sample")
        page.click('#stepper button[data-step="4"]')
        red_close = page.locator('input[name="dec-R2"][value="close"]').count()
        page.check('input[name="dec-R7"][value="close"]')
        err_loc = page.locator('[data-verdict-rule="R7"] .inline-error')
        err_ok = err_loc.is_visible() and err_loc.inner_text().strip() == "A written reason is required to close a finding. Name the document or ruling." and red_close == 0
        dis1 = page.is_disabled("#btn-sign")
        page.fill("#dec-reason-R7", "Signed promise letter states it is binding.")
        dis2 = page.is_disabled("#btn-sign")  # R2, R8 still missing
        page.check('input[name="dec-R2"][value="return"]')
        page.check('input[name="dec-R8"][value="refer"]')
        dis_stage = page.is_disabled("#btn-sign")  # deal stage still missing
        page.select_option("#deal-stage", "draft")
        dis3 = page.is_disabled("#btn-sign") or not dis_stage
        log_check("C", "4. Close needs a reason, red cannot close & Sign gating", err_ok and dis1 and dis2 and not dis3,
                  f"errOk={err_ok}, dis1={dis1}, dis2={dis2}, dis3={dis3}")

        # C5: After Sign: controls locked, timestamp and name shown, cannot edit
        page.click("#btn-sign")
        st_signed = page.evaluate("JSON.parse(localStorage.getItem('shariahos-officer-review-v2'))")
        locked_banner = page.locator("#locked-banner").inner_text().strip()
        name_dis = page.is_disabled("#officer-name")
        load_dis = page.is_disabled("#btn-load-sample")
        page.click('#stepper button[data-step="2"]')
        fact_dis = page.is_disabled("#fact-input-dealRef")
        c5_ok = bool(st_signed["signedAt"]) and "Dr. Amina Yusuf" in locked_banner and name_dis and load_dis and fact_dis
        log_check("C", "5. After Sign: locked, timestamp & name shown", c5_ok,
                  f"banner={locked_banner!r}, nameDis={name_dis}, loadDis={load_dis}, factDis={fact_dis}")

        # C6: Reload restores state from localStorage key shariahos-officer-review-v2
        page.reload(wait_until="domcontentloaded")
        restored_name = page.input_value("#officer-name")
        restored_banner = page.locator("#locked-banner").inner_text().strip()
        log_check("C", "6. Reload restores state from localStorage",
                  restored_name == "Dr. Amina Yusuf" and "Dr. Amina Yusuf" in restored_banner,
                  f"name={restored_name!r}")

        # C8: JSON export contents
        page.click('#stepper button[data-step="5"]')
        with page.expect_download() as dl_info:
            page.click("#btn-download-json")
        dl_path = OUT_DIR / "audit-export.json"
        dl_info.value.save_as(str(dl_path))
        exp = json.loads(dl_path.read_text(encoding="utf-8"))
        req_keys = ["documentName", "officerName", "outcome", "sources", "signedAt", "rulepackVersion", "facts", "rules", "decisions", "auditLog"]
        miss_keys = [k for k in req_keys if not exp.get(k)]
        log_check("C", "8. JSON export contains all required fields",
                  len(miss_keys) == 0 and exp["rulepackVersion"] == "v3-draft",
                  f"missing={miss_keys}, version={exp.get('rulepackVersion')}")

        # C9: Print emulation + page.pdf
        page.emulate_media(media="print")
        nav_hidden = not page.locator(".site-header").is_visible()
        banner_visible = page.locator(".readiness-banner").is_visible()
        stepper_hidden = not page.locator("#stepper").is_visible()
        rec_visible = page.locator("#step-5").is_visible()
        pdf_path = OUT_DIR / "audit-print.pdf"
        pdf_bytes = page.pdf(path=str(pdf_path), format="A4", print_background=False)
        page_count = len(re.findall(rb"/Type\s*/Page\b", pdf_bytes))
        page.emulate_media(media="screen")
        log_check("C", "9. Print emulation + PDF output",
                  nav_hidden and banner_visible and stepper_hidden and rec_visible and page_count >= 1,
                  f"navHidden={nav_hidden}, bannerVisible={banner_visible}, pages={page_count}")

        ctx.close()

        # C7: localStorage throwing
        ctx_err = browser.new_context(viewport={"width": 1366, "height": 900})
        ctx_err.add_init_script("""
          Object.defineProperty(window, 'localStorage', {
            get() { throw new Error('SecurityError: storage disabled'); }
          });
        """)
        p_err = ctx_err.new_page()
        p_err.goto(URL, wait_until="domcontentloaded")
        warn_vis = p_err.locator("#storage-warning").is_visible()
        warn_txt = p_err.locator("#storage-warning").inner_text().strip() if warn_vis else ""
        p_err.select_option("#sample-select", "clean")
        p_err.click("#btn-load-sample")
        on_step2 = p_err.locator("#step-2").is_visible()
        log_check("C", "7. localStorage throws: works + warning shown",
                  warn_vis and warn_txt == "Not saved in this browser" and on_step2,
                  f"warn={warn_txt!r}, step2={on_step2}")
        ctx_err.close()

        # C10: Keyboard-only flow on mixed sample through Sign
        ctx_kb = browser.new_context(viewport={"width": 1366, "height": 900})
        p_kb = ctx_kb.new_page()
        p_kb.goto(URL, wait_until="domcontentloaded")
        p_kb.evaluate("localStorage.clear()")
        p_kb.reload(wait_until="domcontentloaded")
        kb_issues = []
        p_kb.focus("#officer-name")
        p_kb.keyboard.type("Dr. Khalid Noor")
        # Select mixed sample via keyboard
        p_kb.focus("#sample-select")
        p_kb.keyboard.press("ArrowDown")
        p_kb.keyboard.press("ArrowDown")
        cur_sample = p_kb.input_value("#sample-select")
        if cur_sample != "mixed":
            kb_issues.append(f"sample select ended at {cur_sample}")
        p_kb.keyboard.press("Tab")
        p_kb.keyboard.press("Enter")  # Use sample pack -> step 2
        if not p_kb.locator("#step-2").is_visible():
            kb_issues.append("Enter on Use sample pack did not advance to step 2")
        # Go to step 4 directly via stepper button keyboard focus
        p_kb.focus('#stepper button[data-step="4"]')
        p_kb.keyboard.press("Enter")
        # Make decisions via keyboard
        p_kb.focus('input[name="dec-R2"][value="return"]')
        p_kb.keyboard.press("Space")
        p_kb.focus('input[name="dec-R7"][value="return"]')
        p_kb.keyboard.press("Space")
        p_kb.focus('input[name="dec-R8"][value="return"]')
        p_kb.keyboard.press("Space")
        p_kb.focus("#deal-stage")
        p_kb.keyboard.press("ArrowDown")
        p_kb.focus("#btn-sign")
        if p_kb.is_disabled("#btn-sign"):
            kb_issues.append("btn-sign remained disabled after keyboard decisions")
        else:
            p_kb.keyboard.press("Enter")
        if not p_kb.locator("#step-5").is_visible():
            kb_issues.append("Enter on Sign did not reach step 5")
        log_check("C", "10. Keyboard-only flow through Sign", len(kb_issues) == 0, "; ".join(kb_issues))
        ctx_kb.close()

        # ---------------- D. LAYOUT AUDIT ----------------
        d1_bad, d2_bad, d3_bad, d4_bad, d5_bad = [], [], [], [], []
        for width in (390, 820, 1366):
            for scheme in ("light", "dark"):
                ctx_d = browser.new_context(viewport={"width": width, "height": 900}, color_scheme=scheme)
                pd = ctx_d.new_page()
                pd.goto(URL, wait_until="domcontentloaded")
                pd.evaluate("localStorage.clear()")
                pd.reload(wait_until="domcontentloaded")
                pd.select_option("#sample-select", "mixed")
                pd.click("#btn-load-sample")
                pd.fill("#officer-name", "Dr. Audit Tester")

                for step_num in (1, 2, 3, 4, 5):
                    pd.click(f'#stepper button[data-step="{step_num}"]')
                    tag = f"{width}/{scheme}/s{step_num}"
                    # D1: horizontal page scroll
                    sw = pd.evaluate("document.documentElement.scrollWidth")
                    iw = pd.evaluate("window.innerWidth")
                    if sw > iw + 1:
                        d1_bad.append(f"{tag}: {sw}>{iw}")

                    # D2: clipped text (overflow hidden with scrollWidth > clientWidth)
                    clipped = pd.evaluate("""() => {
                      const out = [];
                      for (const el of document.querySelectorAll('*')) {
                        const cs = getComputedStyle(el);
                        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                        if (cs.overflowX === 'hidden' && el.scrollWidth > el.clientWidth + 2 && el.tagName !== 'BODY' && el.tagName !== 'HTML') {
                          out.push(el.tagName.toLowerCase() + '.' + (el.className || '') + ' (' + el.scrollWidth + '>' + el.clientWidth + ')');
                        }
                      }
                      return out.slice(0, 5);
                    }""")
                    if clipped:
                        d2_bad.append(f"{tag}: {clipped}")

                    # D3: interactive targets < 44px at widths < 900
                    if width < 900:
                        small = pd.evaluate("""() => {
                          const out = [];
                          const sels = 'button, a, input:not([type=radio]):not([disabled]), select:not([disabled]), textarea:not([disabled])';
                          for (const el of document.querySelectorAll(sels)) {
                            const r = el.getBoundingClientRect();
                            if (r.width === 0 || r.height === 0) continue;
                            const cs = getComputedStyle(el);
                            if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                            if (el.classList.contains('skip-link')) continue;
                            if (r.height < 43.5) {
                              out.push((el.id || el.tagName.toLowerCase() + ':' + (el.textContent||'').trim().slice(0,18)) + '=' + r.height.toFixed(1) + 'px');
                            }
                          }
                          return out.slice(0, 5);
                        }""")
                        if small:
                            d3_bad.append(f"{tag}: {small}")

                    # D4: contrast check
                    c_issues = pd.evaluate(CONTRAST_JS)
                    for ci in c_issues:
                        entry = f"{tag} {ci['tag']}.{ci['cls']} '{ci['text']}' ratio={ci['ratio']}<{ci['min']} (fg={ci['fg']} bg={ci['bg']} dis={ci['disabled']})"
                        if entry not in d4_bad:
                            d4_bad.append(entry)

                    # D5: focus ring check on 1366 light step 1 & step 3 & step 4
                    if width == 1366 and scheme == "light" and step_num in (1, 3, 4):
                        ring_issues = pd.evaluate("""() => {
                          const bad = [];
                          const sels = document.querySelectorAll('a, button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
                          for (const el of sels) {
                            const r = el.getBoundingClientRect();
                            if (r.width === 0 || r.height === 0) continue;
                            if (el.classList.contains('skip-link')) continue;
                            el.focus();
                            const cs = getComputedStyle(el);
                            const ow = parseFloat(cs.outlineWidth) || 0;
                            if (ow < 2) {
                              bad.push((el.id || el.textContent.trim().slice(0, 20)) + ' outline=' + cs.outlineWidth);
                            }
                          }
                          return bad;
                        }""")
                        if ring_issues:
                            d5_bad.append(f"{tag}: {ring_issues[:5]}")

                ctx_d.close()

        log_check("D", "1. No horizontal page scroll (390/820/1366 light/dark)", len(d1_bad) == 0, "; ".join(d1_bad[:5]))
        log_check("D", "2. No clipped text (overflow hidden)", len(d2_bad) == 0, "; ".join(d2_bad[:5]))
        log_check("D", "3. Touch targets >= 44px below 900px", len(d3_bad) == 0, "; ".join(d3_bad[:5]))
        log_check("D", "4. WCAG contrast >= 4.5 (3.0 large)", len(d4_bad) == 0, f"{len(d4_bad)} issues: " + " || ".join(d4_bad[:8]))
        log_check("D", "5. 2px focus ring visible on tab stops", len(d5_bad) == 0, "; ".join(d5_bad[:5]))

        # Viewport (non-full_page) screenshots of step 4 after scrolling to Sign button
        for vw in (390, 1366):
            cv = browser.new_context(viewport={"width": vw, "height": 900}, color_scheme="light")
            pv = cv.new_page()
            pv.goto(URL, wait_until="domcontentloaded")
            pv.evaluate("localStorage.clear()")
            pv.reload(wait_until="domcontentloaded")
            pv.select_option("#sample-select", "mixed")
            pv.click("#btn-load-sample")
            pv.click('#stepper button[data-step="4"]')
            pv.locator("#btn-sign").scroll_into_view_if_needed()
            pv.screenshot(path=str(OUT_DIR / f"step4-viewport-{vw}-light.png"), full_page=False)
            overlap = pv.evaluate("""() => {
              const btn = document.getElementById('btn-sign').getBoundingClientRect();
              const banner = document.querySelector('.readiness-banner').getBoundingClientRect();
              const header = document.querySelector('.site-header').getBoundingClientRect();
              const ovBanner = btn.top < banner.bottom && btn.bottom > banner.top;
              const ovHeader = btn.top < header.bottom && btn.bottom > header.top;
              return { ovBanner, ovHeader, btnTop: +btn.top.toFixed(1), bannerBottom: +banner.bottom.toFixed(1), headerBottom: +header.bottom.toFixed(1) };
            }""")
            log_check("D", f"6. Step 4 viewport Sign button clear of banner/header ({vw}px)", not overlap["ovBanner"] and not overlap["ovHeader"], str(overlap))
            cv.close()

        browser.close()

    total = len(checks)
    passed = sum(1 for c in checks if c[2] == "PASS")
    failed = total - passed
    print(f"\nAUDIT SUMMARY: {passed}/{total} PASSED, {failed} FAILED")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    main()
