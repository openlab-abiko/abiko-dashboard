#!/usr/bin/env python3
"""Verify that iOS Chrome's internal links keep the same top-level document."""
import argparse
import re
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from navigation_browser import tap_link
from visual_regression import server

ROOT = Path(__file__).resolve().parents[1]
FRAME = ".abiko-page-frame.is-current"
HEADER = "#globalHeader"
MENU = "#menuToggle"


def vertical_geometry(view):
    return tuple(round(view.locator(selector).bounding_box()["y"]) for selector in (HEADER, MENU))


def assert_page(page, root, route, host_token):
    expect(page).to_have_url(root + route, timeout=12000)
    page.wait_for_function(
        "([selector, url]) => document.querySelector(selector)?.contentWindow.location.href === url",
        arg=[FRAME, root + route],
    )
    assert page.evaluate("window.hostToken") == host_token
    return page.frame_locator(FRAME)


def exercise(page, root, read_delay_snapshot):
    page.goto(root)
    page.evaluate("window.scrollTo({top: 350, behavior: 'instant'})")
    page.wait_for_function("Math.abs(scrollY - 350) < 1")
    top = vertical_geometry(page)
    token = page.evaluate("window.hostToken")

    tap_link(page, "budget.html")
    finance = assert_page(page, root, "budget.html", token)
    delayed = read_delay_snapshot()
    assert delayed == (root, 350, top, 0), delayed
    assert vertical_geometry(finance) == top

    finance.locator(f'{HEADER} a[href="gikai.html"]').click()
    council = assert_page(page, root, "gikai.html", token)
    expect(council.locator("#council-title")).to_be_visible()
    council.locator('[data-council-nav="records"]').click()
    assert_page(page, root, "gikai.html#records", token)
    expect(council.locator("#allBills")).to_be_visible()

    record = council.locator("#allBills a.council-result-link").first
    record_route = "gikai.html" + record.get_attribute("href")
    record.click()
    assert_page(page, root, record_route, token)
    expect(council.locator("#council-article-title")).to_be_visible()

    council.locator(f'{HEADER} a[href="budget.html"]').click()
    assert_page(page, root, "budget.html", token)
    for route in (record_route, "gikai.html#records", "gikai.html", "budget.html"):
        page.go_back()
        assert_page(page, root, route, token)
    page.go_back()
    expect(page).to_have_url(root)
    expect(page.locator(FRAME)).to_have_count(0)
    assert page.evaluate("window.hostToken") == token
    assert page.evaluate("Math.round(scrollY)") == 350

    page.locator(f'{HEADER} a[href="compare.html"]').click()
    cases = assert_page(page, root, "compare.html", token)
    article = cases.locator("#pressFeature h3 a")
    article_route = article.get_attribute("href")
    article.click()
    article_view = assert_page(page, root, article_route, token)
    expect(article_view.locator(".press-article-main h1")).to_be_visible()
    page.go_back()
    assert_page(page, root, "compare.html", token)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    engine = parser.parse_args().engine
    with TemporaryDirectory() as temp, server(Path(temp)) as origin, sync_playwright() as p:
        (Path(temp) / "abiko-dashboard").symlink_to(ROOT, target_is_directory=True)
        root = origin + "abiko-dashboard/"
        options = dict(executable_path=shutil.which("chromium"), args=["--no-sandbox"]) if engine == "chromium" else {}
        browser = getattr(p, engine).launch(**options)
        device = dict(p.devices["iPhone 13"])
        device.pop("default_browser_type")
        device["user_agent"] = re.sub(r"Version/[\d.]+", "CriOS/157.0.8103.53", device["user_agent"])
        page = browser.new_page(**device)
        page.add_init_script("window.hostToken = Math.random()")
        snapshot = None

        def route_request(route):
            nonlocal snapshot
            url = route.request.url
            if not url.startswith(root):
                return route.abort()
            if url == root + "budget.html" and route.request.is_navigation_request() and snapshot is None:
                page.wait_for_timeout(350)
                snapshot = (page.url, page.evaluate("Math.round(scrollY)"),
                            vertical_geometry(page), page.locator(FRAME).count())
            return route.continue_()

        page.route("**/*", route_request)
        exercise(page, root, lambda: snapshot)
        browser.close()
        print(f"PASS: {engine}, delayed page switch, original viewport, council and case history.")


if __name__ == "__main__":
    main()
