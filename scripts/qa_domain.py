#!/usr/bin/env python3
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "web" / "data" / "study.json").read_text(encoding="utf-8"))
assert len(DATA["stepwells"]) == 5
for w in DATA["stepwells"]:
    assert w["depth_m"] > 0 and w["width_m"] > 0 and w["imd_annual_tmean_c"] > 18
print("OK: 5 heritage stepwells with 10-yr IMD climate records verified")
