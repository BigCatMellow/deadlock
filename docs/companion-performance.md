# Companion performance and reliability

Use this page to choose a change, reproduce the baseline and check the result.
The [MAPSL task](../.maps/tasks/companion-performance.md) defines scope.
The [project roadmap](../.maps/roadmap.md) tracks review. This page records
evidence and candidates. It adds no new project rules.

## What to work on

| Priority | Area | Evidence and disposition | How to tell it worked |
| --- | --- | --- | --- |
| 1 | Protect saved builds | Done in #200: the app no longer says "Saved" when the browser refused. | `tests/save_message_check.py` |
| 2 | Shop search | This change observes the first card on Build's All page. It removes a layout read from each redraw and skips suggestion sizing on Items. | Compare the result sequence, search latency and suggestion widths below. |
| 3 | Hidden content | The closed shop's cards come after the Build tab since #202. Learn still has 4,321 of 9,077 elements. | Measure Learn before changing it. Preserve glossary search, reading progress, backup and direct links. |
| 4 | Assets and startup | The portable file pays for all art and audio up front. Shop prefetch landed in d51e4cf. | Compare first paint, first useful action and bytes requested on a slow connection. Keep offline use working. |
| 5 | Code structure | Four parses of the same catalog were observed on e70235a. Each took about 1 ms. | The [catalog change](../.maps/tasks/companion-catalog.md) shares the parse and indexes. Check the count with --stress. |

## Reproduce the measurements

From the repository root, with Python, Node, Playwright and Chromium installed,
run the commands below. Set CHROME_PATH to an existing Chromium executable
if needed. The runner serves only dist/web on loopback, uses disposable browser
contexts and blocks outside traffic. It never opens a real user profile.

```powershell
python tests/build.py
node tests/companion-performance.cjs
node tests/companion-performance.cjs --stress
node --test tests/build-shop.test.js tests/build-planner.test.js
python tests/check.py
```

The [runner](../tests/companion-performance.cjs) opens Vindicta's Build tab
at 1440 by 900, with the startup splash disabled and reduced motion enabled.
It alternates three fresh contexts per package. Browser and OS caches can be
warm. It counts elements, records first contentful paint, DOMContentLoaded
and the longest observed task, and checks for script errors.

The web runs open the shop, warm up once and replay 24 measured inputs per
session, typing and erasing parts of Spirit and Ar. Compare the printed
sequence hash between revisions. The test also checks repeated results and
all 156 items after clearing search. It exercises zero matches followed by
restored results and verifies that suggestion and grid widths agree within
three pixels at 390 and 1440 pixels.

### Catalog and artwork follow-up, January 1, 2027

[T5](../.maps/tasks/companion-catalog.md) builds on f4cabc6. The page parses
the catalog once. The planner reads published builds and insights from that
object. Scene decoration uses the same hero and item indexes. Treat these
shared records as read-only. The script in index.html must run first.

The image loader now recognizes the same 176 bundled SVG ability icons as
the renderer. On Wraith's hosted Build route with external requests blocked,
startup attempted three external requests instead of six. The remaining
requests are for hero art because two profile images lack local copies.
An available primary API would avoid its secondary request. This count
does not measure bytes saved or establish a faster first paint.

The Chromium stress check intercepts the local Card Trick icon and blocks
both remote catalogs. Search still works. After artwork is switched off and
back on, a simulated API response supplies a replacement. Across 50 switches
between Vindicta and Wraith, each shop opened and closed with one dialog.
The item lookup ran once during failure and once at retry.

| Switches | Nodes after collection | JS event listeners |
| ---: | ---: | ---: |
| 10 | 22,288 | 1,760 |
| 30 | 22,307 | 1,760 |
| 50 | 22,307 | 1,760 |

DevTools console handles retained buttons in an initial heap snapshot.
Clear those handles before collecting garbage. Counts include browser
documents and detached nodes. Check for sustained growth across repeated
runs. This exercise covers two heroes in Chromium and cannot rule out
leaks elsewhere.

### January 1, 2027 comparison

Chromium 159.0.8154.113 on Windows, be9ee81 versus the same build with
the sizing change. Each column uses 72 input events. Time in milliseconds.

| Search measurement | Before | After |
| --- | ---: | ---: |
| Median synchronous handler | 33.3 | 21.8 |
| 95th percentile handler | 82.0 | 57.4 |
| Median to next animation frame callback | 82.1 | 77.7 |
| 95th percentile to next frame callback | 217.7 | 198.6 |

The result fingerprint matched in both runs
(`94d35fad5df6695e11cf901de72a84a78b89117f22cfdb821c7b51291667d15c`).
A second run with resize checks enabled produced the same fingerprint, a
20.0 ms median handler and a 78.3 ms median next-frame interval. The handler
did less work. The next-frame difference was smaller.
An animation frame callback runs before paint. These simulated inputs cannot
establish a real user's Interaction to Next Paint. No startup improvement
was established. Median first paint went from 992 to 1,096 ms for the
portable file and 324 to 332 ms for local web. Repeat on comparable machines
with no other tests running before setting a timing threshold.

### Independent review, January 1, 2027

Reviewed by zulu (Claude) on top of main with #200 to #207.

- Shop search handler: median 43.4 to 31.7 ms, 95th percentile 98.7 to 48.6 ms (72 inputs each, same results).
- Startup did not change. In alternating runs the web page was ready after 227 ms before and 224 ms after
  (49 starts each), the portable file after 594 and 593 ms (16 each).
- Outside requests at startup with the network blocked: 6 before, 3 after.
- Suggestions and shop cards had the same widths as before in every tab and at 390, 1000 and 1440 pixels.
- Found and fixed: the Retry button for pictures stopped with an error, because it still used a variable that
  this change removed. `tests/offline_art_check.py` now clicks it.

### Why this change

[The shop renderer](../src/features/build-shop.js) used to replace the
grid and immediately read a tile's bounding rectangle. That can force the
browser to lay out the new grid while processing the input. The observer
receives the first tile's border-box width after layout, writes only changed
widths and disconnects before the grid is replaced. It is only used where
suggestions exist. Older browsers without ResizeObserver use a direct read.

When reviewing, try resizing the open shop, switching pages, clearing a
no-match search and reopening the dialog. Check the plus button, keyboard
focus, flipped cards, counter badges, undo and touch mode. The approved UI
suite checks the visible design. See [layout batching](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)
and [profiling interactions](https://web.dev/articles/optimize-inp).

## Earlier experiments and rejected shortcuts

These measurements used e70235a before the prefetch change. Keep them separate
from the current runner because the sampling windows and workloads differ.

- Five starts per package yielded median first paint of 664 ms from disk
  and 220 ms from local HTTP. The 102.31 MB standalone HTML contained about
  56.20 MB of image URLs and 43.59 MB of audio URLs. The web HTML was 2.04 MB,
  with media fetched separately. Local HTTP cannot predict public hosting.
- A duplicate scan found 979 image URLs with 964 distinct values. Every one of
  the 188 audio URLs was unique. Removing identical repeats would save at most
  27,038 bytes. Skip this optimization.
- Median time through a forced layout was 79.9 ms for the original grid,
  52.7 ms reusing cards and 44.0 ms delaying measurement. Delaying work moved
  part of it outside the timer. The current runner therefore records a frame
  boundary too. Blind reuse risks stale hero popularity, counters, focus,
  flips and buy positions. Keep reuse experimental until those cases pass.
- A failure probe forced Storage.setItem to throw QuotaExceededError for
  deadlock-build-planner-v1 only. A named variant appeared saved and vanished
  on reload. The separate save repair has its own tests/save_message_check.py.

## Where the other techniques apply

### Loading and rendering

- Prioritize visible hero art. Fetch likely next assets on intent, cancel
  obsolete requests and verify the hero ID before swapping decoded images.
  Avoid preloading every picture. Compare cold and warm visits separately.
  [Fetch priority](https://web.dev/articles/fetch-priority),
  [image decoding](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode),
  [responsive images](https://web.dev/learn/design/responsive-images).
- Profile [Learn](../src/features/learn-handbook.js) and the [planner](../src/features/build-planner.js)
  separately. Defer creating unused nodes. For long visible lists, test
  content-visibility with intrinsic heights and check scroll jumps, keyboard
  traversal and find-in-page. Yield between nonessential batches, cancelling
  stale work on navigation. [DOM size](https://web.dev/articles/dom-size-and-interactivity),
  [content visibility](https://web.dev/articles/content-visibility),
  [long tasks](https://web.dev/articles/optimize-long-tasks).
- [The packager](../tests/build.py) splits out web scripts. Deferred scripts
  still download at startup. Try loading optional data on first use with
  failure and deep-link tests. Preserve the offline file and test data
  migration before changing origins. Full-document prerendering has less
  value for hash navigation. [Code splitting](https://web.dev/articles/reduce-javascript-payloads-with-code-splitting),
  [navigation case study](https://web.dev/case-studies/monrif-cwv),
  [storage on file URLs](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).

### Structure and recovery

- Keep draft operations testable without rendering. Use one writer per
  persisted record and distinguish a session draft, a durable save and
  Match App delivery. Test two tabs saving conflicting edits. A version
  check and copy option can prevent silent overwrites. [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)
  can coordinate cooperating tabs on supported origins.
- Exercise generated sequences of add, remove, reorder, undo and restore.
  Check total cost, hero isolation and round trips. Retain failing sequences.
  [Property-based testing](https://fast-check.dev/docs/introduction/).
- Simulate slow or missing artwork, blocked storage, damaged backups and
  optional scripts failing. Cycle heroes and dialogs 50 times and compare
  retained nodes after collection. Dispose screen-owned listeners, timers and
  observers. [Request interception](https://playwright.dev/docs/mock),
  [memory diagnostics](https://developer.chrome.com/docs/devtools/memory-problems).
- Compare one change at a time. Keep rollback builds compatible with existing
  saves. Treat repeated slowdowns as investigation signals until there is a
  stable baseline. Test real interactions, splash enabled and skipped, phone
  and desktop, Firefox and WebKit separately. [Performance budgets](https://web.dev/articles/performance-budgets-101),
  [Web Vitals](https://web.dev/articles/vitals), [staged releases](https://sre.google/workbook/canarying-releases/).
