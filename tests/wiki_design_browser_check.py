"""Render Wiki projections in light/dark themes at desktop/phone widths.

This approximates GitHub Markdown layout. Live GitHub remains the final renderer.
"""
import html
import re
from pathlib import Path
from markdown_it import MarkdownIt
from playwright.sync_api import sync_playwright
from wiki_design_check import ROOT, projection

OUT = ROOT / 'tests/output/wiki-design'
CSS = '''
*{box-sizing:border-box}body{margin:0;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:var(--fg);background:var(--bg)}
body.light{--fg:#1f2328;--bg:#fff;--muted:#f6f8fa;--border:#d1d9e0;--link:#0969da}
body.dark{--fg:#e6edf3;--bg:#0d1117;--muted:#161b22;--border:#30363d;--link:#58a6ff}
main{max-width:980px;margin:auto;padding:24px 32px}img{max-width:100%;height:auto;vertical-align:middle}
a{color:var(--link);text-decoration:none}h1,h2{line-height:1.25;border-bottom:1px solid var(--border);padding-bottom:.3em;margin:24px 0 16px}
h1{font-size:2em}h2{font-size:1.5em}h3{font-size:1.25em;margin:24px 0 16px}
p,table,ul,ol,blockquote,details{margin:0 0 16px}table{border-spacing:0;border-collapse:collapse;display:block;width:max-content;max-width:100%;overflow:auto}
td,th{padding:6px 13px;border:1px solid var(--border);vertical-align:middle}tr:nth-child(2n){background:var(--muted)}th{font-weight:600}
blockquote{border-left:4px solid var(--border);padding:0 16px}summary{cursor:pointer;font-weight:600}details[open]>summary{margin-bottom:16px}
pre{background:var(--muted);padding:16px;overflow:auto}code{font-size:85%}hr{border:0;border-top:1px solid var(--border);margin:24px 0}
@media(max-width:500px){main{padding:16px}}
'''


def preview(name, text, theme):
    text = re.sub(r'https://raw.githubusercontent.com/BigCatMellow/deadlock/[^/]+/(docs/[^" )]+)', lambda m: (ROOT / m[1]).as_uri(), text)
    rendered = MarkdownIt('commonmark', {'html': True}).enable('table').render(text)
    def heading(m):
        anchor = re.sub(r'[^\w\- ]', '', html.unescape(m[2]).lower()).replace(' ', '-')
        return f'<h{m[1]} id="{anchor}">{m[2]}</h{m[1]}>'
    rendered = re.sub(r'<h([1-6])>([^<]+)</h\1>', heading, rendered)
    path = OUT / (name + '-' + theme + '.html')
    path.write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + CSS + '</style></head><body class="' + theme + '"><main>' + rendered + '</main></body></html>')
    return path


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    _, pages = projection()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name in ['Home', 'Wraith', 'Paradox', 'Practice-and-evaluation', 'Item-reference', 'Rotation-practice']:
            for theme in ['light', 'dark']:
                for width in [1200, 390]:
                    page = browser.new_page(viewport={'width': width, 'height': 1000})
                    path = preview(name, pages[name], theme)
                    page.goto(path.as_uri())
                    page.wait_for_function('Array.from(document.images).every(i=>i.complete)')
                    assert not page.evaluate('Array.from(document.images).filter(i=>!i.naturalWidth).map(i=>i.src)'), (name, theme, width)
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (name, theme, width)
                    page.screenshot(path=str(OUT / f'{name}-{theme}-{width}.png'), full_page=name != 'Item-reference')
                    page.close()
        page = browser.new_page()
        page.goto(preview('MOBA-Fundamentals', pages['MOBA-Fundamentals'], 'light').as_uri())
        page.locator('a[href="#part-11--team-fights"]').click()
        page.locator('#part-11--team-fights + details > summary').click()
        assert page.locator('#part-11--team-fights + details').get_attribute('open') is not None
        page.goto(preview('Rotation-practice', pages['Rotation-practice'], 'light').as_uri())
        assert page.locator('details[open]').count() == 0
        explanation = page.get_by_text('With these facts, stay for the immediate wave and help protect the right lane.', exact=True)
        assert not explanation.is_visible()
        page.get_by_text('Hint 1 — One diagnostic question', exact=True).click()
        assert page.get_by_text('What happens in the right lane immediately after you leave?', exact=True).is_visible()
        assert not explanation.is_visible()
        page.get_by_text('Worked explanation — Open after your attempt', exact=True).click()
        assert explanation.is_visible()
        browser.close()
    print('PASS: 24 rendered layouts; images load, pages fit both widths, and section disclosures work.')


if __name__ == '__main__':
    main()
