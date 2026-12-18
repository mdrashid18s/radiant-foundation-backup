/**
 * Fast English/Roman-to-Hindi (Devanagari) transliteration matching School ERP:
 * 1) 0ms synchronous instant phonetic + common word mapping while typing.
 * 2) Parallel non-blocking refinement via Google InputTools (800ms timeout) on Enter / pause / blur.
 */

const WORD_MAP: Record<string, string> = {
  md: "मो०",
  mohd: "मो०",
  moh: "मो०",
  mohammad: "मोहम्मद",
  mohammed: "मोहम्मद",
  muhammad: "मोहम्मद",
  km: "कु०",
  kumari: "कुमारी",
  shri: "श्री",
  sri: "श्री",
  smt: "श्रीमती",
  dr: "डॉ०",
  mr: "श्री",
  mrs: "श्रीमती",
  miss: "सुश्री",
  ek: "एक",
  do: "दो",
  aur: "और",
  ke: "के",
  ki: "की",
  ka: "का",
  ko: "को",
  se: "से",
  me: "में",
  mein: "में",
  liye: "लिए",
  bacche: "बच्चे",
  bachche: "बच्चे",
  bachon: "बच्चों",
  mahila: "महिला",
  mahilaon: "महिलाओं",
  school: "स्कूल",
  kit: "किट",
  books: "किताबें",
  uniform: "यूनिफॉर्म",
  dawai: "दवाई",
  dawaiyan: "दवाइयाँ",
  mahine: "महीने",
  saal: "साल",
  fees: "फीस",
  rashid: "राशिद",
  ali: "अली",
  khan: "खान",
  sharma: "शर्मा",
  verma: "वर्मा",
  singh: "सिंह",
  kumar: "कुमार",
  yadav: "यादव",
  gupta: "गुप्ता",
};

const CONSONANTS: [string, string][] = [
  ["kya", "क्या"],
  ["chh", "छ"],
  ["shh", "ष"],
  ["kh", "ख"],
  ["gh", "घ"],
  ["ch", "च"],
  ["jh", "झ"],
  ["th", "थ"],
  ["dh", "ध"],
  ["ph", "फ़"],
  ["bh", "भ"],
  ["sh", "श"],
  ["k", "क"],
  ["g", "ग"],
  ["c", "क"],
  ["j", "ज"],
  ["t", "त"],
  ["d", "द"],
  ["n", "न"],
  ["p", "प"],
  ["f", "फ़"],
  ["b", "ब"],
  ["m", "म"],
  ["y", "य"],
  ["r", "र"],
  ["l", "ल"],
  ["v", "व"],
  ["w", "व"],
  ["s", "स"],
  ["h", "ह"],
  ["z", "ज़"],
  ["q", "क़"],
  ["x", "क्स"],
];

const VOWEL_MATRAS: [string, string][] = [
  ["aa", "ा"],
  ["ee", "ी"],
  ["oo", "ू"],
  ["ai", "ै"],
  ["au", "ौ"],
  ["a", ""],
  ["i", "ि"],
  ["u", "ु"],
  ["e", "े"],
  ["o", "ो"],
];

const INITIAL_VOWELS: [string, string][] = [
  ["aa", "आ"],
  ["ee", "ई"],
  ["oo", "ऊ"],
  ["ai", "ऐ"],
  ["au", "औ"],
  ["a", "अ"],
  ["i", "इ"],
  ["u", "उ"],
  ["e", "ए"],
  ["o", "ओ"],
];

function phoneticWord(word: string): string {
  const clean = word.toLowerCase();
  if (!clean) return "";
  if (WORD_MAP[clean]) return WORD_MAP[clean];

  let result = "";
  let i = 0;
  const n = clean.length;

  while (i < n) {
    if (i === 0) {
      let matchedVowel = false;
      for (const [eng, dev] of INITIAL_VOWELS) {
        if (clean.startsWith(eng, i)) {
          result += dev;
          i += eng.length;
          matchedVowel = true;
          break;
        }
      }
      if (matchedVowel) continue;
    }

    let matchedConsonant = false;
    for (const [eng, dev] of CONSONANTS) {
      if (clean.startsWith(eng, i)) {
        i += eng.length;
        matchedConsonant = true;

        let matchedMatra = false;
        for (const [vEng, vMatra] of VOWEL_MATRAS) {
          if (clean.startsWith(vEng, i)) {
            result += dev + vMatra;
            i += vEng.length;
            matchedMatra = true;
            break;
          }
        }

        if (!matchedMatra) {
          result += i < n ? dev + "्" : dev;
        }
        break;
      }
    }

    if (!matchedConsonant) {
      result += clean[i];
      i++;
    }
  }

  return result.replace(/्$/, "");
}

function splitWordToken(token: string): { prefix: string; core: string; suffix: string } {
  const m = token.match(/^([^a-zA-Z]*)([a-zA-Z]+)([^a-zA-Z]*)$/);
  if (!m) return { prefix: "", core: "", suffix: token };
  return { prefix: m[1], core: m[2], suffix: m[3] };
}

async function fetchGoogleTransliteration(token: string): Promise<string | null> {
  try {
    const url = `https://inputtools.google.com/request?text=${encodeURIComponent(token)}&itc=hi-t-i0-und&num=3`;
    const res = await fetch(url, { signal: AbortSignal.timeout(800) });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data[0] === "SUCCESS" && Array.isArray(data[1])) {
      const candidates = data[1][0]?.[1];
      if (Array.isArray(candidates) && candidates.length > 0) {
        return candidates[0] as string;
      }
    }
  } catch {
    // fallback to phonetic
  }
  return null;
}

/** Instant 0ms synchronous transliteration for smooth live typing. */
export function transliterateInstant(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";

  return trimmed
    .split(/\s+/)
    .map((raw) => {
      const { prefix, core, suffix } = splitWordToken(raw);
      if (!core) return raw;
      const lower = core.toLowerCase();
      return prefix + (WORD_MAP[lower] || phoneticWord(lower)) + suffix;
    })
    .join(" ");
}

const TRANSLATION_CACHE = new Map<string, string>();

/**
 * Direct browser-side English -> Hindi semantic translation via MyMemory (CORS *).
 * Used for full English impact descriptions so "medicines" translates to "दवाएँ/दवाइयाँ",
 * not phonetic "मेडिसिन्स". Results are cached in memory for instant repeats.
 */
export async function translateEnglishToHindi(text: string): Promise<string | null> {
  const clean = text.trim();
  if (!clean) return "";

  const cacheKey = clean.toLowerCase();
  const cached = TRANSLATION_CACHE.get(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=en|hi`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;

    const json = await res.json();
    const translated = String(json?.responseData?.translatedText || "").trim();
    if (
      !translated ||
      Number(json?.responseStatus) !== 200 ||
      translated.toUpperCase().includes("MYMEMORY WARNING")
    ) {
      return null;
    }

    const doc = typeof DOMParser !== "undefined"
      ? new DOMParser().parseFromString(translated, "text/html").documentElement.textContent || translated
      : translated;

    TRANSLATION_CACHE.set(cacheKey, doc.trim());
    return doc.trim();
  } catch {
    return null;
  }
}

/** Parallel Google InputTools refinement with instant offline fallback. */
export async function transliterateToHindi(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return "";

  const tokens = trimmed.split(/\s+/);
  const converted = await Promise.all(
    tokens.map(async (raw) => {
      const { prefix, core, suffix } = splitWordToken(raw);
      if (!core) return raw;

      const lower = core.toLowerCase();
      if (WORD_MAP[lower]) {
        return prefix + WORD_MAP[lower] + suffix;
      }

      let remote: string | null = null;
      if (typeof navigator === "undefined" || navigator.onLine) {
        remote = await fetchGoogleTransliteration(core);
      }

      return prefix + (remote || phoneticWord(lower)) + suffix;
    }),
  );

  return converted.join(" ");
}
