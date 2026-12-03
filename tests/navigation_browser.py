#!/usr/bin/env python3
"""Check mobile document navigation, direct links and history restoration."""
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from visual_regression import server

ROOT = Path(__file__).resolve().parents[1]
STRIP = "#globalHeader .v37-mainnav"
OBSERVE_SCROLL = """
window.entryOffsets = [];
addEventListener('scroll', () => {
  if (document.documentElement.hasAttribute('data-council-route-loading')) return;
  const y = Math.round(scrollY);
  if (window.entryOffsets.at(-1) !== y) window.entryOffsets.push(y);
});
window.entryNavOffsets = [];
window.entryHeaderFrames = [];
let sampleNav = true;
addEventListener('load', () => setTimeout(() => { sampleNav = false; }, 600), { once: true });
requestAnimationFrame(function sample() {
  const header = document.getElementById('globalHeader');
  if (header && getComputedStyle(header).visibility === 'visible' && Number(getComputedStyle(header).opacity) > 0) {
    const bounds = header.getBoundingClientRect();
    const brand = header.querySelector('.v37-brand')?.getBoundingClientRect();
    const nav = header.querySelector('.v37-mainnav');
    const frame = [Math.round(bounds.top), Math.round(bounds.height), Math.round(brand?.top ?? -1),
      nav?.querySelectorAll('a').length ?? 0];
    if (String(window.entryHeaderFrames.at(-1)) !== String(frame)) window.entryHeaderFrames.push(frame);
    if (nav?.clientWidth && nav.scrollWidth > nav.clientWidth && getComputedStyle(nav).visibility === 'visible') {
      const left = Math.round(nav.scrollLeft);
      if (window.entryNavOffsets.at(-1) !== left) window.entryNavOffsets.push(left);
    }
  }
  if (sampleNav) requestAnimationFrame(sample);
});
"""


def tap_link(page, filename):
    link = page.locator(f'{STRIP} a[href="{filename}"]')
    box = link.bounding_box()
    # Use the screen position so Playwright's scroll-into-view step cannot
    # change the document position that the browser saves in its history.
    page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)


def assert_lands_once(page):
    # Also cover a delayed adjustment after the document is already visible.
    page.wait_for_timeout(550)
    offsets = page.evaluate("window.entryOffsets.filter(y => y > 0)")
    assert not offsets or max(offsets) - min(offsets) <= 2, (page.url, offsets)


def exercise(page, root):
    page.goto(root)
    tap_link(page, "compare.html")
    expect(page).to_have_url(root + "compare.html")

    page.goto(root)
    swipe_offset = page.locator(STRIP).evaluate("el => {el.scrollLeft = 120; return el.scrollLeft;}")
    assert swipe_offset > 0
    tap_link(page, "city-dashboard.html")
    expect(page).to_have_url(root + "city-dashboard.html")
    page.wait_for_load_state("load")
    assert_lands_once(page)
    nav_offsets = page.evaluate("window.entryNavOffsets")
    assert nav_offsets == [round(swipe_offset)], (page.url, nav_offsets, swipe_offset)

    for route in ("compare.html", "issues.html", "gikai.html", "city-dashboard.html"):
        page.goto(root + route)
        assert page.locator(STRIP).evaluate("el => el.scrollLeft") == 0, route
        assert_lands_once(page)
        assert page.evaluate("window.scrollY") == 0, route
        header_frames = page.evaluate("window.entryHeaderFrames")
        assert len(header_frames) == 1 and header_frames[0][-1] == 6, (route, header_frames)
    # The row remains scrollable by the user on a narrow screen.
    assert page.locator(STRIP).evaluate("el => {el.scrollLeft = el.scrollWidth; return el.scrollLeft;}") > 0

    for route, target in (
        ("index.html#home-pickup-title", "#home-pickup-title"),
        ("budget.html#spending", "#spending"),
        ("issues.html?issue=6#issueContent", "#issue-06"),
        ("gikai.html#bill-10", "#council-article-title"),
    ):
        page.goto(root + route)
        element = page.locator(target)
        expect(element).to_be_in_viewport()
        assert_lands_once(page)
        header = page.locator("#globalHeader").bounding_box()
        assert element.bounding_box()["y"] >= header["y"] + header["height"], route

    for route, modal in (
        ("projects.html?project=24&detail=1#projectGrid", "#detailModal.open"),
        ("city-dashboard.html?category=people&chart=population&detail=1#chartAreaTitle", "dialog#detailDialog[open]"),
    ):
        page.goto(root + route)
        expect(page.locator(modal)).to_be_visible()
        assert_lands_once(page)

    page.goto(root + "gikai.html")
    page.evaluate("window.scrollTo({top: 540, behavior: 'instant'})")
    page.wait_for_function("Math.abs(scrollY - 540) <= 1")
    tap_link(page, "budget.html")
    expect(page).to_have_url(root + "budget.html")
    page.go_back()
    expect(page).to_have_url(root + "gikai.html")
    page.wait_for_function("Math.abs(scrollY - 540) <= 1")
    assert_lands_once(page)
    assert abs(page.evaluate("window.scrollY") - 540) <= 1


if __name__ == "__main__":
    with TemporaryDirectory() as temp, server(Path(temp)) as origin, sync_playwright() as p:
        (Path(temp) / "abiko-dashboard").symlink_to(ROOT, target_is_directory=True)
        browser = p.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        page.add_init_script(OBSERVE_SCROLL)
        page.set_default_timeout(7000)
        statistics_url = origin + "abiko-dashboard/city-dashboard.html"
        delay_url = origin + "abiko-dashboard/tests/navigation-delay.js"
        statistics_html = (ROOT / "city-dashboard.html").read_text(encoding="utf-8").replace(
            '</a><nav aria-label="メインナビゲーション"',
            '</a><script src="tests/navigation-delay.js"></script><nav aria-label="メインナビゲーション"', 1
        )

        def route_request(route):
            url = route.request.url
            if not url.startswith(origin):
                route.abort()
                return
            # The logo is parsed first and the link row arrives half a second later.
            if url == statistics_url:
                route.fulfill(content_type="text/html; charset=utf-8", body=statistics_html)
                return
            if url == delay_url:
                page.wait_for_timeout(500)
                route.fulfill(content_type="text/javascript", body="")
                return
            if "/v78-focus.js" in url or "/council-engine.js" in url:
                page.wait_for_timeout(360)
            route.continue_()

        page.route("**/*", route_request)
        exercise(page, origin + "abiko-dashboard/")
        browser.close()
        print("PASS: stable mobile navigation, direct destinations, detail dialogs and restored history scroll.")
