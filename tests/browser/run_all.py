import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SCRIPTS = [
    REPO / "tests" / "browser" / "audit_review.py",
    REPO / "tests" / "browser" / "test_reader.py",
    REPO / "tests" / "browser" / "check_default_off.py",
    REPO / "tests" / "browser" / "check_fixes.py",
]
SUMMARY_RE = re.compile(r"(?:AUDIT SUMMARY|READER E2E SUMMARY|DEFAULT OFF SUMMARY|CHECK FIXES SUMMARY):.*")


def main():
    failed = False
    for script in SCRIPTS:
        completed = subprocess.run(
            [sys.executable, str(script)],
            cwd=REPO,
            capture_output=True,
            text=True,
        )
        output = f"{completed.stdout}\n{completed.stderr}"
        summaries = SUMMARY_RE.findall(output)
        if summaries:
            print(f"{script.name}: {summaries[-1]}")
        else:
            print(f"{script.name}: NO TOTALS (exit {completed.returncode})")
        if completed.returncode != 0:
            failed = True
            print(f"--- {script.name} failure output ---")
            print(output.rstrip())

    print("FAIL" if failed else "PASS")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
