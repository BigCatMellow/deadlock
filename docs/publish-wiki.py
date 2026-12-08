#!/usr/bin/env python3
"""Preview or publish the staged gameplay pages to the existing GitHub Wiki."""
import argparse
import re
import subprocess
import tempfile
from pathlib import Path

REMOTE = "https://github.com/BigCatMellow/deadlock.wiki.git"
MARKER = "<!-- deadlock-companion: managed gameplay wiki page -->"
ROOT = Path(__file__).resolve().parent
PAGE_DIR = ROOT / "wiki"
INDEX = "Gameplay-Guide"
HOME_LINK = "[Gameplay guide](Gameplay-Guide)"


def git(*args, cwd):
    return subprocess.check_output(["git", *args], cwd=cwd, text=True).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--push", action="store_true", help="Commit and push after validation. Without this flag, preview only.")
    args = parser.parse_args()
    pages = {p.name: p.read_text(encoding="utf-8") for p in PAGE_DIR.glob("Gameplay-*.md")}
    if not pages or INDEX + ".md" not in pages:
        raise SystemExit("Missing staged wiki pages.")
    source = ROOT / "Deadlock_STE_Guide.md"
    source_blob = git("hash-object", str(source), cwd=ROOT)
    if f"Source blob: `{source_blob}`." not in pages[INDEX + ".md"]:
        raise SystemExit("The source guide changed. Regenerate the staged pages before publishing.")
    for name, content in pages.items():
        if not content.startswith(MARKER):
            raise SystemExit(f"Missing ownership marker: {name}")
        for target in re.findall(r"\]\((Gameplay-[A-Za-z0-9-]+\.md)\)", content):
            if target not in pages:
                raise SystemExit(f"Broken link: {name} -> {target}")

    with tempfile.TemporaryDirectory(prefix="deadlock-wiki-") as tmp:
        repo = Path(tmp) / "wiki"
        subprocess.run(["git", "clone", REMOTE, str(repo)], check=True)
        # Do not overwrite an existing page that was not created by this publisher.
        for name in pages:
            target = repo / name
            if target.is_symlink() or (target.exists() and not target.read_text(encoding="utf-8").startswith(MARKER)):
                raise SystemExit(f"Existing unmanaged page: {name}. Resolve manually before publishing.")
        home = repo / "Home.md"
        if home.is_symlink() or not home.is_file():
            raise SystemExit("The Wiki must have an existing Home.md page.")
        old_home = home.read_bytes()
        old_text = old_home.decode("utf-8")
        for name, content in pages.items():
            # GitHub Wiki page links omit the .md suffix. Repo copies retain it.
            converted = re.sub(r"\]\((Gameplay-[A-Za-z0-9-]+)\.md\)", r"](\1)", content)
            (repo / name).write_text(converted, encoding="utf-8")
        if not re.search(r"\]\((?:\./)?Gameplay-Guide(?:\.md)?\)|\[\[Gameplay-Guide(?:\|[^\]]+)?\]\]", old_text):
            home.write_bytes(old_home + b"\n\n## Gameplay reference\n\n" + HOME_LINK.encode("utf-8") + b"\n")
        git("add", "--", *sorted(pages), "Home.md", cwd=repo)
        changed = git("diff", "--cached", "--name-only", cwd=repo).splitlines()
        if not set(changed) <= (set(pages) | {"Home.md"}):
            raise SystemExit("Unexpected staged changes.")
        print(git("diff", "--cached", "--stat", cwd=repo) or "No changes.")
        if not changed or not args.push:
            if not args.push:
                print("Preview only. Run again with --push to publish.")
            return
        git("commit", "-m", "Publish STE gameplay and hero reference", cwd=repo)
        branch = git("branch", "--show-current", cwd=repo)
        if not branch:
            raise SystemExit("Wiki checkout has no branch.")
        git("push", "origin", "HEAD", cwd=repo)
        local = git("rev-parse", "HEAD", cwd=repo)
        remote = git("ls-remote", "origin", "refs/heads/" + branch, cwd=repo).split()
        if not remote or remote[0] != local:
            raise SystemExit("Could not verify the remote Wiki revision.")
        print(f"Published Wiki commit: {local}")


if __name__ == "__main__":
    main()
