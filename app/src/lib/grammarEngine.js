// In-House English Grammar AI Engine for Belajar Bareng by Kavio Academy
// Pure JS (zero DOM dependencies) — analyzes sentence context around ___BLANK___

export const IRREGULAR_VERBS = [
  ['be', 'was', 'been'],
  ['be', 'were', 'been'],
  ['am', 'was', 'been'],
  ['is', 'was', 'been'],
  ['are', 'were', 'been'],
  ['arise', 'arose', 'arisen'],
  ['awake', 'awoke', 'awoken'],
  ['bear', 'bore', 'borne'],
  ['beat', 'beat', 'beaten'],
  ['become', 'became', 'become'],
  ['begin', 'began', 'begun'],
  ['bend', 'bent', 'bent'],
  ['bet', 'bet', 'bet'],
  ['bind', 'bound', 'bound'],
  ['bite', 'bit', 'bitten'],
  ['bleed', 'bled', 'bled'],
  ['blow', 'blew', 'blown'],
  ['break', 'broke', 'broken'],
  ['breed', 'bred', 'bred'],
  ['bring', 'brought', 'brought'],
  ['build', 'built', 'built'],
  ['burn', 'burnt', 'burnt'],
  ['burst', 'burst', 'burst'],
  ['buy', 'bought', 'bought'],
  ['catch', 'caught', 'caught'],
  ['choose', 'chose', 'chosen'],
  ['cling', 'clung', 'clung'],
  ['come', 'came', 'come'],
  ['cost', 'cost', 'cost'],
  ['creep', 'crept', 'crept'],
  ['cut', 'cut', 'cut'],
  ['deal', 'dealt', 'dealt'],
  ['dig', 'dug', 'dug'],
  ['do', 'did', 'done'],
  ['draw', 'drew', 'drawn'],
  ['dream', 'dreamt', 'dreamt'],
  ['drink', 'drank', 'drunk'],
  ['drive', 'drove', 'driven'],
  ['eat', 'ate', 'eaten'],
  ['fall', 'fell', 'fallen'],
  ['feed', 'fed', 'fed'],
  ['feel', 'felt', 'felt'],
  ['fight', 'fought', 'fought'],
  ['find', 'found', 'found'],
  ['flee', 'fled', 'fled'],
  ['fly', 'flew', 'flown'],
  ['forbid', 'forbade', 'forbidden'],
  ['forget', 'forgot', 'forgotten'],
  ['forgive', 'forgave', 'forgiven'],
  ['freeze', 'froze', 'frozen'],
  ['get', 'got', 'gotten'],
  ['get', 'got', 'got'],
  ['give', 'gave', 'given'],
  ['go', 'went', 'gone'],
  ['grind', 'ground', 'ground'],
  ['grow', 'grew', 'grown'],
  ['hang', 'hung', 'hung'],
  ['have', 'had', 'had'],
  ['hear', 'heard', 'heard'],
  ['hide', 'hid', 'hidden'],
  ['hit', 'hit', 'hit'],
  ['hold', 'held', 'held'],
  ['hurt', 'hurt', 'hurt'],
  ['keep', 'kept', 'kept'],
  ['kneel', 'knelt', 'knelt'],
  ['know', 'knew', 'known'],
  ['lay', 'laid', 'laid'],
  ['lead', 'led', 'led'],
  ['lean', 'leant', 'leant'],
  ['leap', 'leapt', 'leapt'],
  ['learn', 'learnt', 'learnt'],
  ['leave', 'left', 'left'],
  ['lend', 'lent', 'lent'],
  ['let', 'let', 'let'],
  ['lie', 'lay', 'lain'],
  ['light', 'lit', 'lit'],
  ['lose', 'lost', 'lost'],
  ['make', 'made', 'made'],
  ['mean', 'meant', 'meant'],
  ['meet', 'met', 'met'],
  ['pay', 'paid', 'paid'],
  ['put', 'put', 'put'],
  ['quit', 'quit', 'quit'],
  ['read', 'read', 'read'],
  ['ride', 'rode', 'ridden'],
  ['ring', 'rang', 'rung'],
  ['rise', 'rose', 'risen'],
  ['run', 'ran', 'run'],
  ['say', 'said', 'said'],
  ['see', 'saw', 'seen'],
  ['seek', 'sought', 'sought'],
  ['sell', 'sold', 'sold'],
  ['send', 'sent', 'sent'],
  ['set', 'set', 'set'],
  ['shake', 'shook', 'shaken'],
  ['shine', 'shone', 'shone'],
  ['shoot', 'shot', 'shot'],
  ['show', 'showed', 'shown'],
  ['shrink', 'shrank', 'shrunk'],
  ['shut', 'shut', 'shut'],
  ['sing', 'sang', 'sung'],
  ['sink', 'sank', 'sunk'],
  ['sit', 'sat', 'sat'],
  ['sleep', 'slept', 'slept'],
  ['slide', 'slid', 'slid'],
  ['speak', 'spoke', 'spoken'],
  ['spend', 'spent', 'spent'],
  ['spin', 'spun', 'spun'],
  ['split', 'split', 'split'],
  ['spread', 'spread', 'spread'],
  ['stand', 'stood', 'stood'],
  ['steal', 'stole', 'stolen'],
  ['stick', 'stuck', 'stuck'],
  ['sting', 'stung', 'stung'],
  ['strike', 'struck', 'struck'],
  ['swear', 'swore', 'sworn'],
  ['sweep', 'swept', 'swept'],
  ['swim', 'swam', 'swum'],
  ['swing', 'swung', 'swung'],
  ['take', 'took', 'taken'],
  ['teach', 'taught', 'taught'],
  ['tear', 'tore', 'torn'],
  ['tell', 'told', 'told'],
  ['think', 'thought', 'thought'],
  ['throw', 'threw', 'thrown'],
  ['understand', 'understood', 'understood'],
  ['wake', 'woke', 'woken'],
  ['wear', 'wore', 'worn'],
  ['weep', 'wept', 'wept'],
  ['win', 'won', 'won'],
  ['wind', 'wound', 'wound'],
  ['write', 'wrote', 'written'],
];

const V1_SET = new Set();
const V2_SET = new Set();
const V3_SET = new Set();
const V1_TO_V2 = new Map();
const V1_TO_V3 = new Map();
const ANY_TO_V1 = new Map();
for (const [v1, v2, v3] of IRREGULAR_VERBS) {
  V1_SET.add(v1);
  V2_SET.add(v2);
  V3_SET.add(v3);
  if (!V1_TO_V2.has(v1)) V1_TO_V2.set(v1, v2);
  if (!V1_TO_V3.has(v1)) V1_TO_V3.set(v1, v3);
  if (!ANY_TO_V1.has(v1)) ANY_TO_V1.set(v1, v1);
  if (!ANY_TO_V1.has(v2)) ANY_TO_V1.set(v2, v1);
  if (!ANY_TO_V1.has(v3)) ANY_TO_V1.set(v3, v1);
}

const COMMON_V1_VERBS = new Set([
  'study', 'play', 'work', 'walk', 'talk', 'watch', 'clean', 'cook', 'wash',
  'help', 'like', 'love', 'hate', 'want', 'need', 'use', 'open', 'close',
  'start', 'stop', 'live', 'visit', 'travel', 'finish', 'wait', 'call',
  'ask', 'answer', 'listen', 'look', 'try', 'move', 'stay', 'arrive',
  'return', 'pass', 'fail', 'check', 'create', 'design', 'explain', 'learn',
  'practice', 'enjoy', 'remember', 'believe', 'hope', 'plan', 'fix', 'smile',
  'cry', 'laugh', 'dance', 'jump', 'climb', 'carry', 'push', 'pull', 'wash',
  'brush', 'finish', 'invite', 'share', 'join', 'follow', 'prepare', 'decide',
  'agree', 'appear', 'change', 'complete', 'continue', 'cook', 'cover',
  'deliver', 'describe', 'develop', 'discuss', 'enter', 'expect', 'explain',
  'follow', 'happen', 'include', 'increase', 'introduce', 'manage', 'mention',
  'notice', 'offer', 'order', 'perform', 'pick', 'prefer', 'produce',
  'protect', 'provide', 'reach', 'receive', 'reduce', 'remain', 'remove',
  'repair', 'repeat', 'report', 'require', 'save', 'seem', 'serve', 'solve',
  'suggest', 'support', 'thank', 'touch', 'turn', 'wait', 'wish', 'wonder',
]);
for (const v of COMMON_V1_VERBS) V1_SET.add(v);

const NON_VERB_ING = new Set([
  'morning', 'evening', 'nothing', 'something', 'everything', 'anything',
  'thing', 'things', 'king', 'ring', 'spring', 'wing', 'string', 'during',
  'building', 'meaning', 'feeling', 'wedding', 'ceiling', 'meeting', 'clothing',
]);

const NON_PAST_ED = new Set([
  'red', 'bed', 'shed', 'tired', 'bored', 'excited', 'interested', 'worried',
  'married', 'confused', 'surprised', 'scared', 'hungry', 'hundred', 'naked',
]);

const ADJECTIVES_NOMINAL = new Set([
  'happy', 'sad', 'angry', 'hungry', 'thirsty', 'tired', 'busy', 'ready',
  'late', 'early', 'tall', 'short', 'big', 'small', 'good', 'bad', 'great',
  'nice', 'kind', 'smart', 'clever', 'lazy', 'diligent', 'sick', 'ill',
  'healthy', 'rich', 'poor', 'young', 'old', 'new', 'hot', 'cold', 'warm',
  'cool', 'clean', 'dirty', 'fast', 'slow', 'easy', 'hard', 'difficult',
  'important', 'famous', 'popular', 'afraid', 'scared', 'proud', 'sorry',
  'sure', 'right', 'wrong', 'true', 'false', 'free', 'full', 'empty',
  'quiet', 'loud', 'strong', 'weak', 'safe', 'dangerous', 'beautiful', 'handsome',
  'cute', 'pretty', 'ugly', 'bored', 'excited', 'interested', 'present', 'absent',
  'here', 'there', 'home', 'away', 'fine', 'okay', 'ok', 'well',
]);

const PREPOSITIONS_NOMINAL = new Set([
  'in', 'on', 'at', 'from', 'to', 'for', 'with', 'without', 'under', 'over',
  'above', 'below', 'between', 'behind', 'near', 'beside', 'inside', 'outside',
]);

const ARTICLES_DETERMINERS = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that']);

const CONTRACTIONS = [
  [/\bdidn['’]t\b/g, 'did not'],
  [/\bdoesn['’]t\b/g, 'does not'],
  [/\bdon['’]t\b/g, 'do not'],
  [/\bisn['’]t\b/g, 'is not'],
  [/\baren['’]t\b/g, 'are not'],
  [/\bwasn['’]t\b/g, 'was not'],
  [/\bweren['’]t\b/g, 'were not'],
  [/\bhaven['’]t\b/g, 'have not'],
  [/\bhasn['’]t\b/g, 'has not'],
  [/\bhadn['’]t\b/g, 'had not'],
  [/\bwon['’]t\b/g, 'will not'],
  [/\bcan['’]t\b/g, 'cannot'],
  [/\bcannot\b/g, 'cannot'],
  [/\bcouldn['’]t\b/g, 'could not'],
  [/\bshouldn['’]t\b/g, 'should not'],
  [/\bwouldn['’]t\b/g, 'would not'],
  [/\bi['’]m\b/g, 'i am'],
  [/\bi['’]ve\b/g, 'i have'],
  [/\bi['’]ll\b/g, 'i will'],
  [/\bhe['’]s\b/g, 'he is'],
  [/\bshe['’]s\b/g, 'she is'],
  [/\bit['’]s\b/g, 'it is'],
  [/\bwe['’]re\b/g, 'we are'],
  [/\bthey['’]re\b/g, 'they are'],
  [/\byou['’]re\b/g, 'you are'],
];

export function normalizeAnswer(str = '') {
  let out = String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[.?!,;:"'()]+$/g, '')
    .replace(/\s+/g, ' ');
  for (const [re, rep] of CONTRACTIONS) {
    out = out.replace(re, rep);
  }
  return out.trim();
}

export function classifyVerbForm(rawWord = '') {
  const w = String(rawWord || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return null;
  if (w === 'been') return 'been';
  if (w.endsWith('ing') && w.length > 4 && !NON_VERB_ING.has(w)) return 'ving';
  if (V3_SET.has(w) && !V1_SET.has(w)) return 'v3';
  if (V2_SET.has(w) && !V1_SET.has(w)) return 'v2';
  if (w.endsWith('ed') && w.length > 3 && !NON_PAST_ED.has(w)) return 'v3';
  if (V1_SET.has(w)) return 'v1';
  if (w.endsWith('s') && w.length > 3 && V1_SET.has(w.slice(0, -1))) return 'v1';
  return null;
}

export function detectTense(sentence = '') {
  const lower = ` ${String(sentence || '').toLowerCase()} `;

  const pastPatterns = [
    /\byesterday\b/,
    /\blast\s+(night|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday|time|summer|winter)\b/,
    /\b\d*\s*(minutes?|hours?|days?|weeks?|months?|years?)\s+ago\b/,
    /\bjust\s+now\b/,
    /\bin\s+(19\d\d|20[0-1]\d|202[0-5])\b/,
    /\bwhen\s+i\s+was\b/,
    /\bthis\s+morning\b/,
  ];
  for (const re of pastPatterns) {
    const m = re.exec(lower);
    if (m) return { tense: 'past', aspectHint: null, signal: m[0].trim() };
  }

  const futurePatterns = [
    /\btomorrow\b/,
    /\bnext\s+(week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday|time|summer)\b/,
    /\bsoon\b/,
    /\blater\b/,
    /\btonight\b/,
    /\bin\s+\d+\s+(minutes?|hours?|days?|weeks?|months?|years?)\b/,
  ];
  for (const re of futurePatterns) {
    const m = re.exec(lower);
    if (m) return { tense: 'future', aspectHint: null, signal: m[0].trim() };
  }

  const contPatterns = [
    /\bright\s+now\b/,
    /\bnow\b/,
    /\bat\s+the\s+moment\b/,
    /\bcurrently\b/,
    /\btoday\b/,
    /\blook!/,
    /\blisten!/,
  ];
  for (const re of contPatterns) {
    const m = re.exec(lower);
    if (m) return { tense: 'present', aspectHint: 'continuous', signal: m[0].trim() };
  }

  const perfPatterns = [
    /\bsince\s+\S+/,
    /\bfor\s+\d+\s+(minutes?|hours?|days?|weeks?|months?|years?)\b/,
    /\balready\b/,
    /\byet\b/,
    /\bever\b/,
    /\bnever\b/,
    /\brecently\b/,
    /\blately\b/,
  ];
  for (const re of perfPatterns) {
    const m = re.exec(lower);
    if (m) return { tense: 'present', aspectHint: 'perfect', signal: m[0].trim() };
  }

  const simplePresentPatterns = [
    /\bevery\s+(day|week|month|year|morning|night|sunday|monday|time)\b/,
    /\balways\b/,
    /\busually\b/,
    /\boften\b/,
    /\bsometimes\b/,
    /\bseldom\b/,
    /\brarely\b/,
  ];
  for (const re of simplePresentPatterns) {
    const m = re.exec(lower);
    if (m) return { tense: 'present', aspectHint: 'simple', signal: m[0].trim() };
  }

  return { tense: 'any', aspectHint: null, signal: null };
}

function classifySubjectPhrase(phrase = '') {
  const cleaned = String(phrase || '').trim();
  const lower = cleaned.toLowerCase();
  if (!lower) return { type: 'singular', label: 'Subject' };

  if (/\band\b/.test(lower) || /\bboth\b/.test(lower)) {
    return { type: 'plural', label: cleaned };
  }
  if (lower === 'i') return { type: 'I', label: 'I' };
  if (lower === 'you') return { type: 'you', label: 'you' };
  if (lower === 'we' || lower === 'they' || lower === 'these' || lower === 'those') {
    return { type: 'plural', label: cleaned };
  }
  if (
    lower === 'he' ||
    lower === 'she' ||
    lower === 'it' ||
    lower === 'this' ||
    lower === 'that' ||
    lower === 'everyone' ||
    lower === 'everybody' ||
    lower === 'someone' ||
    lower === 'somebody' ||
    lower === 'nobody' ||
    lower === 'anyone'
  ) {
    return { type: 'singular', label: cleaned };
  }

  const words = lower.split(/\s+/);
  const head = words[words.length - 1].replace(/[^a-z]/g, '');
  if (
    head === 'children' ||
    head === 'people' ||
    head === 'men' ||
    head === 'women' ||
    head === 'students' ||
    head === 'friends' ||
    (head.endsWith('s') && !head.endsWith('ss') && !head.endsWith('us') && head.length > 3)
  ) {
    return { type: 'plural', label: cleaned };
  }
  return { type: 'singular', label: cleaned };
}

export function detectSubject(beforeText = '', afterText = '', isQuestion = false) {
  const beforeClean = String(beforeText || '').trim();
  const afterClean = String(afterText || '').trim();

  if (isQuestion && !beforeClean) {
    // Question starts with blank: "___ she go yesterday?"
    const m = /^([a-zA-Z]+(?:\s+and\s+[a-zA-Z]+)?|(?:the|my|your|his|her|our|their)\s+[a-zA-Z]+)/i.exec(
      afterClean
    );
    return classifySubjectPhrase(m ? m[1] : '');
  }

  // Extract subject phrase immediately before blank (after any comma or conjunction)
  const tail = beforeClean.split(/[,;]/).pop()?.trim() || beforeClean;
  const words = tail.split(/\s+/).slice(-4).join(' ');
  return classifySubjectPhrase(words);
}

function isInanimateSubject(subjectLabel = '') {
  const lower = subjectLabel.toLowerCase();
  const inanimateHints = [
    'cake', 'book', 'letter', 'email', 'house', 'room', 'car', 'window',
    'door', 'food', 'homework', 'task', 'project', 'bridge', 'song', 'movie',
    'film', 'package', 'report', 'phone', 'laptop', 'tree', 'apple', 'it',
  ];
  return inanimateHints.some((w) => new RegExp(`\\b${w}s?\\b`).test(lower));
}

function beFor(subjectType, tense) {
  if (tense === 'past') {
    return subjectType === 'I' || subjectType === 'singular' ? ['was'] : ['were'];
  }
  if (tense === 'future') {
    return ['will be'];
  }
  if (tense === 'present') {
    if (subjectType === 'I') return ['am'];
    if (subjectType === 'singular') return ['is'];
    return ['are'];
  }
  // 'any'
  if (subjectType === 'I') return ['am', 'was'];
  if (subjectType === 'singular') return ['is', 'was'];
  return ['are', 'were'];
}

function haveFor(subjectType, tense) {
  if (tense === 'past') return ['had'];
  if (tense === 'future') return ['will have'];
  if (tense === 'present') {
    return subjectType === 'singular' ? ['has'] : ['have'];
  }
  return subjectType === 'singular' ? ['has', 'had'] : ['have', 'had'];
}

function doFor(subjectType, tense) {
  if (tense === 'past') return ['did'];
  if (tense === 'future') return ['will'];
  if (tense === 'present') {
    return subjectType === 'singular' ? ['does'] : ['do'];
  }
  return subjectType === 'singular' ? ['does', 'did'] : ['do', 'did'];
}

export function analyzeBlankContext(sentenceWithMarker = '', manualHint = '') {
  const cleanHint = String(manualHint || '').trim();
  if (cleanHint) {
    const expected = cleanHint
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      source: 'hint',
      expected,
      expectedVerbForm: null,
      reason: `Kunci jawaban guru: ${expected.join(' / ')}`,
      confidence: 'high',
    };
  }

  const raw = String(sentenceWithMarker || '');
  const parts = raw.split('___BLANK___');
  const before = (parts[0] || '').trim();
  const after = (parts[1] || '').trim();
  const isQuestion = raw.trim().endsWith('?');

  const tenseInfo = detectTense(raw.replace('___BLANK___', ' '));
  const subj = detectSubject(before, after, isQuestion);

  const afterTokens = after
    .toLowerCase()
    .replace(/[?.!,;:]+$/g, '')
    .split(/\s+/)
    .filter(Boolean);
  const beforeTokens = before
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const prevWord = beforeTokens[beforeTokens.length - 1] || '';
  let nextWord = afterTokens[0] || '';
  let hasNotAfter = false;

  if (nextWord === 'not') {
    hasNotAfter = true;
    nextWord = afterTokens[1] || '';
  }

  // In a question starting with blank ("___ she go yesterday?"), skip subject token to inspect main verb
  let verbLookahead = nextWord;
  if (isQuestion && !before && afterTokens.length >= 2) {
    const subjWordCount = subj.label.split(/\s+/).length;
    verbLookahead = afterTokens[subjWordCount] || afterTokens[1] || '';
    if (verbLookahead === 'not') {
      hasNotAfter = true;
      verbLookahead = afterTokens[subjWordCount + 1] || '';
    }
  }

  const verbForm = classifyVerbForm(verbLookahead);
  const tenseLabel =
    tenseInfo.tense !== 'any'
      ? `${tenseInfo.tense}${tenseInfo.signal ? ` (${tenseInfo.signal})` : ''}`
      : 'present/past';

  // Case 0A: Parenthetical base verb cue right after blank, e.g. "she is ___BLANK___ (go) ..."
  const cueMatch = /^\(\s*([a-zA-Z]+)\s*\)/.exec(after);
  if (cueMatch) {
    const cueVerb = toV1(cueMatch[1]);
    if (['am', 'is', 'are', 'was', 'were'].includes(prevWord)) {
      const hasPassiveBy = /\bby\s+[a-z]+/i.test(after);
      const inanimate = isInanimateSubject(subj.label);
      if (hasPassiveBy || inanimate) {
        const v3 = toV3(cueVerb);
        return {
          source: 'ai',
          expected: [v3],
          expectedVerbForm: null,
          reason: `Pola Pasif setelah "${prevWord}" → Verb 3 dari "${cueVerb}" adalah "${v3}"`,
          confidence: 'high',
        };
      }
      const ving = toVing(cueVerb);
      return {
        source: 'ai',
        expected: [ving],
        expectedVerbForm: null,
        reason: `Setelah "${prevWord}" (Continuous) → V-ing dari "${cueVerb}" adalah "${ving}"`,
        confidence: 'high',
      };
    }
    if (['has', 'have', 'had'].includes(prevWord)) {
      const v3 = toV3(cueVerb);
      return {
        source: 'ai',
        expected: [v3],
        expectedVerbForm: null,
        reason: `Setelah "${prevWord}" (Perfect) → Verb 3 dari "${cueVerb}" adalah "${v3}"`,
        confidence: 'high',
      };
    }
    if (['did', 'does', 'do', 'will', 'can', 'could', 'should', 'would', 'must', 'may', 'might'].includes(prevWord)) {
      return {
        source: 'ai',
        expected: [cueVerb],
        expectedVerbForm: null,
        reason: `Setelah "${prevWord}" → gunakan Verb 1 (${cueVerb})`,
        confidence: 'high',
      };
    }
    if (tenseInfo.tense === 'past') {
      const v2 = toV2(cueVerb);
      return {
        source: 'ai',
        expected: [v2],
        expectedVerbForm: null,
        reason: `Past Simple (${tenseInfo.signal}) → Verb 2 dari "${cueVerb}" adalah "${v2}"`,
        confidence: 'high',
      };
    }
    if (tenseInfo.tense === 'future') {
      return {
        source: 'ai',
        expected: [`will ${cueVerb}`],
        expectedVerbForm: null,
        reason: `Future (${tenseInfo.signal}) → gunakan "will ${cueVerb}"`,
        confidence: 'high',
      };
    }
    const expectedPresent = subj.type === 'singular' ? toV3rdSingular(cueVerb) : cueVerb;
    return {
      source: 'ai',
      expected: [expectedPresent],
      expectedVerbForm: null,
      reason: `Present Simple subjek "${subj.label}" (${subj.type}) → gunakan "${expectedPresent}"`,
      confidence: 'high',
    };
  }

  // Case 0B: Blank at start of declarative sentence (Subject position)
  if (!before && !isQuestion && nextWord) {
    if (nextWord === 'am') {
      return {
        source: 'ai',
        expected: ['I'],
        expectedSubjectType: 'I',
        reason: 'Helper "am" hanya cocok untuk subjek "I"',
        confidence: 'high',
      };
    }
    if (nextWord === 'is' || nextWord === 'has' || nextWord === 'does' || is3rdSingularVerb(nextWord)) {
      return {
        source: 'ai',
        expected: ['He', 'She', 'It'],
        expectedSubjectType: 'singular',
        reason: `Helper/Verb "${nextWord}" membutuhkan subjek singular (He / She / It / nama tunggal)`,
        confidence: 'high',
      };
    }
    if (nextWord === 'was') {
      return {
        source: 'ai',
        expected: ['I', 'He', 'She', 'It'],
        expectedSubjectType: 'I_or_singular',
        reason: 'Helper "was" membutuhkan subjek I / He / She / It (singular)',
        confidence: 'high',
      };
    }
    if (nextWord === 'are' || nextWord === 'were') {
      return {
        source: 'ai',
        expected: ['You', 'We', 'They'],
        expectedSubjectType: 'plural_or_you',
        reason: `Helper "${nextWord}" membutuhkan subjek plural / You (You / We / They)`,
        confidence: 'high',
      };
    }
    if (nextWord === 'have' || nextWord === 'do') {
      return {
        source: 'ai',
        expected: ['I', 'You', 'We', 'They'],
        expectedSubjectType: 'not_singular',
        reason: `Helper "${nextWord}" membutuhkan subjek I / You / We / They (plural)`,
        confidence: 'high',
      };
    }
  }

  // Case 0C: Blank at end of a complete clause (Adverb of Time position)
  const HELPERS_SET = new Set([
    'am', 'is', 'are', 'was', 'were', 'has', 'have', 'had',
    'did', 'does', 'do', 'will', 'can', 'could', 'should', 'would', 'must', 'may', 'might',
  ]);
  if (afterTokens.length === 0 && beforeTokens.length >= 3 && !HELPERS_SET.has(prevWord)) {
    const pastHelper = beforeTokens.find((w) => w === 'was' || w === 'were' || w === 'had' || w === 'did');
    const pastVerb = beforeTokens.find((w) => classifyVerbForm(w) === 'v2');
    const hasWill = beforeTokens.includes('will');
    const hasPerf = beforeTokens.some((w) => w === 'has' || w === 'have') && beforeTokens.some((w) => classifyVerbForm(w) === 'v3');
    const hasCont = beforeTokens.some((w) => w === 'am' || w === 'is' || w === 'are') && beforeTokens.some((w) => classifyVerbForm(w) === 'ving');
    const hasMainVerb = Boolean(pastHelper || pastVerb || hasWill || hasPerf || hasCont || beforeTokens.some((w) => classifyVerbForm(w) === 'v1' || is3rdSingularVerb(w)));

    if (hasMainVerb) {
      if (hasWill) {
        return {
          source: 'ai',
          expected: ['tomorrow', 'next week', 'tonight'],
          expectedTimeTense: 'future',
          reason: 'Kalimat Future ("will") → isi keterangan waktu future (tomorrow / next week / tonight)',
          confidence: 'high',
        };
      }
      if (pastHelper || pastVerb) {
        return {
          source: 'ai',
          expected: ['yesterday', 'last night', 'last week'],
          expectedTimeTense: 'past',
          reason: `Kalimat Past ("${pastHelper || pastVerb}") → isi keterangan waktu lampau (yesterday / last night / ... ago)`,
          confidence: 'high',
        };
      }
      if (hasPerf) {
        return {
          source: 'ai',
          expected: ['already', 'recently', 'since ...'],
          expectedTimeTense: 'perfect',
          reason: 'Kalimat Present Perfect → isi keterangan waktu (already / recently / since ... / for ...)',
          confidence: 'high',
        };
      }
      if (hasCont) {
        return {
          source: 'ai',
          expected: ['now', 'right now', 'at the moment'],
          expectedTimeTense: 'continuous',
          reason: 'Kalimat Present Continuous → isi keterangan waktu sekarang (now / right now / at the moment)',
          confidence: 'high',
        };
      }
      return {
        source: 'ai',
        expected: ['every day', 'always', 'usually'],
        expectedTimeTense: 'present_simple',
        reason: 'Kalimat Present Simple → isi keterangan waktu rutin (every day / always / usually)',
        confidence: 'high',
      };
    }
  }

  // Case A: Blank comes AFTER a helper (teacher wants the main verb!)
  if (['am', 'is', 'are', 'was', 'were'].includes(prevWord)) {
    return {
      source: 'ai',
      expected: [],
      expectedVerbForm: 'ving',
      reason: `Setelah "${prevWord}" → butuh Verb-ing (atau Verb 3 untuk pasif)`,
      confidence: 'medium',
    };
  }
  if (['has', 'have', 'had'].includes(prevWord)) {
    return {
      source: 'ai',
      expected: [],
      expectedVerbForm: 'v3',
      reason: `Setelah "${prevWord}" (Perfect) → butuh Verb 3 (past participle)`,
      confidence: 'medium',
    };
  }
  if (['did', 'does', 'do', 'will', 'can', 'could', 'should', 'would', 'must', 'may', 'might'].includes(prevWord)) {
    return {
      source: 'ai',
      expected: [],
      expectedVerbForm: 'v1',
      reason: `Setelah "${prevWord}" → butuh Verb 1 (base form)`,
      confidence: 'medium',
    };
  }

  // Case B: Before "been" -> Perfect Continuous / Passive Perfect -> have/has/had/will have
  if (verbForm === 'been') {
    const expected = haveFor(subj.type, tenseInfo.tense);
    return {
      source: 'ai',
      expected,
      expectedVerbForm: null,
      reason: `Subjek "${subj.label}" (${subj.type}) + "been" + ${tenseLabel} → butuh ${expected.join(' / ')}`,
      confidence: 'high',
    };
  }

  // Case C: Before V-ing -> Continuous (be) or Perfect Continuous if "since"/"for"
  if (verbForm === 'ving') {
    const expected = beFor(subj.type, tenseInfo.tense);
    return {
      source: 'ai',
      expected,
      expectedVerbForm: null,
      reason: `Subjek "${subj.label}" (${subj.type}) + V-ing (${verbLookahead}) + ${tenseLabel} → butuh ${expected.join(' / ')}`,
      confidence: 'high',
    };
  }

  // Case D: Before V3 -> Passive (be) vs Active Perfect (have)
  if (verbForm === 'v3') {
    const hasPassiveBy = /\bby\s+[a-z]+/i.test(after);
    const inanimate = isInanimateSubject(subj.label);
    if (hasPassiveBy || inanimate) {
      const expected = beFor(subj.type, tenseInfo.tense);
      return {
        source: 'ai',
        expected,
        expectedVerbForm: null,
        reason: `Pola Pasif (${subj.label} + V3 "${verbLookahead}") + ${tenseLabel} → butuh ${expected.join(' / ')}`,
        confidence: 'high',
      };
    }
    const expected = haveFor(subj.type, tenseInfo.tense);
    return {
      source: 'ai',
      expected,
      expectedVerbForm: null,
      reason: `Subjek "${subj.label}" (${subj.type}) + V3 (${verbLookahead}) + ${tenseLabel} → butuh ${expected.join(' / ')}`,
      confidence: 'high',
    };
  }

  // Case E: Question or negative before V1 -> do / does / did / will
  if (verbForm === 'v1' && (isQuestion || hasNotAfter || tenseInfo.tense === 'future')) {
    const expected = doFor(subj.type, tenseInfo.tense);
    const kind = isQuestion ? 'Kalimat Tanya' : hasNotAfter ? 'Kalimat Negatif' : 'Future';
    return {
      source: 'ai',
      expected,
      expectedVerbForm: null,
      reason: `${kind}: Subjek "${subj.label}" (${subj.type}) + V1 (${verbLookahead}) + ${tenseLabel} → butuh ${expected.join(' / ')}`,
      confidence: 'high',
    };
  }

  // Case F: Nominal sentence (before adjective / preposition / article) -> to be
  if (
    ADJECTIVES_NOMINAL.has(verbLookahead) ||
    PREPOSITIONS_NOMINAL.has(verbLookahead) ||
    ARTICLES_DETERMINERS.has(verbLookahead)
  ) {
    const expected = beFor(subj.type, tenseInfo.tense);
    return {
      source: 'ai',
      expected,
      expectedVerbForm: null,
      reason: `Kalimat Nominal: Subjek "${subj.label}" (${subj.type}) + ${tenseLabel} → butuh ${expected.join(' / ')}`,
      confidence: 'high',
    };
  }

  // Fallback: general subject + tense helper hint
  const fallbackBe = beFor(subj.type, tenseInfo.tense);
  return {
    source: 'ai',
    expected: fallbackBe,
    expectedVerbForm: null,
    reason: `Subjek "${subj.label}" (${subj.type}) + ${tenseLabel} → kemungkinan ${fallbackBe.join(' / ')}`,
    confidence: 'low',
  };
}

export const DELETE_TOKEN = '__DELETE__';

export function evaluateBlankAnswer(studentAnswer = '', analysis) {
  const normStudent = normalizeAnswer(studentAnswer);
  if (!normStudent || !analysis) {
    return { isCorrect: null, expectedDisplay: '', reason: analysis?.reason || '' };
  }

  if (analysis.expected && analysis.expected.includes(DELETE_TOKEN)) {
    const isCorrect =
      studentAnswer === DELETE_TOKEN ||
      normStudent === '__delete__' ||
      ['-', 'hapus', 'delete'].includes(normStudent);
    return {
      isCorrect,
      expectedDisplay: 'Hapus kata ini',
      reason: analysis.reason,
    };
  }

  if (analysis.expectedSubjectType) {
    const subjClass = classifySubjectPhrase(normStudent).type;
    let isCorrect = false;
    if (analysis.expectedSubjectType === 'I') isCorrect = subjClass === 'I';
    else if (analysis.expectedSubjectType === 'singular') isCorrect = subjClass === 'singular';
    else if (analysis.expectedSubjectType === 'I_or_singular') {
      isCorrect = subjClass === 'I' || subjClass === 'singular';
    } else if (analysis.expectedSubjectType === 'plural_or_you') {
      isCorrect = subjClass === 'plural' || subjClass === 'you';
    } else if (analysis.expectedSubjectType === 'not_singular') {
      isCorrect = subjClass === 'I' || subjClass === 'you' || subjClass === 'plural';
    }
    return {
      isCorrect,
      expectedDisplay: analysis.expected.join(' / '),
      reason: analysis.reason,
    };
  }

  if (analysis.expectedTimeTense) {
    const detected = detectTense(normStudent);
    let isCorrect = false;
    if (analysis.expectedTimeTense === 'past') isCorrect = detected.tense === 'past';
    else if (analysis.expectedTimeTense === 'future') isCorrect = detected.tense === 'future';
    else if (analysis.expectedTimeTense === 'continuous') {
      isCorrect = detected.aspectHint === 'continuous';
    } else if (analysis.expectedTimeTense === 'perfect') {
      isCorrect = detected.aspectHint === 'perfect';
    } else if (analysis.expectedTimeTense === 'present_simple') {
      isCorrect = detected.aspectHint === 'simple';
    }
    return {
      isCorrect,
      expectedDisplay: analysis.expected.join(' / '),
      reason: analysis.reason,
    };
  }

  if (analysis.expected && analysis.expected.length > 0) {
    const normalizedExpected = analysis.expected.map((e) => normalizeAnswer(e));
    const isCorrect = normalizedExpected.includes(normStudent);
    return {
      isCorrect,
      expectedDisplay: analysis.expected.join(' / '),
      reason: analysis.reason,
    };
  }

  if (analysis.expectedVerbForm) {
    const detected = classifyVerbForm(normStudent);
    const isCorrect = detected === analysis.expectedVerbForm;
    return {
      isCorrect,
      expectedDisplay: analysis.expectedVerbForm.toUpperCase(),
      reason: analysis.reason,
    };
  }

  return { isCorrect: null, expectedDisplay: '', reason: analysis.reason || '' };
}

export function toV1(rawWord = '') {
  const w = String(rawWord || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return '';
  if (ANY_TO_V1.has(w)) return ANY_TO_V1.get(w);
  if (V1_SET.has(w)) return w;
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith('ied') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith('es') && w.length > 3) {
    const stem = w.slice(0, -2);
    if (/(s|sh|ch|x|z|o)$/.test(stem) || V1_SET.has(stem)) return stem;
  }
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) {
    const stem = w.slice(0, -1);
    if (V1_SET.has(stem) || !w.endsWith('us')) return stem;
  }
  if (w.endsWith('ed') && w.length > 3) {
    const stem = w.slice(0, -2);
    if (V1_SET.has(`${stem}e`)) return `${stem}e`;
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      return stem.slice(0, -1);
    }
    return stem;
  }
  if (w.endsWith('ing') && w.length > 4) {
    const stem = w.slice(0, -3);
    if (V1_SET.has(`${stem}e`)) return `${stem}e`;
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      return stem.slice(0, -1);
    }
    return stem;
  }
  return w;
}

export function toV2(rawWord = '') {
  const v1 = toV1(rawWord);
  if (!v1) return '';
  if (V1_TO_V2.has(v1)) return V1_TO_V2.get(v1);
  if (v1.endsWith('e')) return `${v1}d`;
  if (/[^aeiou]y$/.test(v1)) return `${v1.slice(0, -1)}ied`;
  if (/^[a-z]*[aeiou][bcdfghlmnprstvwxz]$/.test(v1) && v1.length <= 5 && !/[wxy]$/.test(v1)) {
    return `${v1}${v1[v1.length - 1]}ed`;
  }
  return `${v1}ed`;
}

export function toV3(rawWord = '') {
  const v1 = toV1(rawWord);
  if (!v1) return '';
  if (V1_TO_V3.has(v1)) return V1_TO_V3.get(v1);
  return toV2(v1);
}

export function toV3rdSingular(rawWord = '') {
  const v1 = toV1(rawWord);
  if (!v1) return '';
  if (v1 === 'have') return 'has';
  if (v1 === 'be') return 'is';
  if (v1 === 'do') return 'does';
  if (v1 === 'go') return 'goes';
  if (/[^aeiou]y$/.test(v1)) return `${v1.slice(0, -1)}ies`;
  if (/(s|sh|ch|x|z|o)$/.test(v1)) return `${v1}es`;
  return `${v1}s`;
}

export function toVing(rawWord = '') {
  const v1 = toV1(rawWord);
  if (!v1) return '';
  if (v1 === 'be') return 'being';
  if (v1.endsWith('ie')) return `${v1.slice(0, -2)}ying`;
  if (v1.endsWith('e') && !v1.endsWith('ee')) return `${v1.slice(0, -1)}ing`;
  if (/^[a-z]*[aeiou][bcdfghlmnprstvwxz]$/.test(v1) && v1.length <= 5 && !/[wxy]$/.test(v1)) {
    return `${v1}${v1[v1.length - 1]}ing`;
  }
  return `${v1}ing`;
}

function is3rdSingularVerb(rawWord = '') {
  const w = String(rawWord || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w || ['is', 'was', 'has', 'does'].includes(w)) return false;
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && w.length > 3) {
    const base = toV1(w);
    return base !== w && (V1_SET.has(base) || w.endsWith('es') || w.endsWith('ies'));
  }
  return false;
}

export function detectSentenceErrors(sentence = '') {
  const text = String(sentence || '');
  if (!text.trim()) return [];

  const tokens = [];
  const tokenRe = /[a-zA-Z]+(?:['’][a-zA-Z]+)?/g;
  let m;
  while ((m = tokenRe.exec(text)) !== null) {
    tokens.push({
      word: m[0],
      lower: m[0].toLowerCase().replace(/’/g, "'"),
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  if (tokens.length < 2) return [];

  const tenseInfo = detectTense(text);
  const isQuestion = text.trim().endsWith('?');
  const errors = [];
  const coveredStarts = new Set();

  const pushError = (tok, expectedList, reason) => {
    if (!tok || coveredStarts.has(tok.start)) return;
    const cleanExpected = expectedList.filter(Boolean);
    if (cleanExpected.length === 0) return;
    if (cleanExpected.map((x) => x.toLowerCase()).includes(tok.lower)) return;
    coveredStarts.add(tok.start);
    errors.push({
      start: tok.start,
      end: tok.end,
      wrongWord: tok.word,
      expected: cleanExpected,
      reason,
    });
  };

  const BE_FORMS = new Set(['am', 'is', 'are', 'was', 'were']);
  const HAVE_FORMS = new Set(['have', 'has', 'had']);
  const DO_FORMS = new Set(['do', 'does', 'did', "don't", "doesn't", "didn't"]);
  const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'must', 'may', 'might', "won't", "can't", "couldn't", "shouldn't", "wouldn't"]);

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : null;
    const next = i + 1 < tokens.length ? tokens[i + 1] : null;

    // 1. Modal + wrong verb form ("She can swims", "He will went")
    if (MODALS.has(tok.lower) && next) {
      let vIdx = i + 1;
      if (tokens[vIdx]?.lower === 'not') vIdx += 1;
      const vTok = tokens[vIdx];
      if (vTok && vTok.lower !== 'be' && vTok.lower !== 'have') {
        const vForm = classifyVerbForm(vTok.lower);
        if (vForm === 'v2' || vForm === 'v3' || vForm === 'ving' || is3rdSingularVerb(vTok.lower)) {
          const base = toV1(vTok.lower);
          pushError(
            vTok,
            [base],
            `Setelah modal "${tok.word}" wajib menggunakan Verb 1 (${base})`
          );
        }
      }
    }

    // 2. Do / Does / Did agreement & + wrong verb form
    if (DO_FORMS.has(tok.lower)) {
      const isNegDo = tok.lower.endsWith("n't");
      let subjTok = prev;
      if (isQuestion && i === 0 && next) subjTok = next;
      const subj = subjTok ? classifySubjectPhrase(subjTok.lower) : null;

      if (subj && !isNegDo && tok.lower !== 'did') {
        if (tenseInfo.tense === 'past') {
          pushError(tok, ['did'], `Kalimat lampau (${tenseInfo.signal}) → gunakan "did"`);
        } else if (subj.type === 'singular' && tok.lower === 'do') {
          pushError(tok, ['does'], `Subjek "${subjTok.word}" (singular) → gunakan "does"`);
        } else if ((subj.type === 'plural' || subj.type === 'I' || subj.type === 'you') && tok.lower === 'does') {
          pushError(tok, ['do'], `Subjek "${subjTok.word}" → gunakan "do"`);
        }
      }

      let vIdx = i + 1;
      if (isQuestion && i === 0) vIdx = i + 2;
      if (tokens[vIdx]?.lower === 'not') vIdx += 1;
      const vTok = tokens[vIdx];
      if (vTok) {
        const vForm = classifyVerbForm(vTok.lower);
        if (vForm === 'v2' || vForm === 'v3' || vForm === 'ving' || is3rdSingularVerb(vTok.lower)) {
          const base = toV1(vTok.lower);
          pushError(
            vTok,
            [base],
            `Setelah "${tok.word}" wajib kembali ke Verb 1 (${base})`
          );
        }
      }
    }

    // 3. Have / Has agreement & + wrong verb form ("She have eaten", "She has ate")
    if (HAVE_FORMS.has(tok.lower)) {
      if (prev && tok.lower !== 'had' && !MODALS.has(prev.lower)) {
        const beforeText = text.slice(0, tok.start).trim();
        const subj = detectSubject(beforeText, '', false);
        if (tenseInfo.tense === 'past' && !tenseInfo.signal?.startsWith('since')) {
          pushError(tok, ['had'], `Bentuk lampau (${tenseInfo.signal}) → gunakan "had"`);
        } else if (subj.type === 'singular' && tok.lower === 'have') {
          pushError(tok, ['has'], `Subjek "${subj.label}" (singular) → gunakan "has"`);
        } else if ((subj.type === 'plural' || subj.type === 'I' || subj.type === 'you') && tok.lower === 'has') {
          pushError(tok, ['have'], `Subjek "${subj.label}" → gunakan "have"`);
        }
      }

      let vIdx = i + 1;
      if (tokens[vIdx]?.lower === 'not') vIdx += 1;
      const vTok = tokens[vIdx];
      if (vTok && vTok.lower !== 'to' && vTok.lower !== 'a' && vTok.lower !== 'an' && vTok.lower !== 'the') {
        const vForm = classifyVerbForm(vTok.lower);
        if (vForm === 'v2' || (vForm === 'v1' && V1_SET.has(vTok.lower))) {
          const v3 = toV3(vTok.lower);
          if (v3 && v3 !== vTok.lower) {
            pushError(
              vTok,
              [v3],
              `Setelah "${tok.word}" (Perfect) harus menggunakan Verb 3 (${v3})`
            );
          }
        }
      }
    }

    // 4. To Be + redundant V1/V2 check + agreement & tense mismatch
    if (BE_FORMS.has(tok.lower)) {
      if (next && next.lower !== 'not') {
        const nextForm = classifyVerbForm(next.lower);
        if (nextForm === 'v2') {
          pushError(
            tok,
            [DELETE_TOKEN],
            `To be "${tok.word}" tidak boleh dipakai sebelum Verb 2 ("${next.word}") — hapus kata ini!`
          );
          continue;
        }
        if (nextForm === 'v1' && V1_SET.has(next.lower)) {
          const beforeText = text.slice(0, tok.start).trim();
          const subj = detectSubject(beforeText, '', false);
          const canDeleteSafely =
            tenseInfo.tense !== 'past' &&
            tenseInfo.aspectHint !== 'continuous' &&
            (tok.lower === 'am' || tok.lower === 'is' || tok.lower === 'are') &&
            subj.type !== 'singular';
          if (canDeleteSafely) {
            pushError(
              tok,
              [DELETE_TOKEN],
              `To be "${tok.word}" tidak diperlukan sebelum Verb 1 ("${next.word}") — hapus kata ini!`
            );
            continue;
          }
          const ving = toVing(next.lower);
          pushError(
            next,
            [ving],
            `Setelah to be "${tok.word}" gunakan V-ing (${ving})`
          );
        }
      }

      const beforeText = text.slice(0, tok.start).trim();
      const afterText = text.slice(tok.end).trim();
      const subj = detectSubject(beforeText, afterText, isQuestion && i === 0);
      const expectedBe = beFor(
        subj.type,
        tenseInfo.tense !== 'any'
          ? tenseInfo.tense
          : tok.lower === 'was' || tok.lower === 'were'
          ? 'past'
          : 'present'
      );
      if (!expectedBe.includes(tok.lower)) {
        pushError(
          tok,
          expectedBe,
          `Subjek "${subj.label}" (${subj.type}) + ${
            tenseInfo.signal ? tenseInfo.signal : tok.lower === 'was' || tok.lower === 'were' ? 'past' : 'present'
          } → gunakan ${expectedBe.join(' / ')}`
        );
      }
    }

    // 5. Main Verb without helper: Subject-Verb Agreement & Tense mismatch ("She go yesterday", "They goes", "She go every day")
    if (
      prev &&
      !BE_FORMS.has(prev.lower) &&
      !HAVE_FORMS.has(prev.lower) &&
      !DO_FORMS.has(prev.lower) &&
      !MODALS.has(prev.lower) &&
      !['to', 'not', 'a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their'].includes(prev.lower) &&
      !BE_FORMS.has(tok.lower) &&
      !HAVE_FORMS.has(tok.lower) &&
      !DO_FORMS.has(tok.lower) &&
      !MODALS.has(tok.lower)
    ) {
      const form = classifyVerbForm(tok.lower);
      const is3rd = is3rdSingularVerb(tok.lower);
      if (form === 'v1' || form === 'v2' || is3rd) {
        const beforeText = text.slice(0, tok.start).trim();
        const subj = detectSubject(beforeText, '', false);
        const base = toV1(tok.lower);

        if (tenseInfo.tense === 'past' && (form === 'v1' || is3rd)) {
          const v2 = toV2(base);
          if (v2 && v2 !== tok.lower) {
            pushError(
              tok,
              [v2],
              `Past Simple (${tenseInfo.signal}) → Verb 2 dari "${base}" adalah "${v2}"`
            );
          }
        } else if (tenseInfo.tense === 'future' && (form === 'v2' || is3rd)) {
          pushError(
            tok,
            [`will ${base}`],
            `Future (${tenseInfo.signal}) → gunakan "will ${base}"`
          );
        } else if (tenseInfo.tense !== 'past' && tenseInfo.tense !== 'future') {
          if (subj.type === 'singular' && form === 'v1' && !is3rd && V1_SET.has(tok.lower)) {
            const v3s = toV3rdSingular(base);
            pushError(
              tok,
              [v3s],
              `Present Simple subjek "${subj.label}" (singular) → tambahkan -s/-es (${v3s})`
            );
          } else if ((subj.type === 'plural' || subj.type === 'I' || subj.type === 'you') && is3rd) {
            pushError(
              tok,
              [base],
              `Subjek "${subj.label}" (${subj.type}) → gunakan Verb 1 tanpa -s/-es (${base})`
            );
          }
        }
      }
    }
  }

  return errors.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------------------
// Offline Sentence Role / Part-of-Speech Analyzer (Shift+U Grammar Breakdown)
// ---------------------------------------------------------------------------
const ROLE_SUBJECT_PRONOUNS = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they']);
const ROLE_OBJECT_PRONOUNS = new Set(['me', 'him', 'her', 'us', 'them']);
const ROLE_QUESTION_WORDS = new Set(['what', 'where', 'when', 'why', 'how', 'who', 'which', 'whose', 'whom']);
const ROLE_BE_HELPERS = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  "isn't", "aren't", "wasn't", "weren't",
]);
const ROLE_OTHER_HELPERS = new Set([
  'do', 'does', 'did',
  'have', 'has', 'had',
  'will', 'would', 'can', 'could', 'shall', 'should', 'may', 'might', 'must',
  "don't", "doesn't", "didn't", "won't", "wouldn't", "can't", "couldn't",
  "shouldn't", "mustn't", "haven't", "hasn't", "hadn't", 'cannot',
]);
const ROLE_CONJUNCTIONS = new Set([
  'when', 'while', 'because', 'if', 'although', 'though', 'since',
  'before', 'after', 'until', 'unless', 'and', 'but', 'or', 'so', 'that', 'than',
]);
const ROLE_ADVERBS = new Set([
  'not', 'never', 'always', 'often', 'usually', 'sometimes', 'seldom', 'rarely',
  'yesterday', 'today', 'tomorrow', 'now', 'then', 'soon', 'later', 'already',
  'yet', 'just', 'still', 'ago', 'here', 'there', 'everywhere', 'anywhere',
  'very', 'really', 'too', 'quite', 'rather', 'almost', 'nearly', 'enough',
  'well', 'also', 'only', 'even', 'again', 'ever', 'together', 'away', 'back',
  'fast', 'hard', 'late', 'early', 'daily', 'weekly', 'monthly', 'yearly',
]);
const ROLE_NUMBERS = new Set([
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty',
  'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand', 'million',
  'first', 'second', 'third', 'fourth', 'fifth',
]);
const ROLE_EXTRA_ADJECTIVES = new Set([
  'big', 'small', 'tall', 'short', 'long', 'wide', 'high', 'low', 'new', 'old',
  'young', 'good', 'bad', 'great', 'best', 'better', 'worse', 'worst', 'nice',
  'kind', 'smart', 'clever', 'beautiful', 'handsome', 'pretty', 'ugly', 'cute',
  'rich', 'poor', 'hot', 'cold', 'warm', 'cool', 'clean', 'dirty', 'full',
  'empty', 'strong', 'weak', 'fast', 'slow', 'easy', 'difficult', 'hard',
  'right', 'wrong', 'true', 'false', 'real', 'free', 'open', 'closed', 'quiet',
  'loud', 'dark', 'bright', 'light', 'heavy', 'soft', 'sweet', 'sour', 'spicy',
  'red', 'blue', 'green', 'yellow', 'black', 'white', 'brown', 'pink', 'purple',
  'orange', 'gray', 'grey', 'favorite', 'favourite', 'important', 'famous',
  'popular', 'different', 'same', 'next', 'last', 'other', 'own', 'whole',
  'worried', 'married', 'confused', 'surprised', 'asleep', 'awake',
]);
const ROLE_COMMON_VERBS = new Set([
  'work', 'works', 'worked', 'working', 'play', 'plays', 'played', 'playing',
  'study', 'studies', 'studied', 'studying', 'learn', 'learns', 'learned', 'learning',
  'walk', 'walks', 'walked', 'walking', 'talk', 'talks', 'talked', 'talking',
  'watch', 'watches', 'watched', 'watching', 'look', 'looks', 'looked', 'looking',
  'listen', 'listens', 'listened', 'listening', 'live', 'lives', 'lived', 'living',
  'love', 'loves', 'loved', 'loving', 'like', 'likes', 'liked', 'liking',
  'want', 'wants', 'wanted', 'wanting', 'need', 'needs', 'needed', 'needing',
  'help', 'helps', 'helped', 'helping', 'visit', 'visits', 'visited', 'visiting',
  'cook', 'cooks', 'cooked', 'cooking', 'clean', 'cleans', 'cleaned', 'cleaning',
  'wash', 'washes', 'washed', 'washing', 'open', 'opens', 'opened', 'opening',
  'close', 'closes', 'closed', 'closing', 'start', 'starts', 'started', 'starting',
  'finish', 'finishes', 'finished', 'finishing', 'try', 'tries', 'tried', 'trying',
  'use', 'uses', 'used', 'using', 'ask', 'asks', 'asked', 'asking',
  'answer', 'answers', 'answered', 'answering', 'call', 'calls', 'called', 'calling',
  'wait', 'waits', 'waited', 'waiting', 'stay', 'stays', 'stayed', 'staying',
  'arrive', 'arrives', 'arrived', 'arriving', 'travel', 'travels', 'traveled', 'traveling',
  'move', 'moves', 'moved', 'moving', 'stop', 'stops', 'stopped', 'stopping',
  'hope', 'hopes', 'hoped', 'hoping', 'believe', 'believes', 'believed', 'believing',
  'remember', 'remembers', 'remembered', 'forget', 'forgets', 'forgot', 'forgotten',
  'explain', 'explains', 'explained', 'explaining', 'practice', 'practices', 'practiced',
]);

const ROLE_TIME_UNITS = new Set([
  'second', 'seconds', 'minute', 'minutes', 'hour', 'hours',
  'day', 'days', 'week', 'weeks', 'month', 'months', 'year', 'years',
  'morning', 'afternoon', 'evening', 'night', 'midnight', 'noon', 'weekend',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december',
  'time', 'decade', 'century',
]);
const ROLE_TIME_ADVERBS = new Set([
  'yesterday', 'today', 'tomorrow', 'tonight', 'now', 'then',
  'soon', 'later', 'already', 'yet', 'lately', 'recently', 'ago',
]);

function isYearToken(lower) {
  return /^(19|20)\d{2}$/.test(lower);
}

function isTimeExprToken(lower) {
  return (
    isYearToken(lower) ||
    ROLE_TIME_UNITS.has(lower) ||
    ROLE_TIME_ADVERBS.has(lower) ||
    /^\d{1,2}(:\d{2})?(am|pm)?$/.test(lower)
  );
}

function isLikelyAdjective(lower) {
  if (isYearToken(lower)) return false;
  if (ADJECTIVES_NOMINAL.has(lower) || ROLE_EXTRA_ADJECTIVES.has(lower) || ROLE_NUMBERS.has(lower)) {
    return true;
  }
  if (/^\d+$/.test(lower)) return true;
  if (
    lower.length > 4 &&
    /(ful|less|ous|ive|able|ible|ish|ic)$/.test(lower) &&
    !['music', 'topic', 'public', 'finish', 'publish'].includes(lower)
  ) {
    return true;
  }
  return false;
}

function isLikelyAdverb(lower) {
  if (ROLE_ADVERBS.has(lower)) return true;
  if (
    lower.length > 4 &&
    lower.endsWith('ly') &&
    !['family', 'friendly', 'lovely', 'lonely', 'silly', 'ugly', 'early', 'daily', 'fly', 'reply', 'apply', 'supply'].includes(lower)
  ) {
    return true;
  }
  return false;
}

function isLikelyVerbToken(lower) {
  if (ROLE_COMMON_VERBS.has(lower)) return true;
  if (V1_SET.has(lower) || V2_SET.has(lower) || V3_SET.has(lower)) return true;
  if (lower.length > 4 && lower.endsWith('ing') && !NON_VERB_ING.has(lower)) return true;
  if (lower.length > 4 && lower.endsWith('ed') && !NON_PAST_ED.has(lower)) return true;
  const base = toV1(lower);
  if (base !== lower && (V1_SET.has(base) || ROLE_COMMON_VERBS.has(base))) return true;
  return false;
}

/**
 * Analyzes an English text (multi-line supported) into phrase/word segments with
 * grammatical roles for classroom breakdown (Subject, Helper, Main Verb, Noun, Adjective, Adverb, etc.).
 * Returns: Array<Array<{ text: string, role: string | null }>> (lines of segments).
 */
export function analyzeSentenceRoles(text = '') {
  const rawLines = String(text || '').split('\n');
  return rawLines.map((line) => {
    const tokens = [];
    // Keep apostrophes, names, hyphenated words and clock times intact.
    const re = /(\d{1,2}:\d{2}(?:am|pm)?|[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*)|([^\s\p{L}\p{N}]+)/giu;
    let m;
    while ((m = re.exec(line)) !== null) {
      tokens.push({
        text: m[0],
        lower: m[0].toLowerCase().replace(/’/g, "'"),
        isWord: Boolean(m[1]),
        attached: m.index > 0 && !/\s/.test(line[m.index - 1]),
      });
    }

    const segments = [];
    let clauseHasVerb = false;
    let prevRole = null;
    let invertedSubjectIndex = -1;
    let afterBe = false;

    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      if (!tok.isWord) {
        // The board wraps between segments. Never orphan a closing mark.
        if (tok.attached && segments.length) {
          segments[segments.length - 1].text += tok.text;
        } else if (tokens[i + 1]?.attached) {
          tokens[i + 1].text = tok.text + tokens[i + 1].text;
        } else {
          segments.push({ text: tok.text, role: null });
        }
        if (/[.!?;,:]/.test(tok.text)) {
          clauseHasVerb = false;
          prevRole = null;
          afterBe = false;
        }
        i += 1;
        continue;
      }

      const lower = tok.lower;
      const nextTok = tokens[i + 1]?.isWord ? tokens[i + 1] : null;
      const next2Tok = tokens[i + 2]?.isWord ? tokens[i + 2] : null;
      const clauseStart = !prevRole || prevRole === 'Conjunction' || prevRole === 'Question Word';
      const subjectPosition = i === invertedSubjectIndex || (!clauseHasVerb && prevRole !== 'Preposition');

      const nextIsHelper = nextTok && (ROLE_BE_HELPERS.has(nextTok.lower) || ROLE_OTHER_HELPERS.has(nextTok.lower));
      if (clauseStart && ROLE_QUESTION_WORDS.has(lower) && nextIsHelper) {
        segments.push({ text: tok.text, role: 'Question Word' });
        prevRole = 'Question Word';
        i += 1;
        continue;
      }

      // A contracted pronoun already supplies both the subject and the auxiliary.
      // Keep its original spelling on the board, including a curly apostrophe.
      const contraction = /^(i|you|he|she|it|we|they)'(m|re|s|ve|ll|d)$/.exec(lower);
      if (contraction) {
        const ending = contraction[2];
        const perfect = ending === 's' && nextTok &&
          (nextTok.lower === 'been' || (classifyVerbForm(nextTok.lower) === 'v3' && !isLikelyAdjective(nextTok.lower)));
        const be = ending === 'm' || ending === 're' || (ending === 's' && !perfect);
        segments.push({ text: tok.text, role: be ? 'Subject + Be' : 'Subject + Helper' });
        afterBe = be;
        clauseHasVerb = true;
        prevRole = 'Helper';
        i += 1;
        continue;
      }

      // 0. Adverb of Time multi-word phrases
      // e.g., "since 2027", "since yesterday", "since last year", "in 2020", "on Monday", "at 7 pm", "by tomorrow"
      if (
        (lower === 'since' || lower === 'in' || lower === 'on' || lower === 'at' || lower === 'by' || lower === 'until' || lower === 'before' || lower === 'after') &&
        nextTok
      ) {
        if (isTimeExprToken(nextTok.lower)) {
          const phrase = [tok.text, nextTok.text];
          let step = 2;
          if (next2Tok && (next2Tok.lower === 'am' || next2Tok.lower === 'pm' || isYearToken(next2Tok.lower))) {
            phrase.push(next2Tok.text);
            step = 3;
          }
          segments.push({ text: phrase.join(' '), role: 'Adverb of Time' });
          prevRole = 'Adverb';
          i += step;
          continue;
        }
        if (
          (nextTok.lower === 'last' || nextTok.lower === 'next' || nextTok.lower === 'this' || nextTok.lower === 'the') &&
          next2Tok &&
          isTimeExprToken(next2Tok.lower)
        ) {
          segments.push({
            text: `${tok.text} ${nextTok.text} ${next2Tok.text}`,
            role: 'Adverb of Time',
          });
          prevRole = 'Adverb';
          i += 3;
          continue;
        }
      }

      // e.g., "for 3 years", "for two hours", "for a week"
      if (
        lower === 'for' &&
        nextTok &&
        next2Tok &&
        (/^\d+$/.test(nextTok.lower) || ROLE_NUMBERS.has(nextTok.lower) || nextTok.lower === 'a' || nextTok.lower === 'an' || nextTok.lower === 'many' || nextTok.lower === 'several') &&
        ROLE_TIME_UNITS.has(next2Tok.lower)
      ) {
        segments.push({
          text: `${tok.text} ${nextTok.text} ${next2Tok.text}`,
          role: 'Adverb of Time',
        });
        prevRole = 'Adverb';
        i += 3;
        continue;
      }

      // e.g., "last week", "next month", "every day", "this morning"
      if (
        (lower === 'last' || lower === 'next' || lower === 'this' || lower === 'every') &&
        nextTok &&
        ROLE_TIME_UNITS.has(nextTok.lower)
      ) {
        segments.push({ text: `${tok.text} ${nextTok.text}`, role: 'Adverb of Time' });
        prevRole = 'Adverb';
        i += 2;
        continue;
      }

      // e.g., "two days ago", "3 years ago"
      if (
        (/^\d+$/.test(lower) || ROLE_NUMBERS.has(lower) || lower === 'a' || lower === 'an') &&
        nextTok &&
        ROLE_TIME_UNITS.has(nextTok.lower) &&
        next2Tok &&
        next2Tok.lower === 'ago'
      ) {
        segments.push({
          text: `${tok.text} ${nextTok.text} ${next2Tok.text}`,
          role: 'Adverb of Time',
        });
        prevRole = 'Adverb';
        i += 3;
        continue;
      }

      // Standalone time adverbs ("yesterday", "today", "tomorrow", "now") or standalone year ("2027")
      if (ROLE_TIME_ADVERBS.has(lower) || isYearToken(lower)) {
        segments.push({ text: tok.text, role: 'Adverb of Time' });
        prevRole = 'Adverb';
        i += 1;
        continue;
      }

      // 1. Conjunction resets clause state
      const demonstrative = (lower === 'this' || lower === 'that') && subjectPosition &&
        (nextIsHelper || (i === invertedSubjectIndex && (!nextTok || ARTICLES_DETERMINERS.has(nextTok.lower))));
      if (ROLE_CONJUNCTIONS.has(lower) && !demonstrative) {
        segments.push({ text: tok.text, role: 'Conjunction' });
        afterBe = false;
        clauseHasVerb = false;
        prevRole = 'Conjunction';
        i += 1;
        continue;
      }

      // 2. Preposition
      if (PREPOSITIONS_NOMINAL.has(lower) || lower === 'to' || lower === 'of' || lower === 'from' || lower === 'by' || lower === 'about' || lower === 'into' || lower === 'for' || lower === 'with') {
        afterBe = false;
        segments.push({ text: tok.text, role: 'Preposition' });
        prevRole = 'Preposition';
        i += 1;
        continue;
      }

      // 3. Helper (Be)
      if (ROLE_BE_HELPERS.has(lower)) {
        if (clauseStart) invertedSubjectIndex = i + 1;
        segments.push({ text: tok.text, role: 'Helper (Be)' });
        afterBe = true;
        clauseHasVerb = true;
        prevRole = 'Helper';
        i += 1;
        continue;
      }

      // 4. Other Helpers (do/does/did/have/has/had/modals)
      if (ROLE_OTHER_HELPERS.has(lower)) {
        // "have/has/had" without a following verb/adverb+verb acts as Main Verb (e.g. "I have a book")
        const isHave = lower === 'have' || lower === 'has' || lower === 'had';
        const nextIsVerbOrNot =
          nextTok &&
          (ROLE_BE_HELPERS.has(nextTok.lower) ||
            isLikelyVerbToken(nextTok.lower) ||
            nextTok.lower === 'not' ||
            (isLikelyAdverb(nextTok.lower) && next2Tok && isLikelyVerbToken(next2Tok.lower)));
        if (isHave && !clauseStart && !nextIsVerbOrNot) {
          segments.push({ text: tok.text, role: 'Main Verb' });
          clauseHasVerb = true;
          prevRole = 'Main Verb';
        } else {
          if (clauseStart) invertedSubjectIndex = i + 1;
          segments.push({ text: tok.text, role: 'Helper' });
          clauseHasVerb = true;
          prevRole = 'Helper';
        }
        i += 1;
        continue;
      }

      // Pronouns can follow the auxiliary in questions ("Are you ready?").
      if (ROLE_SUBJECT_PRONOUNS.has(lower) || demonstrative) {
        const role = subjectPosition ? 'Subject' : 'Object';
        segments.push({ text: tok.text, role });
        prevRole = role;
        i += 1;
        continue;
      }

      // 7. Object pronouns
      if (ROLE_OBJECT_PRONOUNS.has(lower) && !(lower === 'her' && nextTok && subjectPosition)) {
        segments.push({ text: tok.text, role: 'Object' });
        prevRole = 'Object';
        i += 1;
        continue;
      }

      // 8. Determiner + Noun phrase (e.g., "my father", "a teacher", "the market")
      const possessive = lower.endsWith("'s") && nextTok && !ARTICLES_DETERMINERS.has(nextTok.lower);
      if (ARTICLES_DETERMINERS.has(lower) || possessive) {
        const phraseTokens = [tok.text];
        let j = i + 1;
        // Include optional adjective(s) + head noun as long as next token is not a verb/helper/prep/conj
        while (j < tokens.length && tokens[j].isWord) {
          const w = tokens[j].lower;
          if (
            ROLE_BE_HELPERS.has(w) ||
            ROLE_OTHER_HELPERS.has(w) ||
            ROLE_CONJUNCTIONS.has(w) ||
            PREPOSITIONS_NOMINAL.has(w) ||
            w === 'to' ||
            w === 'of' ||
            w === 'from' ||
            w === 'with' ||
            w === 'for' ||
            ROLE_ADVERBS.has(w)
          ) {
            break;
          }
          // Stop if we already have >= 2 words and this word looks like a main verb before clauseHasVerb
          if (phraseTokens.length >= 2 && subjectPosition && isLikelyVerbToken(w) && !isLikelyAdjective(w)) {
            break;
          }
          phraseTokens.push(tokens[j].text);
          j += 1;
          // Possessives can introduce a head noun, e.g. "my uncle's car".
          if ((!isLikelyAdjective(w) && !w.endsWith("'s")) || phraseTokens.length >= 4) {
            break;
          }
        }
        const role = subjectPosition ? 'Subject' : 'Noun';
        segments.push({ text: phraseTokens.join(' '), role });
        if (!subjectPosition) afterBe = false;
        prevRole = role;
        i = j;
        continue;
      }

      // "The door is open" vs "I open the door", "I am late" vs "I arrive late".
      if (afterBe && isLikelyAdjective(lower) && !['here', 'there', 'away', 'home'].includes(lower)) {
        segments.push({ text: tok.text, role: 'Adjective' });
        afterBe = false;
        prevRole = 'Adjective';
        i += 1;
        continue;
      }

      // 9. Adverbs
      if (isLikelyAdverb(lower)) {
        segments.push({ text: tok.text, role: 'Adverb' });
        prevRole = 'Adverb';
        i += 1;
        continue;
      }

      // 10. Main Verb (after subject or helper, or infinitive after "to")
      if (
        isLikelyVerbToken(lower) &&
        (prevRole === 'Subject' || prevRole === 'Helper' || prevRole === 'Adverb' || prevRole === 'Preposition' || !clauseHasVerb)
      ) {
        // Avoid tagging a standalone noun/adjective before verb if next token is a helper (e.g. "water is cold")
        if (!clauseHasVerb && nextIsHelper) {
          segments.push({ text: tok.text, role: 'Subject' });
          prevRole = 'Subject';
        } else {
          segments.push({ text: tok.text, role: 'Main Verb' });
          clauseHasVerb = true;
          afterBe = false;
          prevRole = 'Main Verb';
        }
        i += 1;
        continue;
      }

      // 11. Adjectives & Numbers
      const languageNoun = lower === 'english' && (!nextTok || isTimeExprToken(nextTok.lower) ||
        PREPOSITIONS_NOMINAL.has(nextTok.lower) || nextTok.lower === 'every');
      if (isLikelyAdjective(lower) && !languageNoun && !(lower === 'home' && prevRole === 'Preposition')) {
        segments.push({ text: tok.text, role: 'Adjective' });
        prevRole = 'Adjective';
        i += 1;
        continue;
      }

      // 12. Fallback: before verb = Subject, after verb = Noun
      const fallbackRole = subjectPosition ? 'Subject' : 'Noun';
      segments.push({ text: tok.text, role: fallbackRole });
      prevRole = fallbackRole;
      i += 1;
    }

    return segments;
  });
}
