# Match build tracker

The Builds tab uses the existing hero-specific or generated shortlist. The tracker does not change item recommendations or the draft scoring function.

- Outer ring: approximate recommended item-category mix.
- Inner ring: category distribution of all items marked for that hero.
- Center: number of unique shortlist items marked as owned.
- Click the main item card to mark or unmark it. An owned card dims, desaturates the art, and shows a check.
- Select the information control to open existing item details.
- Suggested next lists up to three unowned items from the first incomplete stage. It is not a mandatory buy order.
- Hide owned items to focus on the remaining list. Reset match clears marks for the current hero after confirmation.
- Marks persist locally per hero, across build styles. Items outside the current shortlist appear separately. This is manual tracking; it does not read the game.

## Verification
Run `python tests/build.py` and `python tests/check.py`. The Node model suite checks all hero shortlists, duplicate items, marking/unmarking, progress, next suggestions and items outside the current list.

Browser review: open Wraith's Builds view and mark/unmark items in both Suggested next and the stage list. Verify count, rings, duplicated card state, Hide owned, item details, reset, page reload, build-style switching, another hero, keyboard focus, light theme, narrow window and offline export. Verify navigation, draft and item explorer still operate. No new network requests are needed for tracking.

The current build was checked against the repository data and compiled with V8; live browser interactions still require review.
