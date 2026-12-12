"""Rebuild the Companion art and audio workspace from a local Steam installation."""
from pathlib import Path
import argparse, csv, hashlib, struct, zlib

HERE = Path(__file__).resolve().parent
DEFAULT = Path("C:/Program Files (x86)/Steam/steamapps/common/Deadlock")


def entries(archive):
    with archive.open("rb") as f:
        magic, version, size = struct.unpack("<III", f.read(12))
        if magic != 0x55AA1234 or version != 2:
            raise ValueError("Expected Valve VPK version 2")
        f.seek(28)
        tree = f.read(size)
    pos = 0

    def string():
        nonlocal pos
        end = tree.index(0, pos)
        result = tree[pos:end].decode()
        pos = end + 1
        return result

    while ext := string():
        while folder := string():
            while name := string():
                crc, pre, part, offset, length, marker = struct.unpack_from("<IHHIIH", tree, pos)
                if marker != 65535:
                    raise ValueError("Invalid VPK entry")
                pos += 18
                prefix = tree[pos:pos + pre]
                pos += pre
                if part == 32767:
                    source = archive
                    offset += 28 + size
                else:
                    source = archive.with_name(f"pak01_{part:03}.vpk")
                yield f"{folder}/{name}.{ext}", (source, offset, length, prefix, crc)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", type=Path, nargs="?", default=DEFAULT)
    args = parser.parse_args()
    index = dict(entries(args.game / "game/citadel/pak01_dir.vpk"))
    root = HERE / "local"
    if root.resolve().parent != HERE:
        raise ValueError("Invalid local output directory")
    with (HERE / "manifest.csv").open(encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    if len({r["Path"] for r in rows}) != len(rows):
        raise ValueError("Duplicate paths")
    for row in rows:
        path = row["Path"]
        source, offset, length, prefix, crc = index[path]
        with source.open("rb") as f:
            f.seek(offset)
            data = prefix + f.read(length)
        if len(data) != int(row["Bytes"]) or zlib.crc32(data) != crc:
            raise ValueError(f"Changed or incomplete asset: {path}")
        digest = hashlib.sha256(data).hexdigest()
        if row.get("SHA256", digest) != digest:
            raise ValueError(f"Different Steam build: {path}")
        row["SHA256"] = digest
        dest = (root / row["Group"] / path).resolve()
        if not dest.is_relative_to(root.resolve()):
            raise ValueError(path)
        dest.parent.mkdir(parents=True, exist_ok=True)
        if not dest.exists():
            with dest.open("xb") as f:
                f.write(data)
        if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Existing local file differs: {dest}")
    print(f"Verified {len(rows)} assets in {root}")
    return rows


if __name__ == "__main__":
    main()
