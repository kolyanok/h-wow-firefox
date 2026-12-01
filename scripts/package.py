#!/usr/bin/env python3
"""Build Firefox and Chrome archives using only the Python standard library."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DOCS = ("README.md", "README.txt", "CHANGELOG.md")
CHROME_EXTRAS = ("chrome-bootstrap.js", "chrome-storage.js")


def runtime_files() -> list[str]:
    source = (ROOT / "background.js").read_text(encoding="utf-8")
    match = re.search(r"const runtimeFiles\s*=\s*(\[[\s\S]*?\]);", source)
    if not match:
        raise ValueError("Cannot find the runtime injection list in background.js")
    files = json.loads(match.group(1))
    if not isinstance(files, list) or not all(isinstance(item, str) for item in files):
        raise ValueError("The runtime injection list must contain file names")
    return files


def icon_files(manifest: dict) -> set[str]:
    icons = set(manifest.get("icons", {}).values())
    action_icons = manifest.get("action", {}).get("default_icon", {})
    icons.update([action_icons] if isinstance(action_icons, str) else action_icons.values())
    return icons


def source_file(name: str) -> Path:
    path = ROOT / name
    if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(ROOT):
        raise ValueError(f"Missing or unsafe package file: {name}")
    return path


def build(browser: str, output: Path, shared_files: list[str]) -> tuple[Path, Path]:
    manifest_name = "manifest.chrome.json" if browser == "chrome" else "manifest.json"
    manifest = json.loads(source_file(manifest_name).read_text(encoding="utf-8"))
    label = "Chrome" if browser == "chrome" else "Firefox"
    stem = f"H-WoW-{label}-{manifest['version']}"
    files = set(shared_files) | set(DOCS) | {"background.js"} | icon_files(manifest)
    if browser == "chrome":
        files.update(CHROME_EXTRAS)
    files.update(manifest.get("background", {}).get("scripts", []))
    sources = {name: source_file(name) for name in files}
    destination = output / stem
    archive = output / f"{stem}.zip"
    with tempfile.TemporaryDirectory(prefix=f".{stem}-", dir=output) as temporary:
        staging = Path(temporary) / stem
        staging.mkdir()
        for name, path in sources.items():
            target = staging / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, target)
        shutil.copyfile(source_file(manifest_name), staging / "manifest.json")
        staged_zip = Path(temporary) / archive.name
        with zipfile.ZipFile(staged_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as package:
            for path in sorted(staging.rglob("*")):
                if path.is_file():
                    info = zipfile.ZipInfo(path.relative_to(staging).as_posix(), date_time=(1980, 1, 1, 0, 0, 0))
                    info.compress_type = zipfile.ZIP_DEFLATED
                    info.external_attr = 0o100644 << 16
                    package.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        if destination.exists():
            if destination.is_symlink() or not destination.is_dir():
                raise ValueError(f"Package output is not a regular directory: {destination}")
            shutil.rmtree(destination)
        shutil.move(str(staging), destination)
        staged_zip.replace(archive)
    return destination, archive


def main() -> None:
    firefox = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    chrome = json.loads((ROOT / "manifest.chrome.json").read_text(encoding="utf-8"))
    if firefox["version"] != chrome["version"]:
        raise ValueError("Firefox and Chrome versions must match")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT.parent / f"release-{firefox['version']}",
                        help="Output directory for ZIPs and unpacked extension folders")
    parser.add_argument("--browser", choices=("all", "firefox", "chrome"), default="all")
    args = parser.parse_args()
    output = args.output.expanduser().resolve()
    if output == ROOT or output.is_relative_to(ROOT):
        raise ValueError("Choose an output directory outside the source repository")
    output.mkdir(parents=True, exist_ok=True)
    shared = runtime_files()
    browsers = ("firefox", "chrome") if args.browser == "all" else (args.browser,)
    checksums = []
    for browser in browsers:
        folder, archive = build(browser, output, shared)
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        checksums.append(f"{digest}  {archive.name}\n")
        print(f"{archive}\n{folder}\nSHA256 {digest}")
    (output / "SHA256SUMS.txt").write_text("".join(checksums), encoding="utf-8")


if __name__ == "__main__":
    main()
