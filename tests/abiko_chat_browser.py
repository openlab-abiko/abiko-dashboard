#!/usr/bin/env python3
"""Check the published chatbot UI and its AI response states without using credits."""

import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from visual_regression import server

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "abiko-dashboard/"
ASK = PREFIX + "ask.html"
SOURCE = {
    "id": "waste-calendar",
    "publisher": "city",
    "title": "ごみの収集日（収集カレンダー）",
    "url": "https://www.city.abiko.chiba.jp/kurashi/gomi_shigen/wakekata/shushubi/index.html",
    "checkedOn": "2026-12-03",
}


def block_external(page, base):
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())


def check_pages(browser, base, reports):
    for width, height in [(1440, 960), (768, 960), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
        block_external(page, base)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base + PREFIX)
        page.get_by_role("link", name="我孫子のことをAIに聞く").click()
        expect(page).to_have_url(base + ASK)
        expect(page.get_by_role("heading", name="我孫子のことをAIに聞く")).to_be_visible()
        expect(page.locator("#chat-privacy")).to_contain_text("質問はAIに送信されません。")
        expect(page.get_by_role("button", name="ごみの収集日はどこで確認できますか？")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if reports:
            page.screenshot(path=reports / f"abiko-chat-{width}.png", animations="disabled")
        page.get_by_role("button", name="ごみの収集日はどこで確認できますか？").click()
        expect(page.get_by_role("link", name=SOURCE["title"])).to_have_attribute("href", SOURCE["url"])
        expect(page.get_by_text("質問に関連する資料はこちらです。")).to_be_visible()
        page.get_by_role("button", name="新しい質問から始める").click()
        expect(page.locator("#chat-history")).to_be_empty()

        for language, sample, response in [
            ("en", "What do I need to do when moving to Abiko?", "These sources are related to your question."),
            ("zh-CN", "怎样旁听市议会会议？", "以下是与您的问题相关的资料。"),
            ("ne", "फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?", "यी स्रोतहरू तपाईंको प्रश्नसँग सम्बन्धित छन्।"),
        ]:
            page.locator("#chat-language").select_option(language)
            expect(page.locator("main")).to_have_attribute("lang", language)
            page.get_by_role("button", name=sample).click()
            expect(page.get_by_text(response)).to_be_visible()
            assert page.locator(".chat-source-title").count() > 0
            page.locator("#chat-reset").click()

        page.locator("#chat-language").select_option("ja")
        page.get_by_role("textbox", name="質問を入力").fill("大阪市のごみの収集日は？")
        page.get_by_role("button", name="送信").click()
        expect(page.get_by_text(re.compile("我孫子市に関することをご案内します"))).to_be_visible()
        assert not page.locator(".chat-source-title").count()
        assert not errors, errors
        page.close()


def check_api_view(browser, base, html, reports):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    block_external(page, base)
    endpoint = base + "chat-api"
    test_html, count = re.subn(
        r'(name="abiko-chat-endpoint" content=")[^"]*(")',
        lambda match: match[1] + endpoint + match[2],
        html,
    )
    assert count == 1
    page.route(base + ASK, lambda route: route.fulfill(content_type="text/html", body=test_html))
    requests = []

    def api(route):
        data = route.request.post_data_json
        requests.append(data)
        if len(requests) == 1:
            route.fulfill(json={
                "status": "answer", "topic": "waste",
                "paragraphs": [{"text": "収集日は、お住まいの地区のクリーンカレンダーで確認できます。", "sourceIds": [SOURCE["id"]]}],
                "sources": [SOURCE],
            })
        else:
            route.fulfill(status=429, json={"status": "quota", "sources": [SOURCE], "resetAt": "2099-01-01T00:00:00Z"})

    page.route(endpoint, api)
    page.goto(base + ASK)
    page.get_by_role("button", name="ごみの収集日はどこで確認できますか？").click()
    expect(page.get_by_role("heading", name="出典")).to_be_visible()
    expect(page.get_by_role("link", name="出典 1 " + SOURCE["title"])).to_have_attribute("href", SOURCE["url"])
    send = page.get_by_role("button", name="送信")
    expect(send).to_be_enabled()
    button = send.bounding_box()
    menu = page.locator("#menuToggle").bounding_box()
    assert button["y"] + button["height"] <= menu["y"], "The floating menu must leave the chat submit control clear"
    if reports:
        page.screenshot(path=reports / "abiko-chat-answer-example.png", animations="disabled", full_page=True)
    question = page.get_by_role("textbox", name="質問を入力")
    for text in ["いつまで？", "ごみの分別は？"]:
        question.fill(text)
        page.get_by_role("button", name="送信").click()
        expect(page.get_by_text(re.compile("無料利用枠に達しました")).last).to_be_visible()
    assert len(requests) == 2, "The browser should stop asking the API while the daily quota is exhausted"
    assert requests[1]["previousTopic"] == "waste"
    expect(page.get_by_role("link", name=SOURCE["title"]).last).to_be_visible()
    page.close()


def check_ios(browser, base):
    user_agent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/137.0 Mobile/15E148 Safari/604.1"
    page = browser.new_page(viewport={"width": 390, "height": 844}, user_agent=user_agent)
    block_external(page, base)
    page.goto(base + PREFIX + "gikai.html")
    page.evaluate("window.chatNavigationCheck = true")
    page.get_by_role("link", name="我孫子のことをAIに聞く").click()
    expect(page).to_have_url(base + ASK)
    expect(page.frame_locator(".abiko-page-frame.is-current").get_by_role("heading", name="我孫子のことをAIに聞く")).to_be_visible()
    assert page.evaluate("window.chatNavigationCheck") is True
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as directory, sync_playwright() as playwright:
        output = Path(directory) / "abiko-dashboard"
        subprocess.run(
            [sys.executable, str(ROOT / "scripts/build_pages.py"), "--output", str(output)],
            check=True,
        )
        html = (output / "ask.html").read_text(encoding="utf-8")
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        with server(directory) as base:
            check_pages(browser, base, args.screenshots)
            check_api_view(browser, base, html, args.screenshots)
            check_ios(browser, base)
        browser.close()
    print("PASS: Pages preview, 3 viewports, 4 languages, source links, AI and quota UI, iOS Chrome emulation.")


if __name__ == "__main__":
    main()
