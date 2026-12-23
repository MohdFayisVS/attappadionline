#!/usr/bin/env python3
"""Extract only ordinary files/directories from a bounded release archive."""
import pathlib, shutil, sys, tarfile, re
source, target = sys.argv[1:]
root = pathlib.Path(target)
allowed = {"dist", "server-dist", "package.json", "package-lock.json", "RELEASE_SHA"}
required = {"dist/index.html", "server-dist/server.js", "package.json", "package-lock.json", "RELEASE_SHA"}
seen = set()
total = 0
with tarfile.open(source, "r:gz") as archive:
    for member in archive:
        raw = member.name.removeprefix("./")
        path = pathlib.PurePosixPath(raw)
        if not path.parts or path.is_absolute() or ".." in path.parts or path.parts[0] not in allowed:
            raise ValueError(f"Unexpected archive path: {raw!r}")
        if path.parts[0] in {"package.json", "package-lock.json", "RELEASE_SHA"} and len(path.parts) != 1:
            raise ValueError("Unexpected file path")
        if str(path) in seen or len(seen) >= 10_000:
            raise ValueError("Duplicate path or too many entries")
        seen.add(str(path))
        out = root.joinpath(*path.parts)
        if member.isdir():
            out.mkdir(parents=True, exist_ok=True)
        elif member.isreg() and not member.issparse():
            total += member.size
            if total > 200 * 1024 * 1024:
                raise ValueError("Release exceeds uncompressed size limit")
            out.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(member) as src, out.open("xb") as dst:
                shutil.copyfileobj(src, dst)
        else:
            raise ValueError("Archive contains non-regular entry")
for name in required:
    if not (root/name).is_file():
        raise ValueError(f"Missing required file: {name}")
sha = (root/"RELEASE_SHA").read_text().strip()
if not re.fullmatch(r"[0-9a-f]{40}", sha):
    raise ValueError("Invalid release identifier")
print(sha)
