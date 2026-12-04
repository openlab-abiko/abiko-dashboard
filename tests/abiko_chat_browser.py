#!/usr/bin/env python3
"""Check the published chatbot UI and its AI response states without using credits."""

import argparse
from datetime import date
import json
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
CHAT_TITLE = "我孫子のことをぬまぴょんAIに聞く"
TRANSLATED_TITLES = {
    "en": "Ask Numapyon AI about Abiko",
    "zh-CN": "向 Numapyon AI 咨询我孙子市",
    "ne": "अबिकोबारे Numapyon AI लाई सोध्नुहोस्",
}
LAUNCH_TITLE = "ぬまぴょんAIに聞く"
SHORT_TITLE = "ぬまぴょんに聞く"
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
        page.goto(base + ASK)
        expect(page.get_by_label("Language", exact=True)).to_be_visible()
        expect(page.get_by_role("link", name="チャットを閉じる")).to_be_visible()
        expect(page.get_by_role("heading", name=CHAT_TITLE, exact=True)).to_be_visible()
        expect(page.locator(".chat-brand")).to_have_text("ぬまぴょんAI")
        avatar = page.locator(".chat-welcome-avatar img")
        expect(avatar).to_be_visible()
        assert avatar.evaluate("(image) => image.naturalWidth > 0")
        assert avatar.bounding_box()["width"] >= 88
        assert "numapyon-3d.webp" in avatar.get_attribute("src")
        expect(page.locator(".chat-avatar canvas")).to_have_count(0)
        expect(page.locator("#chat-scroll #chat-notice")).to_have_text(
            "24 時間いつでも、日本語以外の言語でもご相談いただけます。AI の回答には誤りが含まれる場合があります。個人情報は入力しないでください。"
        )
        expect(page.locator("#chat-privacy")).to_have_count(0)
        expect(page.locator("#chat-suggestions")).not_to_contain_text("海津")
        question = page.get_by_role("textbox", name="質問を入力")
        expect(question).to_have_attribute("placeholder", "住民票はどこで取る？")
        assert question.evaluate("""(input) => {
            const style = getComputedStyle(input);
            const top = parseFloat(style.paddingTop);
            const bottom = parseFloat(style.paddingBottom);
            return Math.abs(top - bottom) < 1
                && Math.abs(input.clientHeight - parseFloat(style.lineHeight) - top - bottom) < 1;
        }""")
        expect(page.get_by_role("button", name="聞いてみる")).to_be_disabled()
        expect(page.get_by_role("button", name="送信")).to_have_count(0)
        assert page.locator(".chat-intro").bounding_box()["y"] < page.locator("#chat-form").bounding_box()["y"]
        assert page.locator("#chat-form").bounding_box()["y"] < page.locator(".chat-examples").bounding_box()["y"]
        expect(page.get_by_role("button", name="ごみの収集日はどこで確認できますか？")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if reports:
            page.screenshot(path=reports / f"abiko-chat-{width}.png", animations="disabled")
        page.get_by_role("button", name="ごみの収集日はどこで確認できますか？").click()
        expect(page.locator("#abiko-chat")).to_have_attribute("data-stage", "conversation")
        expect(page.get_by_role("link", name=SOURCE["title"], exact=True)).to_have_attribute("href", SOURCE["url"])
        expect(page.get_by_text("質問に関連する資料はこちらだヌマ。")).to_be_visible()
        expect(page.locator("#chat-notice")).not_to_be_visible()
        page.locator("#chat-reset").click()
        expect(page.locator("#chat-history")).to_be_empty()
        expect(page.locator("#abiko-chat")).to_have_attribute("data-stage", "welcome")

        for language, sample, response in [
            ("en", "What do I need to do when moving to Abiko?", "These sources are related to your question."),
            ("zh-CN", "怎样旁听市议会会议？", "以下是与您的问题相关的资料。"),
            ("ne", "फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?", "यी स्रोतहरू तपाईंको प्रश्नसँग सम्बन्धित छन्।"),
        ]:
            page.locator("#chat-language").select_option(language)
            expect(page.get_by_role("heading", name=TRANSLATED_TITLES[language], exact=True)).to_be_visible()
            expect(page.locator("#chat-title-rotation")).to_have_text(TRANSLATED_TITLES[language])
            page.locator("#chat-language").select_option("ja")
            page.get_by_role("textbox", name="質問を入力").fill(sample)
            page.get_by_role("button", name="聞いてみる").click()
            expect(page.get_by_text(response)).to_be_visible()
            expect(page.locator(".chat-reply")).to_have_attribute("lang", language)
            expect(page.locator("#chat-language")).to_have_value("ja")
            assert page.locator(".chat-source-title").count() > 0
            page.locator("#chat-reset").click()

        page.locator("#chat-language").select_option("ja")
        page.get_by_role("textbox", name="質問を入力").fill("大阪市のごみの収集日は？")
        page.get_by_role("button", name="聞いてみる").click()
        expect(page.get_by_text(re.compile("我孫子市に関することを案内するヌマ"))).to_be_visible()
        assert not page.locator(".chat-source-title").count()
        if width == 390:
            page.locator("#chat-reset").click()
            page.get_by_role("textbox", name="質問を入力").fill("確定申告必要かなあ")
            page.get_by_role("button", name="聞いてみる").click()
            expect(page.get_by_role("link", name="所得の申告について（我孫子市）")).to_be_visible()
            page.locator("#chat-reset").click()
            page.get_by_role("textbox", name="質問を入力").fill("どうしたらいいかな")
            page.get_by_role("button", name="聞いてみる").click()
            expect(page.get_by_text(re.compile("もう少し具体的に教えてヌマ"))).to_be_visible()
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
            expect(page.locator("#chat-progress .chat-waiting-text")).to_have_text("資料を探してるヌマ…")
            expect(page.locator("#chat-progress [data-avatar-live] canvas")).to_be_visible()
            route.fulfill(json={
                "status": "answer", "topic": "waste",
                "paragraphs": [{"text": "収集日は、お住まいの地区のクリーンカレンダーで確認できます。", "sourceIds": [SOURCE["id"]]}],
                "sources": [SOURCE, {**SOURCE, "id": "unofficial", "url": "https://www.jreast.co.jp/"}],
            })
        else:
            route.fulfill(status=429, json={"status": "quota", "sources": [SOURCE], "resetAt": "2099-01-01T00:00:00Z"})

    page.route(endpoint, api)
    page.goto(base + ASK)
    expect(page.locator(".chat-welcome-avatar[data-avatar-live] canvas")).to_be_visible()
    expect(page.locator("#chat-title-rotation")).to_have_text(TRANSLATED_TITLES["en"], timeout=4500)
    question = page.get_by_role("textbox", name="質問を入力")
    expect(question).to_have_attribute("placeholder", "児童手当の申請は？", timeout=4500)
    page.get_by_role("button", name="特大", exact=True).click()
    expect(page.get_by_role("button", name="特大", exact=True)).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#abiko-chat")).to_have_attribute("data-text-size", "largest")
    page.locator("#chat-simple").check()
    page.locator("#chat-ruby").check()
    page.locator(".chat-suggestion").first.click()
    expect(page.locator(".chat-reply[aria-busy=true]")).to_be_visible()
    composer = page.locator("#chat-follow-up #chat-form")
    box = composer.bounding_box()
    pinned = box["y"]
    assert 0 <= 844 - pinned - box["height"] <= 20, box
    assert page.locator(".chat-answer-text").inner_text() != "収集日は、お住まいの地区のクリーンカレンダーで確認できます。"
    expect(page.locator(".chat-source-label")).to_have_text("出典しゅってん")
    expect(page.locator(".chat-question-turn .chat-speaker")).to_have_text("あなた")
    expect(page.locator(".chat-reply .chat-speaker")).to_have_text("ぬまぴょん")
    expect(page.locator("#chat-progress")).to_be_hidden()
    avatar = page.locator(".chat-speaker img")
    expect(avatar).to_have_js_property("complete", True)
    assert avatar.evaluate("(image) => image.naturalWidth > 0")
    assert avatar.bounding_box()["width"] >= 52, avatar.bounding_box()
    assert page.locator(".chat-answer-text rt").count() > 0
    assert page.locator(".chat-source-list").evaluate("(row) => getComputedStyle(row).flexWrap") == "nowrap"
    assert abs(page.locator("#chat-form").bounding_box()["y"] - pinned) < 2
    expect(page.locator(".chat-source-title[href*='jreast.co.jp']")).to_have_count(0)
    assert requests[0]["simpleJapanese"] and requests[0]["furigana"]
    expect(page.get_by_role("link", name="出典 1 " + SOURCE["title"])).to_have_attribute("href", SOURCE["url"])
    send = page.get_by_role("button", name="送信")
    expect(send).to_be_disabled()
    page.locator("#chat-ruby").uncheck()
    expect(page.locator(".chat-answer-text rt")).to_have_count(0)
    expect(page.get_by_role("link", name="出典 1 " + SOURCE["title"])).to_be_visible()
    expect(page.locator(".chat-answer-text")).to_contain_text("できるヌマ。")
    if reports:
        page.screenshot(path=reports / "abiko-chat-answer-example.png", animations="disabled", full_page=True)
    for text in ["いつまで？", "ごみの分別は？"]:
        question.fill(text)
        page.get_by_role("button", name="送信").click()
        latest = page.locator(".chat-reply").last
        expect(latest).to_contain_text("無料利用枠を使い切ったヌマ")
        expect(latest).to_contain_text(re.compile(r"2099年1月1日\s*9:00（日本時間）"))
        expect(latest).to_contain_text("寄付で応援してもらえたら、有料枠も")
    assert len(requests) == 2, "The browser should stop asking the API while the daily quota is exhausted"
    assert requests[1]["turns"][-1]["topic"] == "waste"
    assert requests[1]["turns"][-1]["status"] == "answer"
    expect(page.get_by_role("link", name=SOURCE["title"], exact=True).last).to_be_visible()
    catalog = json.loads((ROOT / "assets/data/abiko-chat-sources.json").read_text(encoding="utf-8"))
    population = next(topic for topic in catalog["topics"] if topic["id"] == "population")["sources"][0]
    snapshot = population["residentRegister"]
    day = date.fromisoformat(snapshot["asOf"])
    reference_date = f"{day.year}年{day.month}月{day.day}日"
    for text, reply in [
        ("人口は？", re.compile(rf"我孫子市の人口は.*{reference_date}.*{snapshot['population']:,}人")),
        ("こどもの人口は？", re.compile(r"18歳未満.*15,889人.*年少人口.*12,622人")),
        ("おまえは？", re.compile(r"手賀沼.*なまず.*平将門")),
        ("おまえだれ？", re.compile(r"手賀沼.*なまず.*平将門.*市の資料から探す")),
        ("ぬまぴょんって誰？", re.compile(r"手賀沼.*なまず.*平将門.*市の資料から探す")),
        ("住民票はどこで取れる？", re.compile(r"市民課や行政サービスセンター.*コンビニ")),
    ]:
        question.fill(text)
        send.click()
        latest = page.locator(".chat-reply").last
        expect(latest.locator(".chat-answer-text")).to_have_text(reply)
        expect(latest).not_to_contain_text("創作設定")
        expect(latest).not_to_have_attribute("aria-busy", "true")
        expect(latest.locator(".chat-answer-text")).to_be_in_viewport(ratio=0.5)
    expect(page.locator(f'.chat-source-title[href="{population["url"]}"]')).to_be_visible()
    assert len(requests) == 2, "Confirmed answers and the character profile should not request generation"
    page.close()


def check_recent_conversation(browser, base, html):
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    block_external(page, base)
    endpoint = base + "chat-conversation-api"
    test_html = re.sub(r'(name="abiko-chat-endpoint" content=")[^"]*(")', rf'\g<1>{endpoint}\2', html)
    page.route(base + ASK, lambda route: route.fulfill(content_type="text/html", body=test_html))
    requests = []

    def api(route):
        requests.append(route.request.post_data_json)
        route.fulfill(status=503, json={"status": "unavailable", "topic": "teganuma-water-quality", "reason": "capacity"})

    page.route(endpoint, api)
    page.goto(base + ASK)
    question = page.get_by_role("textbox", name="質問を入力")
    question.fill("手賀沼って今どうなの？")
    page.get_by_role("button", name="聞いてみる").click()
    latest = page.locator(".chat-reply").last
    expect(latest).to_contain_text("散歩や公園")
    send = page.get_by_role("button", name="送信")
    for text, expected in [
        ("水質のほう。最近どう？", "AIから返事を受け取れなかった"),
        ("何で接続できないの？", "AIが混み合って"),
        ("会話になってないよ。り", "手賀沼の話に戻るヌマ"),
    ]:
        question.fill(text)
        send.click()
        expect(latest).to_contain_text(expected)
    assert len(requests) == 1
    assert requests[0]["turns"][0]["topic"] == "teganuma"
    assert "散歩や公園" in requests[0]["turns"][0]["reply"]
    page.locator("#chat-reset").click()
    question.fill("職員採用の募集は？")
    page.get_by_role("button", name="聞いてみる").click()
    expect(latest).to_contain_text("受け取れなかった")
    assert requests[1]["turns"] == []
    page.close()


def check_masakado(browser, base, html, reports):
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    block_external(page, base)
    endpoint = base + "chat-masakado-api"
    test_html = re.sub(r'(name="abiko-chat-endpoint" content=")[^"]*(")', rf'\g<1>{endpoint}\2', html)
    page.route(base + ASK, lambda route: route.fulfill(content_type="text/html", body=test_html))
    requests = []

    def unexpected_api(route):
        requests.append(route.request.post_data_json)
        route.abort()

    page.route(endpoint, unexpected_api)
    page.goto(base + ASK)
    question = page.get_by_role("textbox", name="質問を入力")
    latest = page.locator(".chat-reply").last
    for sample, action, expected in [
        ("あなたはだれ？", "聞いてみる", "平将門"),
        ("将門って誰？我孫子と関係あるの？", "送信", "下総国相馬郡"),
        ("そのお城はどこ？", "送信", "将門本人の居城の場所は"),
        ("相馬は福島のこと？", "送信", "福島県相馬市"),
    ]:
        question.fill(sample)
        page.get_by_role("button", name=action, exact=True).click()
        expect(latest).to_contain_text(expected)
        expect(latest).not_to_contain_text("道路関係のお知らせ")
    expect(latest.locator(".chat-source-title[href*='city.soma.fukushima.jp']")).to_have_count(1)
    page.locator("#chat-ruby").check()
    expect(page.locator("rt").filter(has_text="ひびり").first).to_have_count(1)
    if reports:
        page.screenshot(path=reports / "abiko-chat-masakado-390.png", animations="disabled")
    assert requests == [], requests
    page.close()


def check_overlay(browser, base, reports):
    user_agent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/137.0 Mobile/15E148 Safari/604.1"
    for width in (320, 390, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce", user_agent=user_agent)
        block_external(page, base)
        url = base + PREFIX + "index.html"
        page.goto(url)
        bar = page.locator(".v39-fab-group.abiko-action-bar")
        full_launcher = bar.get_by_role("link", name=LAUNCH_TITLE, exact=True)
        expect(full_launcher).to_be_visible()
        full_action = full_launcher.bounding_box()
        full_width = full_action["width"]
        assert full_width == {320: 202, 390: 272, 768: 276, 1440: 276}[width]
        full_bar = bar.bounding_box()
        assert abs(2 * full_bar["x"] + full_bar["width"] - width) < 1, full_bar
        label = full_launcher.locator(".abiko-chat-float-label")
        assert label.evaluate("""(label) => {
            const style = getComputedStyle(label);
            return parseFloat(style.fontSize) >= 16
                && label.getBoundingClientRect().height < parseFloat(style.lineHeight) + 1;
        }""")
        icon_box = full_launcher.locator(".abiko-chat-float-icon").bounding_box()
        label_box = label.bounding_box()
        assert label_box["x"] - icon_box["x"] - icon_box["width"] >= 9
        left = icon_box["x"] - full_action["x"]
        right = full_action["x"] + full_width - label_box["x"] - label_box["width"]
        assert abs(left - right) < 1
        back_to_top = bar.locator("#v39BackToTop")
        menu = bar.locator("#menuToggle")
        expect(back_to_top).not_to_be_visible()
        assert full_launcher.bounding_box()["height"] == menu.bounding_box()["height"]
        if reports:
            bar.screenshot(path=reports / f"abiko-action-bar-full-{width}.png", animations="disabled")
        for y in (220, 360):
            page.evaluate("""async (y) => {
                window.scrollTo({top: y, behavior: 'instant'});
                await new Promise(requestAnimationFrame);
                await new Promise(requestAnimationFrame);
            }""", y)
            expect(full_launcher).to_be_visible()
            expect(back_to_top).not_to_be_visible()
        page.evaluate("window.scrollTo({top: 361, behavior: 'instant'})")
        launcher = bar.get_by_role("link", name=SHORT_TITLE, exact=True)
        expect(launcher).to_be_visible()
        expect(back_to_top).to_be_visible()
        chat_box, top_box, menu_box = [control.bounding_box() for control in (launcher, back_to_top, menu)]
        compact_bar = bar.bounding_box()
        assert abs(2 * compact_bar["x"] + compact_bar["width"] - width) < 1, compact_bar
        assert chat_box["width"] < full_width
        assert chat_box["x"] >= 0 and menu_box["x"] + menu_box["width"] <= width
        for first, second in [(chat_box, top_box), (top_box, menu_box)]:
            assert abs(first["width"] - second["width"]) < 1, (first, second)
            assert abs(first["height"] - second["height"]) < 1, (first, second)
            assert abs(first["y"] - second["y"]) < 1, (first, second)
            assert abs(first["x"] + first["width"] - second["x"]) < 1, (first, second)
        for control, box, icon_selector, label_selector in [
            (launcher, chat_box, ".abiko-chat-float-icon", ".abiko-chat-float-short"),
            (back_to_top, top_box, ".v39-top-arrow", ".v39-fab-text"),
            (menu, menu_box, "svg", ".v39-fab-text"),
        ]:
            expect(control.locator(label_selector)).to_have_css("clip-path", "inset(50%)")
            icon = control.locator(icon_selector).bounding_box()
            assert icon["height"] >= 26, icon
            assert abs(2 * (icon["x"] - box["x"]) + icon["width"] - box["width"]) < 1, icon
            assert abs(2 * (icon["y"] - box["y"]) + icon["height"] - box["height"]) < 1, icon
        expect(bar.get_by_role("button", name="ページ先頭へ戻る")).to_be_visible()
        expect(bar.get_by_role("button", name="メニューを開く")).to_be_visible()
        if reports:
            bar.screenshot(path=reports / f"abiko-action-bar-{width}.png", animations="disabled")
        if width == 390:
            menu.click()
            expect(page.locator("#v79Overlay")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator("#v79Overlay")).not_to_be_visible()
            back_to_top.click()
            expect(full_launcher).to_be_visible()
            page.evaluate("window.scrollTo({top: 500, behavior: 'instant'})")
        scroll = page.evaluate("window.scrollY")
        launcher.click()
        expect(page).to_have_url(url)
        frame = page.frame_locator(".abiko-chat-dialog iframe")
        expect(frame.get_by_role("heading", name=CHAT_TITLE, exact=True)).to_be_visible()
        expect(frame.get_by_label("Language", exact=True)).to_be_visible()
        if width == 390:
            # Model the smaller visual viewport caused by a mobile keyboard.
            question = frame.get_by_role("textbox", name="質問を入力")
            question.focus()
            page.evaluate("""() => {
                Object.defineProperty(visualViewport, 'height', { configurable: true, value: innerHeight - 320 });
                visualViewport.dispatchEvent(new Event('resize'));
            }""")
            expect(question).to_be_in_viewport(ratio=0.99)
            input_box = question.bounding_box()
            assert input_box["y"] + input_box["height"] <= 524
            expect(frame.locator("#chat-scroll #chat-notice")).to_have_count(1)
            assert frame.locator("#chat-scroll").evaluate("(el) => el.scrollHeight > el.clientHeight")
            page.evaluate("""() => {
                delete visualViewport.height;
                visualViewport.dispatchEvent(new Event('resize'));
            }""")
        frame.get_by_role("button", name="ごみの収集日はどこで確認できますか？").click()
        expect(frame.get_by_role("link", name=SOURCE["title"], exact=True)).to_be_visible()
        if reports:
            page.screenshot(path=reports / f"abiko-chat-dialog-{width}.png", animations="disabled")
        frame.get_by_role("link", name="チャットを閉じる").click()
        expect(page.locator(".abiko-chat-dialog")).not_to_be_visible()
        assert page.evaluate("window.scrollY") == scroll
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
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"), args=[
            "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        ])
        with server(directory) as base:
            check_pages(browser, base, args.screenshots)
            check_api_view(browser, base, html, args.screenshots)
            check_recent_conversation(browser, base, html)
            check_masakado(browser, base, html, args.screenshots)
            check_overlay(browser, base, args.screenshots)
        browser.close()
    print("PASS: Pages preview, 4 widths, rotating examples, grouped controls, keyboard viewport, 4 languages, text preferences and quota.")


if __name__ == "__main__":
    main()
