"""Make the same tests runnable from the catalog root and the model package."""
import subprocess
import sys
from pathlib import Path

import pytest


PACKAGE = Path(__file__).resolve().parents[1]
SEARCH = str(PACKAGE / "search")
if SEARCH not in sys.path:
    sys.path.insert(0, SEARCH)


@pytest.fixture(scope="session", autouse=True)
def compiled_package():
    # The replay and dependency checks import LVE, also on a fresh checkout.
    subprocess.run(["lake", "build"], cwd=PACKAGE, check=True)
