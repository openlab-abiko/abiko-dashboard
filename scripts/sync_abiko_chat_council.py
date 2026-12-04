"""Build a small chat search index from the site's checked council records."""

import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "assets" / "data"
OUTPUT = DATA / "abiko-chat-council.json"

# Published spellings and readings from the city's member directory.
MEMBERS = """
日暮 俊一|ひぐらし しゅんいち
飯塚 誠|いいづか まこと
岩井 康|いわい こう
内田 美恵子|うちだ みえこ
江川 克哉|えがわ かつや
甲斐 俊光|かい としみつ
海津 にいな|かいづ にいな|kaizu
木村 得道|きむら とくみち
坂巻 宗男|さかまき むねお
佐々木 豊治|ささき とよじ
澤田 敦士|さわだ あつし
椎名 幸雄|しいな ゆきお
芝田 真代|しばた まよ
島田 安子|しまだ やすこ
芹澤 正子|せりざわ まさこ
高木 宏樹|たかぎ ひろき
茅野 理|ちの さとし
豊島 庸市|とよしま よういち
西垣 一郎|にしがき いちろう
西川 佳克|にしかわ よしかつ
早川 真|はやかわ まこと
深井 優也|ふかい ゆうや
船橋 優|ふなばし まさる
山下 佳代|やました かよ
""".strip().splitlines()

MINUTES = {
    "id": "abiko-minutes-search",
    "publisher": "city",
    "title": "我孫子市議会 会議録検索",
    "url": "https://ssp.kaigiroku.net/tenant/abiko/SpTop.html",
    "note": "我孫子市が案内する会議録検索。発言者、会議の日、キーワードで本会議・委員会の会議録を確認できる。",
}
DIRECTORY = {
    "id": "abiko-council-members",
    "publisher": "city",
    "title": "我孫子市議会 議員名簿",
    "url": "https://www.city.abiko.chiba.jp/shisei/shigikai/giinmeibo/index.html",
    "note": "我孫子市議会の公開議員名簿。読み方を含む。",
}
SOURCE_KEYS = {"bill": "bills", "petition": "petitions", "report": "reports", "resolution": "opinions"}
# Published minutes for the September 2026 plenary session (council 1294).
# Each pair is the day's schedule ID and the member's opening speech ID.
SEPTEMBER_MINUTES = {
    "question-1": (3, 8),
    "question-2": (3, 71),
    "question-3": (3, 134),
    "question-4": (4, 8),
    "question-5": (4, 60),
    "question-6": (4, 143),
    "question-7": (4, 285),
    "question-8": (5, 8),
    "question-9": (5, 32),
    "question-10": (5, 99),
    "question-11": (5, 137),
    "question-12": (5, 173),
}
# The second question and answer appear at speech IDs 159 and 161.
KAIZU_RECYCLING = (
    "海津議員は、リチウム電池の混入による火災対策と、再資源化施設の作業環境も尋ねました。"
    "市民生活部長は、新しいリサイクルセンターに火災の自動検知システムと消火設備を設ける方針を示しました。"
)


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def member_index():
    for number, line in enumerate(MEMBERS, 1):
        spelling, reading, *other = line.split("|")
        name = spelling.replace(" ", "")
        yield {
            "id": f"member-{number}",
            "name": name,
            "aliases": [name, spelling.split()[0], reading.replace(" ", ""), reading.split()[0], *other],
        }


def records_for(session, members):
    sources = session["sources"]
    meta = session["meta"]
    for record in session["records"]:
        kind = record["type"]
        number = record["label"]
        date = record.get("date") or meta["start"]
        person = record.get("person")
        # Provisional PDFs can be removed once definitive minutes are published.
        source = next(
            (sources[item["id"]] for item in record["sources"]
             if item["id"] in sources
             and sources[item["id"]].get("edition") != "provisional"
             and urlsplit(sources[item["id"]]["url"]).hostname == "www.city.abiko.chiba.jp"),
            sources.get(SOURCE_KEYS.get(kind), sources["term"]),
        )
        question = kind == "question"
        minute = SEPTEMBER_MINUTES.get(record["id"]) if meta["id"] == "2026-09" else None
        url = MINUTES["url"] if question else source["url"]
        if minute:
            schedule, speech = minute
            url = ("https://ssp.kaigiroku.net/tenant/abiko/SpMinuteView.html?tenant_id=391"
                   f"&council_id=1294&schedule_id={schedule}&view_years=2026&minute_id={speech}")
        detail = [f"{meta['name']}、{date}、{number}、{record['status']}。", record["lead"]]
        official = record.get("officialTitle", "")
        if official != record["title"]:
            detail.append(official)
        verified_answer = []
        if question:
            verified_answer.append(f"{date[:4]}年{int(date[5:7])}月{int(date[8:10])}日の一般質問です。{record['lead']}")
            for exchange in record.get("exchanges", []):
                if exchange.get("question"):
                    detail.append(f"{exchange['speaker']}の質問（要旨） {exchange['question']}")
                if exchange.get("answer"):
                    detail.append(f"{exchange['role']}の答弁（要旨） {exchange['answer']}")
                    verified_answer.append(f"{exchange['role']}の答弁の要旨です。{exchange['answer']}")
            if meta["id"] == "2026-09" and record["id"] == "question-11":
                detail.append(KAIZU_RECYCLING)
                verified_answer.append(KAIZU_RECYCLING)
        yield {
            "id": f"abiko-{meta['id']}-{record['id']}",
            "recordId": record["id"],
            "member": members.get(person),
            "date": date,
            "publisher": "city",
            "title": f"{date[5:].replace('-', '/')} {person}議員の会議録" if question and person else f"{number} {record['title']}",
            "url": url,
            "note": "\n".join(detail),
            "verifiedAnswer": verified_answer,
            "keywords": f"{record['title']} {official} {number}",
            "checkedOn": "2026-12-04" if minute else meta["checkedOn"],
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    members = list(member_index())
    member_ids = {member["name"]: member["id"] for member in members}
    sessions = load(DATA / "council-sessions.json")["sessions"]
    records = [record for session in sessions for record in records_for(load(DATA / session), member_ids)]
    generated = {
        "members": members,
        "records": records,
        "references": [MINUTES, DIRECTORY],
    }
    encoded = json.dumps(generated, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if OUTPUT.read_text(encoding="utf-8") != encoded:
            raise SystemExit(f"{OUTPUT.name} is out of date. Run python3 {Path(__file__).name}.")
    else:
        OUTPUT.write_text(encoded, encoding="utf-8")
    print(f"{len(records)} council records, {len(members)} public member names")


if __name__ == "__main__":
    main()
