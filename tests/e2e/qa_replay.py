"""QA estático do núcleo Sports Engine / Instant Replay (somente stdlib)."""
from __future__ import annotations
import re, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
REQUIRED = [
    "src/data/sports-engine-constants.js", "src/data/sports-engine-rng.js",
    "src/data/sports-engine-events.js", "src/data/sports-engine-buffer.js",
    "src/data/sports-engine-match.js", "src/data/sports-engine-cameras.js",
    "src/data/sports-engine-playlist.js", "src/data/sports-engine-replay.js",
    "src/data/sports-engine-texts.js", "src/ui/sports-replay.js",
    "src/ui/sports-replay-canvas.js", "tests/sports-engine.test.mjs",
]
BAD = re.compile(r"['\"](?:three|@supabase[^'\"]*|babylonjs)['\"]|from\s+['\"][^'\"]*(?:equipment|app|strings)\.js['\"]", re.I)
CLOCK = re.compile(r"Math\.random\s*\(|Date\.now\s*\(")
R=[]
def check(n, ok, d=""):
    R.append(bool(ok)); print(f"[{'PASS' if ok else 'FAIL'}] {n}" + (f" :: {d}" if d and not ok else ""))
missing = [f for f in REQUIRED if not (ROOT/f).is_file()]
check("arquivos do replay presentes", not missing, ", ".join(missing))
files = [ROOT/f for f in REQUIRED if f.endswith(".js")]
bad = [str(p.relative_to(ROOT)) for p in files if BAD.search(p.read_text(encoding="utf-8"))]
check("sem imports 3D/Supabase/modulos da main", not bad, ", ".join(bad))
core = sorted((ROOT/"src/data").glob("sports-engine-*.js"))
clock = [p.name for p in core if CLOCK.search(p.read_text(encoding="utf-8"))]
check("nucleo determinstico", not clock, ", ".join(clock))
try:
    run = subprocess.run(["node","--test","tests/sports-engine.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
    tail = "\n".join(run.stdout.strip().splitlines()[-8:])
    check("suite node:test", run.returncode == 0, tail or run.stderr[-500:])
except Exception as e:
    check("suite node:test", False, str(e))
print(f"\nQA replay: {sum(R)}/{len(R)} checks")
raise SystemExit(0 if all(R) else 1)
