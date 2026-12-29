"""Check the release files, then write the integrity manifest and the offline test fixture."""

import hashlib
import shutil
import zipfile
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
RELEASE = DIST / "release"


def check():
    app = ROOT / "android/out/StudyRoom-Android.apk"
    guide = RELEASE / "StudyRoom-Guide.pdf"
    pack = RELEASE / "StudyRoom-Print.zip"
    web = RELEASE / "StudyRoom-Web.html"
    data = web.read_bytes()
    assert data == (ROOT / "docs/index.html").read_bytes()
    with zipfile.ZipFile(app) as apk:
        assert apk.testzip() is None
        assert apk.read("assets/index.html") == data
        assert not any(
            n.endswith((".pass", ".p12", ".jks", ".key", ".pem", ".ppt", ".pptx"))
            for n in apk.namelist()
        )
    with fitz.open(guide) as doc:
        assert len(doc) == 92 and len(doc.get_toc()) == 100
        assert all(0 <= a.get("page", -1) < len(doc) for p in doc for a in p.get_links())
    with zipfile.ZipFile(pack) as z:
        assert z.testzip() is None
        assert len(z.namelist()) == 7
        for n in z.namelist():
            assert n.endswith(".pdf")
            with fitz.open(stream=z.read(n), filetype="pdf") as part:
                assert len(part) > 0
                assert all(0 <= a.get("page", -1) < len(part) for p in part for a in p.get_links())
                if n.startswith("05A"):
                    assert len(part) == 4 and not any(
                        "参考答案与评分" in p.get_text() for p in part
                    )
    (DIST / "proof").mkdir(exist_ok=True)
    (DIST / "proof/apk.html").write_bytes(data)
    shutil.copyfile(app, RELEASE / app.name)
    sums = [
        f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in (app, web, guide, pack)
    ]
    (RELEASE / "SHA256SUMS.txt").write_bytes("".join(sums).encode("ascii"))
    print("".join(sums), end="")


if __name__ == "__main__":
    check()
