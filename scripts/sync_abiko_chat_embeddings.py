#!/usr/bin/env python3
"""Refresh the small multilingual search index of reviewed source topics."""

import base64
import json
import math
import os
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen


DATA = Path(__file__).resolve().parents[1] / 'assets/data'
MODEL = '@cf/baai/bge-m3'
DIMENSIONS = 1024


def describe(topic):
    terms = ', '.join(dict.fromkeys(topic['keywords'] + topic.get('hints', [])))
    notes = '\n'.join(f'{source["title"]} {source["note"]}' for source in topic['sources'])
    return f'{topic["label"]}\n{terms}\n{notes}'


def encode(vector):
    norm = math.sqrt(sum(value * value for value in vector))
    if len(vector) != DIMENSIONS or not math.isfinite(norm) or not norm:
        raise ValueError('Unexpected embedding')
    unit = [value / norm for value in vector]
    scale = max(map(abs, unit)) / 127
    bits = bytes(round(value / scale) % 256 for value in unit)
    return [round(scale, 9), base64.b64encode(bits).decode('ascii')]


def main():
    account = os.environ.get('CLOUDFLARE_ACCOUNT_ID', '')
    token = os.environ.get('CLOUDFLARE_API_TOKEN')
    if not re.fullmatch(r'[a-f0-9]{32}', account) or not token:
        raise SystemExit('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the environment.')
    topics = json.loads((DATA / 'abiko-chat-sources.json').read_text())['topics']
    payload = json.dumps({'text': [describe(topic) for topic in topics]}, ensure_ascii=False).encode()
    request = Request(f'https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{MODEL}', data=payload,
                      headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'})
    try:
        with urlopen(request, timeout=45) as response:
            result = json.load(response)
    except HTTPError as error:
        raise SystemExit(f'Embedding service returned HTTP {error.code}. Keep the existing index.') from None
    vectors = result.get('result', {}).get('data', [])
    if not result.get('success') or len(vectors) != len(topics):
        raise SystemExit('The embedding response was incomplete. Keep the existing index.')
    encoded = {topic['id']: encode(vector) for topic, vector in zip(topics, vectors, strict=True)}
    target = DATA / 'abiko-chat-topic-vectors.json'
    target.write_text(json.dumps({'model': MODEL, 'dimensions': DIMENSIONS, 'topics': encoded}, separators=(',', ':')) + '\n')
    print(f'Prepared {len(encoded)} topic vectors.')


if __name__ == '__main__':
    main()
