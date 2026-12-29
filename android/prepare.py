"""Prepare the private Windows x64 JDK and SDK. Nothing is installed system-wide."""

import os
import shutil
import time
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

import requests

# The JDK uses the SHA-256 provided by Corretto. The SDK ZIPs were first
# verified against Google repository2-3.xml, then pinned by SHA-256 here.
PACKAGES = [
    (
        "jdk",
        "https://corretto.aws/downloads/resources/17.0.21.1.2/amazon-corretto-17.0.21.1.2-windows-x64-jdk.zip",
        "2c8f079d861a42574718085186dccd0a15376dd6922f6abd395b4be436d780c2",
    ),
    (
        "platform",
        "https://dl.google.com/android/repository/platform-35_r02.zip",
        "0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0",
    ),
    (
        "tools",
        "https://dl.google.com/android/repository/build-tools_r35_windows.zip",
        "5753c679a1b90bcf6fbc9945a2ce39dfb9e74f1df0831a1e1866ae5b594326f0",
    ),
]
INCLUDE = {
    "platform": {"android.jar", "source.properties", "package.xml", "NOTICE.txt"},
    "tools": {
        "aapt2.exe",
        "aapt.exe",
        "zipalign.exe",
        "lib/d8.jar",
        "lib/apksigner.jar",
        "source.properties",
        "NOTICE.txt",
        "libwinpthread-1.dll",
        "lib64/libwinpthread-1.dll",
    },
}


def digest(file):
    checksum = sha256()
    with file.open("rb") as f:
        for data in iter(lambda: f.read(262144), b""):
            checksum.update(data)
    return checksum.hexdigest()


def fetch(args):
    name, url, expected = args
    archive = Path(name + ".zip")
    for retry in range(3):
        if archive.is_file() and digest(archive) == expected:
            break
        try:
            print("Downloading", name, flush=True)
            with requests.get(url, stream=True, timeout=90) as response:
                response.raise_for_status()
                with archive.open("wb") as f:
                    for chunk in response.iter_content(262144):
                        f.write(chunk)
        except requests.RequestException:
            if retry == 2:
                raise
            time.sleep(3)
    if not archive.is_file() or digest(archive) != expected:
        raise ValueError("Unexpected package checksum for " + name)
    with ZipFile(archive) as z:
        for entry in z.infolist():
            if entry.is_dir() or "/" not in entry.filename:
                continue
            rel = entry.filename.split("/", 1)[1]
            if name in INCLUDE and rel not in INCLUDE[name]:
                continue
            dest = Path(name, rel)
            if not dest.resolve().is_relative_to(Path(name).resolve()):
                raise ValueError("Bad archive path")
            dest.parent.mkdir(exist_ok=True, parents=True)
            with z.open(entry) as src, dest.open("wb") as out:
                shutil.copyfileobj(src, out)
    print("Verified and extracted", name, flush=True)


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(fetch, PACKAGES))
