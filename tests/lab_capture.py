"""Capture the lab's offline app at representative desktop/phone viewport sizes.

Run after tests/build.py. Requires Playwright with Chromium and Firefox.
This is visual evidence, not a usability or accessibility certification.
"""
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "dist" / "Deadlock_Companion.html"
OUT = ROOT / "test-artifacts" / "lab-preview"
ROUTES = [
    ("home", "home"),
    ("heroes", "heroes"),
    ("hero/wraith/overview", "profile"),
    ("hero/wraith/abilities", "profile"),
    ("hero/wraith/planner", "profile"),
    ("items", "items"),
    ("team", "team"),
    ("compare", "compare"),
    ("tracker", "tracker"),
    ("learn", "learn"),
]
VIEWPORTS = [(1440, 900), (390, 844)]


def main():
    if not HTML.is_file():
        raise SystemExit("Run python tests/build.py first.")
    OUT.mkdir(parents=True, exist_ok=True)
    sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    manifest = {
        "commit": sha,
        "captured_at": datetime.now(timezone.utc).isoformat(),
        "source": "built offline companion",
        "reduced_motion": True,
        "external_requests": "blocked",
        "captures": [],
    }
    failures = 0
    with sync_playwright() as p:
        for name in ("chromium", "firefox"):
            try:
                browser = getattr(p, name).launch(headless=True)
            except Exception as exc:
                manifest["captures"].append({"browser": name, "error": str(exc)})
                failures += 1
                continue
            try:
                for width, height in VIEWPORTS:
                    for route, expected in ROUTES:
                        filename = f"{name}-{width}x{height}-{route.replace('/', '-')}.png"
                        target = OUT / filename
                        target.unlink(missing_ok=True)
                        entry = {"browser": name, "browser_version": browser.version,
                                 "viewport": [width, height], "route": route}
                        ctx = browser.new_context(viewport={"width": width, "height": height},
                                                  reduced_motion="reduce")
                        errors = []
                        try:
                            ctx.route("http**://**/*", lambda request: request.abort())
                            ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
                            page = ctx.new_page()
                            page.on("pageerror", lambda exc: errors.append(str(exc)))
                            page.goto(HTML.as_uri() + "#" + route, wait_until="load")
                            page.wait_for_function("Boolean(window.CompanionUX)")
                            if route=="team":
                                page.evaluate("CompanionThreats.setTeam(['haze','warden','abrams']);CompanionTeamBuilder.render()")
                            elif route=="hero/wraith/planner":
                                page.evaluate("CompanionThreats.setTeam(['haze','warden','abrams']);companionMatchData.set({}, {})")
                            elif route=="items":
                                page.locator("#items .bs-filter >> nth=0").wait_for()
                            page.wait_for_function(
                                "id => document.querySelector('.page:not([hidden])')?.id === id",
                                arg=expected,
                            )
                            page.evaluate("""async () => {
                                if (document.fonts) await document.fonts.ready;
                                const images = [...document.images].filter(img => {
                                    const r = img.getBoundingClientRect();
                                    return r.width && r.height && r.top < innerHeight &&
                                           r.bottom > 0 && img.currentSrc;
                                });
                                await Promise.race([
                                    Promise.allSettled(images.map(img => img.decode())),
                                    new Promise(resolve => setTimeout(resolve, 3000))
                                ]);
                            }""")
                            page.screenshot(path=str(target), animations="disabled")
                            entry["file"] = filename
                            entry["page_errors"] = errors
                            if errors:
                                failures += 1
                        except Exception as exc:
                            entry["error"] = str(exc)
                            failures += 1
                        finally:
                            ctx.close()
                            manifest["captures"].append(entry)
                            print(entry)
            finally:
                browser.close()
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n",
                                       encoding="utf-8")
    if failures:
        raise SystemExit(f"{failures} capture(s) or browser launches failed; see manifest.")


if __name__ == "__main__":
    main()
