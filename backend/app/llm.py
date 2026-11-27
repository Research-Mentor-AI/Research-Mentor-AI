"""Direct Gemini REST client; preserves the shared chat_json interface."""
import asyncio
import json
import re
import httpx
from . import config


class LLMError(Exception):
    pass


_client: httpx.AsyncClient | None = None


def _http() -> httpx.AsyncClient:
    global _client
    if _client is None:
        _client = httpx.AsyncClient(timeout=httpx.Timeout(150, connect=15))
    return _client


def parse_json(text: str) -> dict:
    text = (text or '').strip()
    text = re.sub(r'^```(?:json)?\s*|\s*```$', '', text, flags=re.I)
    try:
        value = json.loads(text)
    except ValueError:
        a, b = text.find('{'), text.rfind('}')
        if a < 0 or b <= a:
            raise
        value = json.loads(text[a:b + 1])
    if not isinstance(value, dict):
        raise ValueError('Expected a JSON object')
    return value


async def chat_json(system: str, user: str, *, task: str = '', model: str | None = None,
                    max_tokens: int = 4000, temperature: float = 0.3) -> dict:
    if not config.GEMINI_API_KEY:
        raise LLMError('GEMINI_API_KEY is not set in backend/.env.')
    selected = (model or config.MODEL).removeprefix('models/')
    if not re.fullmatch(r'[A-Za-z0-9._-]+', selected):
        raise LLMError('Invalid Gemini model name in backend/.env.')
    generation = {'maxOutputTokens': min(max_tokens, config.MAX_OUTPUT_TOKENS),
                  'temperature': temperature, 'responseMimeType': 'application/json'}
    if selected.startswith('gemini-3.1-flash-lite'):
        generation['thinkingConfig'] = {'thinkingLevel': 'MINIMAL'}
    body = {'systemInstruction': {'parts': [{'text': system}]},
            'contents': [{'role': 'user', 'parts': [{'text': user}]}],
            'generationConfig': generation}
    url = f'{config.GEMINI_BASE}/models/{selected}:generateContent'
    headers = {'x-goog-api-key': config.GEMINI_API_KEY}
    last = 'unknown error'
    for attempt in range(4):
        try:
            r = await _http().post(url, json=body, headers=headers)
        except httpx.HTTPError as e:
            last = f'network error ({type(e).__name__})'
        else:
            if r.status_code in (401, 403):
                raise LLMError('Gemini rejected the API key or project access. Check Google AI Studio.')
            if r.status_code == 429:
                raise LLMError('Gemini quota or rate limit reached. Check Google AI Studio usage and retry later.')
            if r.status_code == 404:
                raise LLMError('Gemini model not found or unavailable. Check GEMINI_MODEL and GEMINI_FAST_MODEL.')
            if r.status_code in (408, 500, 502, 503, 504):
                last = f'Gemini temporarily unavailable ({r.status_code})'
            elif r.status_code >= 400:
                raise LLMError(f'Gemini rejected the request ({r.status_code}). Check the API key, model and project configuration.')
            else:
                try:
                    data = r.json()
                    if data.get('promptFeedback', {}).get('blockReason'):
                        raise LLMError('Gemini blocked the prompt. Revise the input and retry.')
                    candidate = data['candidates'][0]
                    reason = candidate.get('finishReason')
                    if reason == 'MAX_TOKENS':
                        last = 'the answer exceeded the output token limit'
                        limit = generation['maxOutputTokens']
                        if limit >= config.MAX_OUTPUT_TOKENS:
                            break
                        generation['maxOutputTokens'] = min(limit * 2, config.MAX_OUTPUT_TOKENS)
                        continue
                    if reason and reason != 'STOP':
                        raise LLMError(f'Gemini stopped generation ({reason}). Revise the input and retry.')
                    parts = candidate.get('content', {}).get('parts', [])
                    return parse_json(''.join(p.get('text', '') for p in parts if not p.get('thought')))
                except (ValueError, KeyError, IndexError, TypeError, AttributeError):
                    last = 'the model returned invalid JSON'
                    generation['temperature'] = 0.1
        if attempt < 3:
            await asyncio.sleep(2 * (attempt + 1))
    raise LLMError(f'The AI could not complete this request: {last}. Please try again.')
