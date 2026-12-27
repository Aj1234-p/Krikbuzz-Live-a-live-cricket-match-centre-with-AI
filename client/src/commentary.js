// Commentary in three languages, built from the ball data only (so it can never invent anything).
// English uses the server's AI line when it has arrived; Hindi and Hinglish use the templates below.

export const LANGS = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'hinglish', label: 'Hinglish' },
];

// Player names are fixed by the simulator, so Hindi can show them in Devanagari
const NAMES_HI = {
  'A. Verma': 'ए. वर्मा', 'K. Rao': 'के. राव', 'S. Iyer': 'एस. अय्यर', 'M. Khan': 'एम. खान', 'R. Das': 'आर. दास',
  'P. Nair': 'पी. नायर', 'V. Menon': 'वी. मेनन', 'T. Singh': 'टी. सिंह', 'D. Patel': 'डी. पटेल', 'N. Bose': 'एन. बोस', 'J. Reddy': 'जे. रेड्डी',
  'R. Kulkarni': 'आर. कुलकर्णी', 'F. Ali': 'एफ. अली', 'O. Dsouza': 'ओ. डिसूज़ा', 'Y. Mehta': 'वाई. मेहता', 'Z. Ahmed': 'ज़ेड. अहमद',
  'I. Basu': 'आई. बसु', 'Q. Thomas': 'क्यू. थॉमस', 'U. Gill': 'यू. गिल', 'E. Roy': 'ई. रॉय', 'X. Sinha': 'एक्स. सिन्हा', 'W. Chopra': 'डब्ल्यू. चोपड़ा',
};
export const playerName = (name, lang) => (lang === 'hi' && NAMES_HI[name]) || name || '';

export function kindOf(b) {
  if (b.wicket) return 'wicket';
  if (b.extraType === 'wide') return 'wide';
  if (b.extraType === 'noball') return 'noball';
  if (b.runs === 6) return 'six';
  if (b.runs === 4) return 'four';
  if (!b.runs) return 'dot';
  return 'runs';
}

// Each kind has a few wordings; the ball's seq picks one, so the feed does not repeat itself
const TEMPLATES = {
  en: {
    wicket: [({ bowler, batter }) => `${bowler} strikes! ${batter} is out.`],
    wide: [({ bowler }) => `Wide ball from ${bowler}. One extra run.`],
    noball: [({ bowler }) => `No-ball from ${bowler}. One extra run.`],
    six: [({ batter, bowler }) => `${batter} hits ${bowler} for six!`],
    four: [({ batter, bowler }) => `Four! ${batter} finds the boundary off ${bowler}.`],
    dot: [({ batter, bowler }) => `Dot ball. ${bowler} keeps it tight to ${batter}.`],
    runs: [({ batter, bowler, runs }) => `${batter} takes ${runs} run${runs === 1 ? '' : 's'} off ${bowler}.`],
  },
  hi: {
    wicket: [
      ({ bowler, batter }) => `विकेट! ${bowler} ने ${batter} को आउट कर दिया।`,
      ({ bowler, batter }) => `${batter} पवेलियन लौटे! गेंदबाज़ ${bowler} को मिली कामयाबी।`,
    ],
    wide: [({ bowler }) => `${bowler} की गेंद वाइड। एक अतिरिक्त रन।`],
    noball: [({ bowler }) => `${bowler} की नो-बॉल। एक अतिरिक्त रन।`],
    six: [
      ({ batter, bowler }) => `छक्का! ${batter} ने ${bowler} की गेंद सीमा रेखा के पार भेज दी।`,
      ({ batter, bowler }) => `क्या शॉट है! ${batter} का ${bowler} पर ज़ोरदार छक्का।`,
    ],
    four: [
      ({ batter, bowler }) => `चौका! ${batter} ने ${bowler} की गेंद पर शानदार शॉट खेला।`,
      ({ batter, bowler }) => `${batter} ने ${bowler} को सीमा रेखा तक पहुँचाया। चार रन!`,
    ],
    dot: [
      ({ batter, bowler }) => `डॉट बॉल। ${bowler} ने ${batter} को रन नहीं लेने दिया।`,
      ({ batter, bowler }) => `${bowler} की कसी हुई गेंद, ${batter} कोई रन नहीं बना सके।`,
    ],
    runs: [({ batter, bowler, runs }) => `${batter} ने ${bowler} की गेंद पर ${runs} रन लिए।`],
  },
  hinglish: {
    wicket: [
      ({ bowler, batter }) => `Wicket! ${bowler} ne ${batter} ko out kar diya.`,
      ({ bowler, batter }) => `${batter} pavilion laute! Gendbaaz ${bowler} ko kamyabi mili.`,
    ],
    wide: [({ bowler }) => `${bowler} ki ball wide. Ek extra run.`],
    noball: [({ bowler }) => `${bowler} ki no-ball. Ek extra run.`],
    six: [
      ({ batter, bowler }) => `Chhakka! ${batter} ne ${bowler} ki ball boundary ke paar bhej di.`,
      ({ batter, bowler }) => `Kya shot hai! ${batter} ka ${bowler} par zordaar chhakka.`,
    ],
    four: [
      ({ batter, bowler }) => `Chauka! ${batter} ne ${bowler} ki ball par shandaar shot khela.`,
      ({ batter, bowler }) => `${batter} ne ${bowler} ko boundary tak pahunchaya. Chaar run!`,
    ],
    dot: [
      ({ batter, bowler }) => `Dot ball. ${bowler} ne ${batter} ko run nahi lene diya.`,
      ({ batter, bowler }) => `${bowler} ki kasi hui ball, ${batter} koi run nahi bana sake.`,
    ],
    runs: [({ batter, bowler, runs }) => `${batter} ne ${bowler} ki ball par ${runs} run liye.`],
  },
};

// The line shown (and read aloud) for one ball
export function commentaryLine(b, lang = 'en') {
  if (lang === 'en' && b.commentary) return b.commentary; // the server's AI/template line
  const options = (TEMPLATES[lang] || TEMPLATES.en)[kindOf(b)];
  const make = options[(b.seq || 0) % options.length];
  return make({ batter: playerName(b.batter, lang), bowler: playerName(b.bowler, lang), runs: b.runs || 0 });
}

const LABELS = {
  en: { wicket: 'WICKET', wide: 'WIDE', noball: 'NO-BALL', six: 'SIX', four: 'FOUR', dot: 'DOT BALL', runs: (n) => `${n} RUN${n === 1 ? '' : 'S'}` },
  hi: { wicket: 'विकेट', wide: 'वाइड', noball: 'नो-बॉल', six: 'छक्का', four: 'चौका', dot: 'डॉट बॉल', runs: (n) => `${n} रन` },
  hinglish: { wicket: 'WICKET', wide: 'WIDE', noball: 'NO-BALL', six: 'CHHAKKA', four: 'CHAUKA', dot: 'DOT BALL', runs: (n) => `${n} RUN` },
};
export function kindLabel(b, lang = 'en') {
  const set = LABELS[lang] || LABELS.en;
  const kind = kindOf(b);
  return kind === 'runs' ? set.runs(b.runs || 0) : set[kind];
}
