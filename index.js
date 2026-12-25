/**
 * Host half of the side index ticker bundle.
 *
 * Exposes one read-only, same-origin JSON route that relays public quote
 * sources, trying the more reliable batch providers first and falling back
 * step by step when a provider fails or does not cover a symbol:
 *   GET /dsh-index-ticker/quotes?secids=1.000001,1.000688,101.GC00Y[&refresh=1]
 *   GET /dsh-index-ticker/turnover[?refresh=1]
 *
 * Source order:
 *   1. Tencent  qt.gtimg.cn           (sh/sz indices & stocks, hf_* global futures/gold)
 *   2. Sina     hq.sinajs.cn          (same symbol coverage, requires Referer)
 *   3. Eastmoney push2 ulist/get      (batch fallback for any secid)
 *   4. Eastmoney push2 stock/get      (single fallback for any secid)
 *
 * Keeping the upstream requests on the host avoids browser CORS and keeps the
 * client free of any dependency beyond the slot and locale services.
 */
export const name = 'dsh-side-index-ticker';
export const inject = ['webServer'];

const ROUTE = '/dsh-index-ticker/quotes';
const TURNOVER_ROUTE = '/dsh-index-ticker/turnover';
const DEFAULT_SECIDS = ['1.000001', '1.000688', '101.GC00Y'];
const TURNOVER_SECIDS = ['1.000001', '0.399001', '0.899050'];
const SECID_RE = /^\d{1,3}\.[A-Za-z0-9]{1,12}$/;
const MAX_SECIDS = 12;
const CACHE_TTL_MS = 10_000;
const FETCH_TIMEOUT_MS = 5_000;
const UPSTREAM_TENCENT = 'https://qt.gtimg.cn/q=';
const UPSTREAM_SINA = 'https://hq.sinajs.cn/list=';
const UPSTREAM_LIST = 'https://push2.eastmoney.com/api/qt/ulist/get';
const UPSTREAM_STOCK = 'https://push2.eastmoney.com/api/qt/stock/get';
const UPSTREAM_HISTORY = 'https://push2his.eastmoney.com/api/qt/stock/kline/get';
const UPSTREAM_TRENDS = 'https://push2his.eastmoney.com/api/qt/stock/trends2/get';
const LIST_FIELDS = 'f2,f3,f4,f5,f6,f12,f13,f14,f15,f16,f17,f18,f124';
const STOCK_FIELDS =
  'f43,f44,f45,f46,f47,f48,f57,f58,f60,f86,f107,f124,f169,f170';
const UPSTREAM_UT = 'bd1d9ddb04089700cf9c27f6f7426281';
const FETCH_ATTEMPTS = 2;
const RETRY_DELAY_MS = 250;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const TURNOVER_PREV_TTL_MS = 10 * 60_000;

/** @type {Map<string, { quotes: any[], fetchedAt: number, expiresAt: number, source?: string, warnings?: string[] }>} */
const cache = new Map();
/** @type {Map<string, { prevTotal: number | null, prevDate: string | null, expiresAt: number }>} */
const turnoverPrevCache = new Map();
/** @type {Map<string, { prevDate: string, points: Array<Array<[string, number]>>, expiresAt: number }>} */
const turnoverTrendsCache = new Map();
/** @type {{ turnover: any, fetchedAt: number, expiresAt: number, source?: string, warnings?: string[] } | null} */
let turnoverCache = null;

function num(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function round4(value) {
  const n = num(value);
  return n === null ? null : Math.round(n * 10000) / 10000;
}

function parseNum(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function errorMessage(error) {
  return error && error.message ? error.message : String(error);
}

/**
 * Map an Eastmoney-style secid (market.code) to the symbol used by
 * Tencent qt.gtimg.cn and Sina hq.sinajs.cn. Returns null when the providers
 * are not known to cover that market; callers then leave it to Eastmoney.
 */
function providerSymbol(secid) {
  const dot = secid.indexOf('.');
  if (dot <= 0) return null;
  const market = secid.slice(0, dot);
  const code = secid.slice(dot + 1);
  if ((market === '1' || market === '0') && /^\d{5,6}$/.test(code)) {
    if (market === '1') return `sh${code}`;
    // Beijing Stock Exchange securities live on Eastmoney market 0 with
    // 4xxxxx / 8xxxxx / 9xxxxx codes; Tencent addresses them as bj<code>.
    if (/^[489]/.test(code)) return `bj${code}`;
    return `sz${code}`;
  }
  if (market === '101') {
    const match = /^([A-Za-z]{1,6})00Y$/i.exec(code);
    if (match) return `hf_${match[1].toUpperCase()}`;
  }
  return null;
}

function epochFromBeijing(year, month, day, hour, minute, second) {
  const values = [year, month, day, hour, minute, second];
  if (!values.every((value) => Number.isFinite(value))) return null;
  return Math.floor(Date.UTC(year, month - 1, day, hour - 8, minute, second) / 1000);
}

function parseCompactTime(value) {
  const match = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(String(value ?? ''));
  if (!match) return null;
  return epochFromBeijing(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6]),
  );
}

function parseDateTime(dateValue, timeValue) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateValue ?? '').trim());
  const timeMatch = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(String(timeValue ?? '').trim());
  if (!dateMatch || !timeMatch) return null;
  return epochFromBeijing(
    Number(dateMatch[1]),
    Number(dateMatch[2]),
    Number(dateMatch[3]),
    Number(timeMatch[1]),
    Number(timeMatch[2]),
    Number(timeMatch[3]),
  );
}

function makeQuote(secid, fields) {
  const dot = secid.indexOf('.');
  const market = secid.slice(0, dot);
  const code = secid.slice(dot + 1);
  return {
    secid,
    code,
    market,
    name: fields.name || code,
    price: fields.price,
    pct: round4(fields.pct),
    change: round4(fields.change),
    volume: num(fields.volume),
    amount: num(fields.amount),
    high: num(fields.high),
    low: num(fields.low),
    open: num(fields.open),
    prevClose: num(fields.prevClose),
    time: num(fields.time),
  };
}

function parseTencentQuote(secid, body) {
  if (!body) return null;
  if (body.includes('~')) {
    const parts = body.split('~');
    if (parts.length < 35) return null;
    const price = parseNum(parts[3]);
    if (price === null) return null;
    const prevClose = parseNum(parts[4]);
    const change = parseNum(parts[31]);
    let pct = parseNum(parts[32]);
    if (pct === null && prevClose) pct = ((price - prevClose) / prevClose) * 100;
    return makeQuote(secid, {
      name: parts[1],
      price,
      pct,
      change: change ?? (prevClose === null ? null : price - prevClose),
      volume: parseNum(parts[36]) ?? parseNum(parts[6]),
      // Tencent reports index turnover in 万元; normalize to yuan so all
      // providers expose amount in the same unit.
      amount: (() => {
        const wan = parseNum(parts[37]);
        return wan === null ? null : wan * 10000;
      })(),
      high: parseNum(parts[33]),
      low: parseNum(parts[34]),
      open: parseNum(parts[5]),
      prevClose,
      time: parseCompactTime(parts[30]),
    });
  }

  const fields = body.split(',');
  if (fields.length < 14) return null;
  const price = parseNum(fields[0]);
  if (price === null) return null;
  const prevClose = parseNum(fields[7]);
  const change = prevClose === null ? null : price - prevClose;
  let pct = parseNum(fields[1]);
  if (pct === null && prevClose) pct = (change / prevClose) * 100;
  return makeQuote(secid, {
    name: fields[13],
    price,
    pct,
    change,
    high: parseNum(fields[4]),
    low: parseNum(fields[5]),
    open: parseNum(fields[8]),
    prevClose,
    time: parseDateTime(fields[12], fields[6]),
  });
}

function parseSinaQuote(secid, body) {
  if (!body) return null;
  const fields = body.split(',');
  if (secid.startsWith('101.')) {
    if (fields.length < 14) return null;
    const price = parseNum(fields[0]);
    if (price === null) return null;
    const prevClose = parseNum(fields[7]);
    const change = prevClose === null ? null : price - prevClose;
    const pct = prevClose ? (change / prevClose) * 100 : null;
    return makeQuote(secid, {
      name: fields[13],
      price,
      pct,
      change,
      high: parseNum(fields[4]),
      low: parseNum(fields[5]),
      open: parseNum(fields[8]),
      prevClose,
      time: parseDateTime(fields[12], fields[6]),
    });
  }

  if (fields.length < 32) return null;
  const price = parseNum(fields[3]);
  if (price === null) return null;
  const prevClose = parseNum(fields[2]);
  const change = prevClose === null ? null : price - prevClose;
  const pct = prevClose ? (change / prevClose) * 100 : null;
  return makeQuote(secid, {
    name: fields[0],
    price,
    pct,
    change,
    volume: parseNum(fields[8]),
    amount: parseNum(fields[9]),
    high: parseNum(fields[4]),
    low: parseNum(fields[5]),
    open: parseNum(fields[1]),
    prevClose,
    time: parseDateTime(fields[30], fields[31]),
  });
}

function sameOrigin(req) {
  const host = req.headers?.host;
  if (!host) return true;
  const origin = req.headers?.origin;
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const referer = req.headers?.referer;
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  });
  res.end(text);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function decodeGbk(buffer) {
  try {
    return new TextDecoder('gbk').decode(buffer);
  } catch {
    return new TextDecoder().decode(buffer);
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Referer: 'https://quote.eastmoney.com/',
      Accept: 'application/json, text/plain, */*',
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`upstream HTTP ${response.status}`);
  const json = await response.json();
  if (!json || typeof json !== 'object') {
    throw new Error('upstream returned no quote data');
  }
  return json;
}

async function fetchGbkText(url, headers) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: '*/*',
      ...headers,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`upstream HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  return decodeGbk(buffer);
}

async function withRetry(fn) {
  let lastError;
  for (let attempt = 0; attempt < FETCH_ATTEMPTS; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt + 1 < FETCH_ATTEMPTS) await sleep(RETRY_DELAY_MS);
    }
  }
  throw lastError;
}

function mappedPairs(secids) {
  const pairs = [];
  for (const secid of secids) {
    const symbol = providerSymbol(secid);
    if (symbol) pairs.push([secid, symbol]);
  }
  return pairs;
}

async function fetchTencentQuotes(secids) {
  const pairs = mappedPairs(secids);
  if (pairs.length === 0) return new Map();
  const url = `${UPSTREAM_TENCENT}${pairs.map((pair) => pair[1]).join(',')}`;
  const text = await fetchGbkText(url, { Referer: 'https://gu.qq.com/' });
  const bodies = new Map();
  const pattern = /v_([A-Za-z0-9_]+)="([^"]*)"/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    bodies.set(match[1], match[2]);
  }
  const quotes = new Map();
  for (const [secid, symbol] of pairs) {
    const body = bodies.get(symbol);
    if (!body) continue;
    const quote = parseTencentQuote(secid, body);
    if (quote) quotes.set(secid, quote);
  }
  if (quotes.size === 0) throw new Error('Tencent returned no usable quotes');
  return quotes;
}

async function fetchSinaQuotes(secids) {
  const pairs = mappedPairs(secids);
  if (pairs.length === 0) return new Map();
  const url = `${UPSTREAM_SINA}${pairs.map((pair) => pair[1]).join(',')}`;
  const text = await fetchGbkText(url, { Referer: 'https://finance.sina.com.cn/' });
  const bodies = new Map();
  const pattern = /hq_str_([A-Za-z0-9_]+)="([^"]*)"/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    bodies.set(match[1], match[2]);
  }
  const quotes = new Map();
  for (const [secid, symbol] of pairs) {
    const body = bodies.get(symbol);
    if (!body) continue;
    const quote = parseSinaQuote(secid, body);
    if (quote) quotes.set(secid, quote);
  }
  if (quotes.size === 0) throw new Error('Sina returned no usable quotes');
  return quotes;
}

function parseQuote(secid, data) {
  if (!data || typeof data !== 'object') return null;
  const price = parseNum(data.f43);
  if (price === null) return null;
  const [secMarket, secCode] = secid.split('.');
  const code = data.f57 == null ? secCode : String(data.f57);
  const market = data.f107 == null || data.f107 === '' ? secMarket : String(data.f107);
  return {
    secid,
    code,
    market,
    name: typeof data.f58 === 'string' ? data.f58 : code,
    price,
    pct: parseNum(data.f170),
    change: parseNum(data.f169),
    volume: parseNum(data.f47),
    amount: parseNum(data.f48),
    high: parseNum(data.f44),
    low: parseNum(data.f45),
    open: parseNum(data.f46),
    prevClose: parseNum(data.f60),
    time: parseNum(data.f86),
  };
}

function parseListItem(item) {
  if (!item || typeof item !== 'object') return null;
  const code = item.f12 == null ? '' : String(item.f12).trim();
  const market = item.f13 == null ? '' : String(item.f13).trim();
  if (!code || !market) return null;
  const price = parseNum(item.f2);
  if (price === null) return null;
  const secid = `${market}.${code}`;
  return {
    secid,
    code,
    market,
    name: typeof item.f14 === 'string' ? item.f14 : code,
    price,
    pct: parseNum(item.f3),
    change: parseNum(item.f4),
    volume: parseNum(item.f5),
    amount: parseNum(item.f6),
    high: parseNum(item.f15),
    low: parseNum(item.f16),
    open: parseNum(item.f17),
    prevClose: parseNum(item.f18),
    time: parseNum(item.f124),
  };
}

async function fetchListQuotes(secids) {
  const url = new URL(UPSTREAM_LIST);
  url.searchParams.set('pn', '1');
  url.searchParams.set('pz', String(Math.max(20, secids.length)));
  url.searchParams.set('po', '1');
  url.searchParams.set('np', '1');
  url.searchParams.set('fltt', '2');
  url.searchParams.set('invt', '2');
  url.searchParams.set('secids', secids.join(','));
  url.searchParams.set('fields', LIST_FIELDS);
  url.searchParams.set('ut', UPSTREAM_UT);

  return withRetry(async () => {
    const json = await fetchJson(url);
    if (json.rc === 100) {
      return secids.map((secid) => ({ secid, missing: true }));
    }
    if (json.rc !== 0) throw new Error(`upstream rc ${json.rc}`);
    const diff = json.data && Array.isArray(json.data.diff) ? json.data.diff : [];
    const bySecid = new Map();
    for (const raw of diff) {
      const quote = parseListItem(raw);
      if (!quote || !secids.includes(quote.secid) || bySecid.has(quote.secid)) continue;
      bySecid.set(quote.secid, quote);
    }
    return secids.map((secid) => bySecid.get(secid) || { secid, missing: true });
  });
}

async function fetchOne(secid) {
  const url = new URL(UPSTREAM_STOCK);
  url.searchParams.set('fltt', '2');
  url.searchParams.set('invt', '2');
  url.searchParams.set('secid', secid);
  url.searchParams.set('fields', STOCK_FIELDS);
  url.searchParams.set('ut', UPSTREAM_UT);

  return withRetry(async () => {
    const json = await fetchJson(url);
    if (json.rc === 100) return null;
    if (json.rc !== 0) throw new Error(`upstream rc ${json.rc}`);
    if (json.data === null || json.data === undefined) return null;
    if (typeof json.data !== 'object') throw new Error('upstream returned no quote data');
    return parseQuote(secid, json.data);
  });
}

async function fetchQuotes(secids) {
  const collected = new Map();
  const usedSources = [];
  const warnings = [];
  let responded = false;

  const merge = (source, quotes) => {
    let added = 0;
    for (const [secid, quote] of quotes) {
      if (!collected.has(secid)) {
        collected.set(secid, quote);
        added += 1;
      }
    }
    if (added > 0 && !usedSources.includes(source)) usedSources.push(source);
  };
  const remaining = () => secids.filter((secid) => !collected.has(secid));

  // 1) Tencent: primary source (fast, batch, covers A-shares and hf_* global futures).
  let left = remaining();
  if (left.some((secid) => providerSymbol(secid))) {
    try {
      const quotes = await fetchTencentQuotes(left);
      responded = true;
      merge('tencent', quotes);
    } catch (error) {
      warnings.push(`tencent: ${errorMessage(error)}`);
      console.warn('[dsh-side-index-ticker] Tencent quotes unavailable:', errorMessage(error));
    }
  }

  // 2) Sina: secondary source with the same symbol coverage.
  left = remaining();
  if (left.some((secid) => providerSymbol(secid))) {
    try {
      const quotes = await fetchSinaQuotes(left);
      responded = true;
      merge('sina', quotes);
    } catch (error) {
      warnings.push(`sina: ${errorMessage(error)}`);
      console.warn('[dsh-side-index-ticker] Sina quotes unavailable:', errorMessage(error));
    }
  }

  // 3) Eastmoney batch endpoint for whatever is still missing.
  left = remaining();
  if (left.length > 0) {
    try {
      const list = await fetchListQuotes(left);
      responded = true;
      const quotes = new Map();
      for (const entry of list) {
        if (entry && !entry.missing && entry.secid) quotes.set(entry.secid, entry);
      }
      merge('eastmoney-list', quotes);
    } catch (error) {
      warnings.push(`eastmoney-list: ${errorMessage(error)}`);
      console.warn('[dsh-side-index-ticker] Eastmoney batch quotes unavailable:', errorMessage(error));
    }
  }

  // 4) Eastmoney single endpoint as the final fallback.
  left = remaining();
  if (left.length > 0) {
    const settled = await Promise.allSettled(left.map((secid) => fetchOne(secid)));
    const quotes = new Map();
    for (const entry of settled) {
      if (entry.status === 'fulfilled' && entry.value) {
        quotes.set(entry.value.secid, entry.value);
      }
    }
    const failures = settled.filter((entry) => entry.status === 'rejected');
    if (settled.length > failures.length) responded = true;
    if (quotes.size > 0) merge('eastmoney-stock', quotes);
    if (failures.length > 0) {
      const message = errorMessage(failures[0].reason);
      warnings.push(`eastmoney-stock: ${message}`);
      console.warn('[dsh-side-index-ticker] Eastmoney single quotes partially unavailable:', message);
    }
  }

  const quotes = secids.map((secid) => collected.get(secid) || { secid, missing: true });
  const gotAny = quotes.some((quote) => !quote.missing);
  if (!gotAny && warnings.length > 0 && !responded) {
    throw new Error(warnings.join('; '));
  }
  return {
    quotes,
    fetchedAt: Date.now(),
    source: usedSources.join('+') || 'none',
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}


function beijingDateKey(unixSeconds) {
  if (!Number.isFinite(unixSeconds)) return '';
  const d = new Date((unixSeconds + 8 * 3600) * 1000);
  return d.toISOString().slice(0, 10);
}

function beijingTimeKey(unixSeconds) {
  if (!Number.isFinite(unixSeconds)) return '';
  const d = new Date((unixSeconds + 8 * 3600) * 1000);
  return d.toISOString().slice(11, 16);
}

async function fetchKlineRows(secid) {
  const url = new URL(UPSTREAM_HISTORY);
  url.searchParams.set('secid', secid);
  url.searchParams.set('klt', '101');
  url.searchParams.set('fqt', '1');
  url.searchParams.set('lmt', '3');
  url.searchParams.set('end', '20500101');
  url.searchParams.set('fields1', 'f1,f2,f3,f4,f5,f6');
  url.searchParams.set('fields2', 'f51,f52,f53,f54,f55,f56,f57');
  url.searchParams.set('ut', UPSTREAM_UT);
  const json = await fetchJson(url);
  if (json.rc === 100) return [];
  if (json.rc !== 0) throw new Error(`upstream rc ${json.rc}`);
  return json.data && Array.isArray(json.data.klines) ? json.data.klines : [];
}

async function fetchPreviousTurnover(dateKey) {
  if (!dateKey) return { prevTotal: null, prevDate: null };
  const cached = turnoverPrevCache.get(dateKey);
  if (cached && Date.now() < cached.expiresAt) return cached;

  const rowsPerSecid = await Promise.all(TURNOVER_SECIDS.map((secid) => fetchKlineRows(secid)));
  let total = 0;
  let prevDate = null;
  for (const rows of rowsPerSecid) {
    let chosen = null;
    for (const row of rows) {
      const parts = String(row).split(',');
      if (parts.length < 7) continue;
      const date = parts[0];
      const amount = parseNum(parts[6]);
      if (!date || date >= dateKey || amount === null) continue;
      if (!chosen || date > chosen.date) chosen = { date, amount };
    }
    if (!chosen) throw new Error('previous turnover unavailable');
    total += chosen.amount;
    if (!prevDate || chosen.date > prevDate) prevDate = chosen.date;
  }
  const result = {
    prevTotal: Math.round(total * 100) / 100,
    prevDate,
    expiresAt: Date.now() + TURNOVER_PREV_TTL_MS,
  };
  turnoverPrevCache.set(dateKey, result);
  if (turnoverPrevCache.size > 8) turnoverPrevCache.delete(turnoverPrevCache.keys().next().value);
  return result;
}

async function fetchTrendRows(secid) {
  const url = new URL(UPSTREAM_TRENDS);
  url.searchParams.set('secid', secid);
  url.searchParams.set('fields1', 'f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13');
  url.searchParams.set('fields2', 'f51,f56,f57');
  url.searchParams.set('ndays', '2');
  url.searchParams.set('iscr', '0');
  url.searchParams.set('ut', UPSTREAM_UT);
  const json = await fetchJson(url);
  if (json.rc === 100) return [];
  if (json.rc !== 0) throw new Error(`upstream rc ${json.rc}`);
  return json.data && Array.isArray(json.data.trends) ? json.data.trends : [];
}

function trendPointsForPreviousDate(rows, dateKey) {
  let prevDate = null;
  for (const row of rows) {
    const date = String(row).slice(0, 10);
    if (date && date < dateKey && (!prevDate || date > prevDate)) prevDate = date;
  }
  if (!prevDate) return { prevDate: null, points: [] };
  const points = [];
  for (const row of rows) {
    const parts = String(row).split(',');
    if (parts.length < 3 || parts[0].slice(0, 10) !== prevDate) continue;
    const hm = parts[0].slice(11, 16);
    const amount = parseNum(parts[2]);
    if (hm && amount !== null) points.push([hm, amount]);
  }
  points.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { prevDate, points };
}

async function fetchPreviousSameTime(dateKey, hhmm) {
  if (!dateKey || !hhmm) return { prevSameTotal: null, prevDate: null };
  let cached = turnoverTrendsCache.get(dateKey);
  if (!cached || Date.now() >= cached.expiresAt) {
    const rowsPerSecid = await Promise.all(TURNOVER_SECIDS.map((secid) => fetchTrendRows(secid)));
    const parsed = rowsPerSecid.map((rows) => trendPointsForPreviousDate(rows, dateKey));
    const prevDate = parsed[0].prevDate;
    if (!prevDate || parsed.some((entry) => entry.prevDate !== prevDate || entry.points.length === 0)) {
      throw new Error('previous intraday turnover unavailable');
    }
    cached = {
      prevDate,
      points: parsed.map((entry) => entry.points),
      expiresAt: Date.now() + TURNOVER_PREV_TTL_MS,
    };
    turnoverTrendsCache.set(dateKey, cached);
    if (turnoverTrendsCache.size > 8) {
      turnoverTrendsCache.delete(turnoverTrendsCache.keys().next().value);
    }
  }
  let prevSameTotal = 0;
  for (const points of cached.points) {
    for (const [hm, amount] of points) {
      if (hm > hhmm) break;
      prevSameTotal += amount;
    }
  }
  return { prevSameTotal: Math.round(prevSameTotal * 100) / 100, prevDate: cached.prevDate };
}

async function fetchTurnoverData() {
  const payload = await fetchQuotes(TURNOVER_SECIDS);
  const bySecid = new Map();
  for (const quote of payload.quotes) {
    if (quote && !quote.missing) bySecid.set(quote.secid, quote);
  }
  const sh = bySecid.get('1.000001');
  const sz = bySecid.get('0.399001');
  const bj = bySecid.get('0.899050');
  if (!sh || !sz || !bj) throw new Error('turnover quotes incomplete');
  const shAmount = num(sh.amount);
  const szAmount = num(sz.amount);
  const bjAmount = num(bj.amount);
  if (shAmount === null || szAmount === null || bjAmount === null) {
    throw new Error('turnover amount missing');
  }
  const total = shAmount + szAmount + bjAmount;
  const time = num(sh.time) ?? num(sz.time) ?? num(bj.time);
  const dateKey = beijingDateKey(time);
  const timeKey = beijingTimeKey(time);
  const warnings = Array.isArray(payload.warnings) ? payload.warnings.slice() : [];
  let prevTotal = null;
  let prevSameTotal = null;
  let prevDate = null;
  const [prevResult, prevSameResult] = await Promise.allSettled([
    fetchPreviousTurnover(dateKey),
    fetchPreviousSameTime(dateKey, timeKey),
  ]);
  if (prevResult.status === 'fulfilled') {
    prevTotal = prevResult.value.prevTotal;
    prevDate = prevResult.value.prevDate;
  } else {
    warnings.push(`previous turnover: ${errorMessage(prevResult.reason)}`);
  }
  if (prevSameResult.status === 'fulfilled') {
    prevSameTotal = prevSameResult.value.prevSameTotal;
    if (prevDate === null) prevDate = prevSameResult.value.prevDate;
  } else {
    warnings.push(`previous intraday turnover: ${errorMessage(prevSameResult.reason)}`);
  }
  return {
    quotes: payload.quotes,
    fetchedAt: payload.fetchedAt,
    source: payload.source,
    warnings,
    turnover: {
      total: Math.round(total * 100) / 100,
      sh: Math.round(shAmount * 100) / 100,
      sz: Math.round(szAmount * 100) / 100,
      bj: Math.round(bjAmount * 100) / 100,
      prevTotal: prevTotal === null ? null : Math.round(prevTotal * 100) / 100,
      prevSameTotal: prevSameTotal === null ? null : Math.round(prevSameTotal * 100) / 100,
      prevDate,
      time: time ?? null,
      timeKey: timeKey || null,
      date: dateKey,
    },
  };
}

async function handleTurnover(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'method not allowed' });
    return;
  }
  if (!sameOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'cross-origin request rejected' });
    return;
  }
  let url;
  try {
    url = new URL(req.url ?? '/', 'http://localhost');
  } catch {
    sendJson(res, 400, { ok: false, error: 'bad request URL' });
    return;
  }
  const force = url.searchParams.get('refresh') === '1';
  const cached = turnoverCache;
  try {
    let payload;
    if (!force && cached && Date.now() < cached.expiresAt) {
      payload = cached;
    } else {
      payload = await fetchTurnoverData();
      payload.expiresAt = Date.now() + CACHE_TTL_MS;
      turnoverCache = payload;
    }
    sendJson(res, 200, {
      ok: true,
      stale: Boolean(payload.expiresAt <= Date.now()),
      turnover: payload.turnover,
      quotes: payload.quotes,
      fetchedAt: payload.fetchedAt,
      source: payload.source || 'tencent',
      ...(payload.warnings && payload.warnings.length > 0 ? { warnings: payload.warnings } : {}),
    });
  } catch (error) {
    const message = errorMessage(error);
    console.error('[dsh-side-index-ticker] turnover fetch failed:', message);
    if (cached) {
      sendJson(res, 200, {
        ok: true,
        stale: true,
        turnover: cached.turnover,
        quotes: cached.quotes,
        fetchedAt: cached.fetchedAt,
        source: cached.source || 'tencent',
        error: message,
      });
    } else {
      sendJson(res, 502, { ok: false, error: message });
    }
  }
}

async function handle(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'method not allowed' });
    return;
  }
  if (!sameOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'cross-origin request rejected' });
    return;
  }

  let url;
  try {
    url = new URL(req.url ?? '/', 'http://localhost');
  } catch {
    sendJson(res, 400, { ok: false, error: 'bad request URL' });
    return;
  }

  const raw = url.searchParams.get('secids') ?? '';
  let secids = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (secids.length === 0) secids = DEFAULT_SECIDS.slice();
  if (secids.length > MAX_SECIDS) {
    sendJson(res, 400, { ok: false, error: `at most ${MAX_SECIDS} secids are allowed` });
    return;
  }
  if (!secids.every((s) => SECID_RE.test(s))) {
    sendJson(res, 400, { ok: false, error: 'secids must look like market.code, e.g. 1.000001 or 101.GC00Y' });
    return;
  }

  const key = secids.join(',');
  const force = url.searchParams.get('refresh') === '1';
  const cached = cache.get(key);
  try {
    let payload;
    if (!force && cached && Date.now() < cached.expiresAt) {
      payload = cached;
    } else {
      payload = await fetchQuotes(secids);
      const hasMissing = Array.isArray(payload.quotes) && payload.quotes.some((quote) => quote && quote.missing);
      payload.expiresAt = Date.now() + (hasMissing ? 1_000 : CACHE_TTL_MS);
      cache.set(key, payload);
      if (cache.size > 24) {
        const now = Date.now();
        for (const [k, v] of cache) {
          if (v.expiresAt <= now) cache.delete(k);
        }
        while (cache.size > 24) cache.delete(cache.keys().next().value);
      }
    }
    sendJson(res, 200, {
      ok: true,
      stale: Boolean(payload.expiresAt <= Date.now()),
      quotes: payload.quotes,
      fetchedAt: payload.fetchedAt,
      source: payload.source || 'eastmoney-stock',
      ...(payload.warnings ? { warnings: payload.warnings } : {}),
    });
  } catch (error) {
    const message = errorMessage(error);
    console.error('[dsh-side-index-ticker] quote fetch failed:', message);
    if (cached) {
      sendJson(res, 200, {
        ok: true,
        stale: true,
        quotes: cached.quotes,
        fetchedAt: cached.fetchedAt,
        source: cached.source || 'eastmoney-stock',
        error: message,
      });
    } else {
      sendJson(res, 502, { ok: false, error: message });
    }
  }
}

export function apply(ctx) {
  const webServer = ctx.get('webServer');
  if (!webServer || typeof webServer.register !== 'function') return;
  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        auth: 'required',
        path: ROUTE,
        handler: handle,
      }),
    'dsh-side-index-ticker: quotes route',
  );
  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        auth: 'required',
        path: TURNOVER_ROUTE,
        handler: handleTurnover,
      }),
    'dsh-side-index-ticker: turnover route',
  );
}
