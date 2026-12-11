#!/usr/bin/env python3
"""Publish staged reference pages with concise public Wiki names."""
import argparse
import re
import subprocess
import tempfile
from pathlib import Path
from wiki_art import Artwork

REMOTE = "https://github.com/BigCatMellow/deadlock.wiki.git"
MARKER = "<!-- deadlock-companion: managed gameplay wiki page -->"
ROOT = Path(__file__).resolve().parent
PAGE_DIR = ROOT / "wiki"
LINK = re.compile(r"\]\((Gameplay-[A-Za-z0-9-]+)(?:\.md)?(#[^)]*)?\)")
START = "<!-- deadlock-companion: homepage start -->"
END = "<!-- deadlock-companion: homepage end -->"
SUPPLEMENTAL = ("MOBA-Fundamentals", "Rotation-practice")


def git(*args, cwd):
    return subprocess.check_output(["git", *args], cwd=cwd, text=True).strip()


def name_for(stem):
    if stem == "Gameplay-Guide":
        return "Guide"
    return re.sub(r"^Gameplay-(?:\d{2}-|Hero-)", "", stem)


def rewrite(text, names):
    def replace(m):
        assert m[1] in names, f"Unknown old link: {m[1]}"
        return "](" + names[m[1]] + (m[2] or "") + ")"
    text = LINK.sub(replace, text)
    text = re.sub(r"(?m)^# \d+\. ", "# ", text)
    text = re.sub(r"(?m)^- \[\d+\. ", "- [", text)
    return text


def publish_sidebar(repo, names):
    path = repo / "_Sidebar.md"
    marker = "<!-- deadlock-companion: managed navigation -->"
    source = (PAGE_DIR / "_Sidebar.md").read_text(encoding="utf-8")
    assert source.startswith(marker)
    content = rewrite(source, names).replace("](Home.md)", "](Home)")
    if path.exists():
        assert not path.is_symlink() and path.read_text(encoding="utf-8").startswith(marker), "Unmanaged sidebar: review before replacing"
    existing = {p.stem for p in repo.glob("*.md")}
    targets = set(re.findall(r"\]\(([A-Za-z0-9-]+)\)", content))
    assert targets <= existing, f"Broken sidebar links: {targets - existing}"
    hero_names = {name for old, name in names.items() if old.startswith("Gameplay-Hero-")}
    assert len(hero_names) == 44 and hero_names <= targets
    assert content.count("<details>") == content.count("</details>") == 7
    assert not LINK.search(content)
    path.write_text(content, encoding="utf-8")
    print(f"Validated 44 hero links in four closed groups and {len(targets)} total destinations.")


def push_changes(repo, message):
    git("commit", "-m", message, cwd=repo)
    branch = git("branch", "--show-current", cwd=repo)
    assert branch
    git("push", "origin", "HEAD", cwd=repo)
    local = git("rev-parse", "HEAD", cwd=repo)
    remote = git("ls-remote", "origin", "refs/heads/" + branch, cwd=repo).split()
    assert remote and remote[0] == local
    print(f"Verified remote Wiki revision: {local}")


def publish_footer(repo, names):
    marker = "<!-- deadlock-companion: managed footer -->"
    path = repo / "_Footer.md"
    source = (PAGE_DIR / "_Footer.md").read_text(encoding="utf-8")
    assert source.startswith(marker)
    assert not path.is_symlink(), "Symlink footer: reconcile before replacing"
    if path.exists():
        assert not path.is_symlink() and path.read_text(encoding="utf-8").startswith(marker), "Unmanaged footer: reconcile before replacing"
    content = rewrite(source, names)
    existing = {p.stem for p in repo.glob("*.md")}
    targets = set(re.findall(r"\]\(([A-Za-z0-9-]+)\)", content))
    assert targets <= existing, f"Broken footer links: {targets - existing}"
    path.write_text(content, encoding="utf-8")


def publish_fundamentals(name, content, push):
    """Add one beginner guide and two links without replacing existing live pages."""
    with tempfile.TemporaryDirectory(prefix="deadlock-fundamentals-") as tmp:
        repo = Path(tmp) / "wiki"
        subprocess.run(["git", "clone", REMOTE, str(repo)], check=True)
        existing = {p.stem for p in repo.glob("*.md")}
        assert {"Home", "_Sidebar", "Guide"} <= existing
        targets = set(re.findall(r"\]\(([A-Za-z0-9-]+)(?:#[^)]*)?\)", content))
        assert targets <= existing | {name}, f"Broken guide links: {targets - existing}"
        page = repo / (name + ".md")
        assert not any(n.casefold() == name.casefold() and n != name for n in existing)
        if page.exists():
            assert not page.is_symlink() and page.read_text(encoding="utf-8") == content, "Existing guide differs; reconcile live edits"
        home = repo / "Home.md"
        sidebar = repo / "_Sidebar.md"
        assert not home.is_symlink() and not sidebar.is_symlink()
        h = home.read_text(encoding="utf-8")
        s = sidebar.read_text(encoding="utf-8")
        assert h.count(START) == h.count(END) == 1
        assert s.startswith("<!-- deadlock-companion: managed navigation -->")
        old_home = "New to MOBAs? Read these pages in order."
        new_home = "New to MOBAs? Begin with [MOBA Fundamentals](MOBA-Fundamentals). Then read these pages in order."
        old_side = "- [Complete guide](Guide)"
        new_side = "- [MOBA Fundamentals](MOBA-Fundamentals)\n" + old_side
        for text, old, new in [(h, old_home, new_home), (s, old_side, new_side)]:
            assert text.count(new) == 1 or (text.count(old) == 1 and "(MOBA-Fundamentals)" not in text), "Live navigation needs reconciliation"
        page.write_text(content, encoding="utf-8")
        if new_home not in h:
            home.write_text(h.replace(old_home, new_home, 1), encoding="utf-8")
        if new_side not in s:
            sidebar.write_text(s.replace(old_side, new_side, 1), encoding="utf-8")
        paths = {name + ".md", "Home.md", "_Sidebar.md"}
        git("add", "--", *sorted(paths), cwd=repo)
        changed = set(git("diff", "--cached", "--name-only", cwd=repo).splitlines())
        assert changed <= paths
        print(git("diff", "--cached", "--stat", cwd=repo) or "No changes.")
        if push and changed:
            push_changes(repo, "Publish MOBA fundamentals and navigation")
        elif push:
            print("Wiki already contains the exact guide and navigation.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--push", action="store_true")
    parser.add_argument("--sidebar-only", action="store_true")
    parser.add_argument("--art-only", action="store_true")
    parser.add_argument("--fundamentals-only", action="store_true")
    args = parser.parse_args()
    pages = {p.stem: p.read_text(encoding="utf-8") for p in PAGE_DIR.glob("Gameplay-*.md")}
    assert len(pages) == 67 and "Gameplay-Guide" in pages
    assert sum(n.startswith("Gameplay-Hero-") for n in pages) == 44
    source_blob = git("hash-object", str(ROOT / "Deadlock_STE_Guide.md"), cwd=ROOT)
    assert f"Source blob: `{source_blob}`." in pages["Gameplay-Guide"]
    names = {n: name_for(n) for n in pages}
    assert len({n.casefold() for n in names.values()}) == len(pages)
    assert all(p.startswith(MARKER) for p in pages.values())
    projected = {names[n]: rewrite(p, names) for n, p in pages.items()}
    source_home = rewrite((PAGE_DIR / "Home.md").read_text(encoding="utf-8"), names)

    supplemental = "MOBA-Fundamentals"
    for name in SUPPLEMENTAL:
        supplement_text = rewrite((PAGE_DIR / (name + ".md")).read_text(encoding="utf-8"), names)
        assert supplement_text.startswith(MARKER)
        projected[name] = supplement_text
    if args.fundamentals_only:
        assert not args.sidebar_only and not args.art_only
        publish_fundamentals(supplemental, projected[supplemental], args.push)
        return

    baseline = dict(projected)
    baseline_home = source_home
    if not args.sidebar_only:
        projected, source_home = Artwork().project(projected, source_home)

    with tempfile.TemporaryDirectory(prefix="deadlock-wiki-") as tmp:
        repo = Path(tmp) / "wiki"
        subprocess.run(["git", "clone", REMOTE, str(repo)], check=True)
        before = {p.stem: p for p in repo.glob("*.md")}
        assert "Home" in before
        if args.sidebar_only:
            publish_sidebar(repo, names)
            git("add", "--", "_Sidebar.md", cwd=repo)
            changed = git("diff", "--cached", "--name-only", cwd=repo)
            assert changed in ("", "_Sidebar.md")
            print(git("diff", "--cached", "--stat", cwd=repo) or "No changes.")
            if args.push and changed:
                push_changes(repo, "Add compact grouped Wiki navigation")
            return
        if args.art_only:
            assert set(projected) <= set(before)
            for n, text in projected.items():
                path = before[n]
                assert not path.is_symlink()
                old_text = path.read_text(encoding="utf-8")
                assert old_text in (baseline[n], text), f"Live edits require reconciliation: {n}"
            home = before["Home"]
            assert not home.is_symlink()
            current = home.read_text(encoding="utf-8")
            assert current.count(START) == current.count(END) == 1
            prefix, rest = current.split(START, 1)
            prior, suffix = rest.split(END, 1)
            previous_block = START + prior + END
            assert previous_block in (baseline_home.rstrip(), source_home.rstrip()), "Live Home edits require reconciliation"
            for n, text in projected.items():
                before[n].write_text(text, encoding="utf-8")
            home.write_text(prefix + source_home.rstrip() + suffix, encoding="utf-8")
            allowed = {n+".md" for n in projected} | {"Home.md"}
            git("add", "--", *sorted(allowed), cwd=repo)
            changed = set(git("diff", "--cached", "--name-only", cwd=repo).splitlines())
            assert changed <= allowed
            print("Artwork-only publication: verified existing page contents, preserved sidebar and unrelated pages.")
            print(git("diff", "--cached", "--stat", cwd=repo) or "No changes.")
            if args.push and changed:
                push_changes(repo, "Illustrate gameplay Wiki with repository-local game images")
            return
        # Refuse collisions, mixed migration state, or unowned pages.
        old = set(pages) & set(before)
        new = set(projected) & set(before)
        assert not old or old == set(pages), "Partial legacy Wiki"
        assert not new or set(names.values()) <= new <= set(projected), "Partial concise Wiki or name collision"
        assert not (old and new), "Both naming schemes exist"
        targets = set(projected)
        for n, p in before.items():
            if n.casefold() in {x.casefold() for x in targets}:
                assert n in targets and not p.is_symlink()
                assert p.read_text(encoding="utf-8").startswith(MARKER), f"Unmanaged collision: {n}"
        # A rename must not discard live edits. Compare all legacy pages to
        # their staged source after the previous publisher's link conversion.
        for n in old:
            p = before[n]
            assert not p.is_symlink()
            expected = re.sub(r"\]\((Gameplay-[A-Za-z0-9-]+)\.md\)", r"](\1)", pages[n])
            assert p.read_text(encoding="utf-8") == expected, f"Live edits require reconciliation: {n}"
        home = before["Home"]
        assert not home.is_symlink()
        current_home = home.read_text(encoding="utf-8")
        if old:
            next_home = Artwork().home(rewrite(current_home, names))
        elif START in current_home and END in current_home:
            assert current_home.count(START) == current_home.count(END) == 1
            prefix, rest = current_home.split(START, 1)
            _, suffix = rest.split(END, 1)
            next_home = prefix + source_home.rstrip() + suffix
        else:
            next_home = rewrite(current_home, names)
            if "](Guide)" not in next_home:
                next_home += "\n\n[Gameplay guide](Guide)\n"
        # Existing unrelated pages may not reference a removed name.
        for n, p in before.items():
            if n not in old and n not in new and n != "Home":
                txt = p.read_text(encoding="utf-8")
                assert not LINK.search(txt) and not any("[[" + key in txt for key in old), f"External Wiki reference needs review: {n}"
        for n in old:
            before[n].unlink()
        for n, content in projected.items():
            (repo / (n + ".md")).write_text(content, encoding="utf-8")
        home.write_text(next_home, encoding="utf-8")
        # Validate every managed local link against the actual Wiki checkout.
        existing = {p.stem for p in repo.glob("*.md")}
        for n in targets | {"Home"}:
            content = (repo / (n + ".md")).read_text(encoding="utf-8")
            assert not LINK.search(content), f"Old link remains: {n}"
            for target in re.findall(r"\]\(([A-Za-z0-9-]+)(?:#[^)]*)?\)", content):
                assert target in existing, f"Broken link: {n} -> {target}"
        assert not set(pages) & existing
        assert len(targets & existing) == len(projected)
        publish_sidebar(repo, names)
        publish_footer(repo, names)
        paths = {n + ".md" for n in old | targets | {"Home", "_Sidebar", "_Footer"}}
        git("add", "-A", "--", *sorted(paths), cwd=repo)
        changed = set(git("diff", "--cached", "--no-renames", "--name-only", cwd=repo).splitlines())
        assert changed <= paths
        print(f"Verified {len(projected)} concise pages, 44 hero pages, all managed navigation links; migrated {len(old)} legacy pages.")
        print(git("diff", "--cached", "--stat", cwd=repo) or "No changes.")
        if not args.push or not changed:
            return
        git("commit", "-m", "Publish concise gameplay Wiki page names", cwd=repo)
        branch = git("branch", "--show-current", cwd=repo)
        assert branch
        git("push", "origin", "HEAD", cwd=repo)
        local = git("rev-parse", "HEAD", cwd=repo)
        remote = git("ls-remote", "origin", "refs/heads/" + branch, cwd=repo).split()
        assert remote and remote[0] == local
        print(f"Verified remote Wiki revision: {local}")


if __name__ == "__main__":
    main()
