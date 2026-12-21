import json
import textwrap
from pathlib import Path
from docx import Document
from openpyxl import Workbook
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

REPO = Path(r"C:\Users\SK\Documents\shariah-repo")
FIX_DIR = REPO / "tests" / "fixtures"
FIX_DIR.mkdir(parents=True, exist_ok=True)

samples = json.loads((REPO / "engine" / "samples.json").read_text(encoding="utf-8"))
clean = samples["clean"]

lines = ["Synthetic Murabaha Deal Document (Clean Sample)", ""]
for fid, entry in clean.items():
    q = entry.get("quote", "").strip()
    if q:
        lines.append(q)

# 1. TXT
(FIX_DIR / "clean.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")

# 2. Fee-free TXT (exclude commitmentFee, facilityFee, securityDeposit, securityDepositRefundable, earnestMoneyAtPromise, feasibilityFeeRequestedByClient)
FEE_IDS = {"commitmentFee", "facilityFee", "securityDeposit", "securityDepositRefundable", "earnestMoneyAtPromise", "feasibilityFeeRequestedByClient"}
fee_free_lines = ["Synthetic Murabaha Deal Document (No Fee Clauses)", ""]
for fid, entry in clean.items():
    if fid in FEE_IDS:
        continue
    q = entry.get("quote", "").strip()
    if q:
        fee_free_lines.append(q)
(FIX_DIR / "fee-free.txt").write_text("\n".join(fee_free_lines) + "\n", encoding="utf-8")

# 3. DOCX
doc = Document()
doc.add_heading("Synthetic Murabaha Deal Document (Clean Sample)", level=1)
for fid, entry in clean.items():
    q = entry.get("quote", "").strip()
    if q:
        doc.add_paragraph(q)
doc.save(str(FIX_DIR / "clean.docx"))

# 4. XLSX
wb = Workbook()
ws = wb.active
ws.title = "Deal"
ws.append(["Field", "Clause"])
for fid, entry in clean.items():
    q = entry.get("quote", "").strip()
    if q:
        ws.append([fid, q])
wb.save(str(FIX_DIR / "clean.xlsx"))

# 5. Text PDF
pdf_path = FIX_DIR / "clean.pdf"
c = canvas.Canvas(str(pdf_path), pagesize=letter)
width, height = letter
y = height - 50
c.setFont("Helvetica-Bold", 13)
c.drawString(48, y, "Synthetic Murabaha Deal Document (Clean Sample)")
y -= 24
c.setFont("Helvetica", 10)
for fid, entry in clean.items():
    q = entry.get("quote", "").strip()
    if not q:
        continue
    for line in textwrap.wrap(q, width=92):
        if y < 60:
            c.showPage()
            c.setFont("Helvetica", 10)
            y = height - 50
        c.drawString(48, y, line)
        y -= 15
c.save()

# 6. Scanned (image-only / zero text) PDF
scan_path = FIX_DIR / "scanned.pdf"
cs = canvas.Canvas(str(scan_path), pagesize=letter)
cs.rect(72, 200, 468, 400, stroke=1, fill=0)
cs.line(72, 200, 540, 600)
cs.line(72, 600, 540, 200)
cs.showPage()
cs.save()

print("Generated fixtures in", FIX_DIR)
for p in sorted(FIX_DIR.iterdir()):
    print(f"  {p.name}: {p.stat().st_size} bytes")
