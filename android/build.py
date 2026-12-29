"""Build the offline reader on Windows x64. Default input is ../docs/index.html.
Run python android/build.py from the workspace. --test uses an isolated
placeholder build. The signing credential stays only in android/private.
"""

import argparse
import hashlib
import os
import secrets
import subprocess
import tempfile
import zipfile
from pathlib import Path

BASE = Path(__file__).resolve().parent
os.chdir(BASE)
OUT = Path("out")
HOME = Path(os.environ.get("STUDYROOM_ANDROID_HOME", str(BASE))).resolve()
KEYS = HOME / "private"
KS = KEYS / "study.p12"
SECRET = KEYS / "study.pass"
JAVA = HOME / "jdk/bin/java.exe"
SDK = HOME / "platform/android.jar"
# Prefer a relative SDK path when a Windows account name contains non-ASCII text.
if SDK.drive == BASE.drive:
    SDK = Path(os.path.relpath(SDK, BASE))
AAPT = HOME / "tools/aapt2.exe"
ALIGN = HOME / "tools/zipalign.exe"
SIGN = [JAVA, "-jar", HOME / "tools/lib/apksigner.jar"]
ENV = dict(os.environ)


def run(*args, private=False, capture=False):
    env = ENV.copy()
    if private:
        env["STUDYROOM_PASS"] = SECRET.read_text(encoding="ascii").strip()
    p = subprocess.run(
        [str(x) for x in args], check=True, env=env, stdout=subprocess.PIPE if capture else None
    )
    if capture:
        return p.stdout.decode("utf-8", "replace")


def prepare_key():
    KEYS.mkdir(exist_ok=True)
    if KS.exists() and not SECRET.exists():
        raise SystemExit("Signing credential is incomplete. Restore private/ before rebuilding.")
    if KS.exists():
        return
    if not SECRET.exists():
        with SECRET.open("x", encoding="ascii") as f:
            f.write(secrets.token_urlsafe(36))
    run(
        HOME / "jdk/bin/keytool.exe",
        "-genkeypair",
        "-storetype",
        "PKCS12",
        "-keystore",
        KS,
        "-storepass:env",
        "STUDYROOM_PASS",
        "-alias",
        "study",
        "-keyalg",
        "RSA",
        "-keysize",
        "3072",
        "-validity",
        "10000",
        "-dname",
        "CN=StudyRoom",
        "-noprompt",
        private=True,
    )


def verify(apk, html):
    run(ALIGN, "-c", "-p", "4", apk)
    sig = run(*SIGN, "verify", "--verbose", "--print-certs", apk, capture=True)
    if "Verified using v2 scheme (APK Signature Scheme v2): true" not in sig:
        raise SystemExit("Expected APK signature scheme v2.\n" + sig)
    desc = run(AAPT, "dump", "badging", apk, capture=True)
    permissions = run(AAPT, "dump", "permissions", apk, capture=True)
    expected = [
        "minSdkVersion:'24'",
        "targetSdkVersion:'35'",
        "application-label:'互换性研习室'",
        "launchable-activity: name='cn.studyroom.interchange.MainActivity'",
    ]
    if not all(s in desc for s in expected) or "uses-permission" in permissions:
        raise SystemExit("Unexpected APK manifest.\n" + desc + permissions)
    with zipfile.ZipFile(apk) as z:
        if z.testzip() is not None or z.read("assets/index.html") != html:
            raise SystemExit("APK asset integrity check failed")
        if [n for n in z.namelist() if n.startswith("assets/")] != ["assets/index.html"]:
            raise SystemExit("Unexpected APK asset")
        if not z.read("classes.dex").startswith(b"dex\n"):
            raise SystemExit("Missing Dalvik executable")
    print(
        "\n".join(
            line
            for line in sig.splitlines()
            if line.startswith(("Verified using v", "Signer #1 certificate SHA-256"))
        )
    )
    print(
        "\n".join(
            line
            for line in desc.splitlines()
            if line.startswith(
                ("package:", "minSdk", "targetSdk", "application-label:", "launchable-activity:")
            )
        )
    )
    print("Permissions: none. Alignment and exact HTML match: OK.")


def build(temp, test):
    for d in ["assets", "classes", "dex"]:
        (temp / d).mkdir()
    if test:
        html = b"<!DOCTYPE html><meta charset=utf-8><p>Local build test only.</p><script>window.appBack=function(){return false;}</script>"
        name = "app-test.apk"
    else:
        source = Path("../docs/index.html")
        html = source.read_bytes()
        if "互换性研习室" not in html.decode("utf-8-sig") or b"</html>" not in html.lower():
            raise SystemExit("Expected a complete UTF-8 docs/index.html")
        name = "StudyRoom-Android.apk"
    (temp / "assets/index.html").write_bytes(html)
    run(AAPT, "compile", "--dir", "res", "-o", temp / "res.zip")
    run(
        AAPT,
        "link",
        "-I",
        SDK,
        "--manifest",
        "AndroidManifest.xml",
        "-A",
        temp / "assets",
        "-o",
        temp / "app.apk",
        temp / "res.zip",
    )
    run(
        HOME / "jdk/bin/javac.exe",
        "--release",
        "8",
        "-encoding",
        "UTF-8",
        "-classpath",
        SDK,
        "-d",
        temp / "classes",
        "src/MainActivity.java",
    )
    run(
        JAVA,
        "-cp",
        HOME / "tools/lib/d8.jar",
        "com.android.tools.r8.D8",
        "--release",
        "--lib",
        SDK,
        "--min-api",
        "24",
        "--output",
        temp / "dex",
        *sorted((temp / "classes").rglob("*.class")),
    )
    with zipfile.ZipFile(temp / "app.apk", "a") as z:
        z.write(temp / "dex/classes.dex", "classes.dex")
    run(ALIGN, "-f", "-p", "4", temp / "app.apk", temp / "aligned.apk")
    prepare_key()
    run(
        *SIGN,
        "sign",
        "--ks",
        KS,
        "--ks-key-alias",
        "study",
        "--ks-pass",
        "env:STUDYROOM_PASS",
        "--v1-signing-enabled",
        "true",
        "--v2-signing-enabled",
        "true",
        "--v3-signing-enabled",
        "true",
        "--v4-signing-enabled",
        "false",
        "--out",
        temp / name,
        temp / "aligned.apk",
        private=True,
    )
    verify(temp / name, html)
    result = OUT / name
    (temp / name).replace(result)
    print("APK SHA-256", hashlib.sha256(result.read_bytes()).hexdigest())
    print(result.resolve(), result.stat().st_size, "bytes")


def main():
    parser = argparse.ArgumentParser(description="Build and verify the offline Android APK.")
    parser.add_argument(
        "--test", action="store_true", help="Use a placeholder in app-test.apk only"
    )
    args = parser.parse_args()
    for dependency in [
        JAVA,
        SDK,
        AAPT,
        ALIGN,
        HOME / "tools/lib/d8.jar",
        HOME / "tools/lib/apksigner.jar",
    ]:
        if not Path(dependency).is_file():
            raise SystemExit("Missing " + dependency + ". Run python android/prepare.py first.")
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="build_", dir=OUT) as tmp:
        temp = Path(tmp).resolve().relative_to(BASE)
        ENV.update(
            TMP=str(temp.resolve()),
            TEMP=str(temp.resolve()),
            USERPROFILE=str(temp.resolve()),
            ANDROID_USER_HOME=str(temp.resolve()),
        )
        build(temp, args.test)


if __name__ == "__main__":
    main()
