import { questions } from "@/data/content";
import { dailyQuestions } from "@/data/daily";

/*
 * Syllabus keyword matcher and role-aware study/website helpers.
 * Looks for the sample question that shares the most words with what the student
 * typed and returns that question's own explanation. Also provides study-topic
 * classification for students and BoardPrep website help for staff.
 */
export type TutorCommand = "steps" | "explain" | null;
export type TutorUserRole = "student" | "teacher" | "admin";
export type SyllabusEntry = { text: string; answer: string; classLevel: 10 | 12 };
export type SyllabusMatch = { entry: SyllabusEntry; score: number };

/** Shown only when the AI cannot be reached, so just the built-in study answers are available. */
export const STUDENT_STUDY_ONLY_REPLY =
  "The AI is not reachable right now, so I can only answer study questions from my built-in notes. Please try again in a moment.";

const pool: SyllabusEntry[] = [
  ...questions.flatMap((q) => {
    const answer = q.explanation ?? q.sampleAnswer;
    return answer ? [{ text: q.text, answer, classLevel: q.classLevel }] : [];
  }),
  ...dailyQuestions.map((q) => ({ text: q.text, answer: q.sampleAnswer, classLevel: q.classLevel })),
];

const SKIP = new Set([
  "the", "and", "for", "are", "was", "what", "why", "how", "does", "did",
  "with", "that", "this", "from", "into", "when", "which", "explain", "give",
  "tell", "about", "can", "you", "your", "its", "has", "have", "who", "not", "steps",
]);

// words of 3 letters or more, plus short ones that hold a number (2x, 14), which carry the meaning in maths
export const wordsOf = (s: string) =>
  (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => (w.length >= 3 || /\d/.test(w)) && !SKIP.has(w)
  );

/** Splits a leading `/steps` or `/explain` off the question. */
export function parseCommand(raw: string): { command: TutorCommand; question: string } {
  const m = /^\s*\/(steps|explain)\b\s*/i.exec(raw);
  if (!m) return { command: null, question: raw.trim() };
  return { command: m[1].toLowerCase() as "steps" | "explain", question: raw.slice(m[0].length).trim() };
}

/** Best-matching entries (score of 2 or more shared words) for the class, best first. */
export function findMatches(question: string, classLevel: 10 | 12, limit = 3): SyllabusMatch[] {
  const asked = new Set(wordsOf(question));
  const found: SyllabusMatch[] = [];
  for (const entry of pool) {
    if (entry.classLevel !== classLevel) continue;
    const have = new Set(wordsOf(entry.text));
    let score = 0;
    asked.forEach((w) => {
      if (have.has(w)) score += 1;
    });
    if (score >= 2) found.push({ entry, score });
  }
  return found.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Numbered steps: one per sentence of the explanation. */
export function formatSteps(answer: string): string {
  const parts = answer
    .split(/(?<=[.!?])\s+|\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return answer;
  return parts.map((p, i) => `Step ${i + 1}: ${p}`).join("\n");
}

export type SyllabusReply = { text: string; matched: boolean };

export function answerFromSyllabus(question: string, classLevel: 10 | 12, command: TutorCommand = null): SyllabusReply {
  const best = findMatches(question, classLevel, 1)[0];
  if (!best) {
    return {
      matched: false,
      text: "I do not have a sample answer for that yet, so I will not guess. You can save it as a doubt for a teacher.",
    };
  }
  let body = best.entry.answer;
  if (command === "steps") body = formatSteps(body);
  else if (command === "explain") body = `In simple words: ${body}`;
  return { matched: true, text: `${body}\n\nThis comes from the sample question: "${best.entry.text}"` };
}

/** A few starter questions for the chosen class. */
export function starterQuestions(classLevel: 10 | 12, count = 3): string[] {
  return pool
    .filter((e) => e.classLevel === classLevel)
    .slice(0, count)
    .map((e) => e.text);
}

/** Starter questions tailored for teachers (website help + academic prompts). */
export function teacherStarterQuestions(count = 4): string[] {
  return [
    "Where do I upload revision PDFs?",
    "How do I create and publish a mock test?",
    "How do I schedule Question of the Day?",
    "Where can I answer or discard student doubts?",
  ].slice(0, count);
}

/** Starter questions for admins (admin-panel guidance plus teacher tools). */
export function adminStarterQuestions(count = 4): string[] {
  return [
    "Where do I manage users and roles?",
    "Where can I update the syllabus and chapters?",
    "Where do I manage storage and uploaded content?",
    "How do I review student doubts and AI activity?",
  ].slice(0, count);
}

/**
 * Detects whether a prompt is asking about how to use or manage the BoardPrep website
 * (uploading revision PDFs, publishing mock tests, scheduling QOTD, posting announcements, etc.).
 */
export function isWebsiteHelpQuestion(rawQuestion: string): boolean {
  const q = rawQuestion.toLowerCase().trim();
  if (!q) return false;

  const websitePatterns = [
    /\b(upload|add|delete|remove|manage|publish|post|schedule)\b.*\b(revision|sheet|pdf|mock|test|qotd|question of the day|announcement|notice|doubt|video|paper|book)\b/i,
    /\b(where|how)\b.*\b(upload|revision|pdf|sheet|mock test|announcement|qotd|question of the day|student doubt|teacher dashboard|teacher hub|admin panel|class report|content request)\b/i,
    /\b(revision\s*(?:pdf|sheet)|mock\s*test|question\s*of\s*the\s*day|teacher\s*(?:dashboard|hub|view)|student\s*view|admin\s*panel|class\s*report|content\s*request)\b.*\b(upload|where|how|find|open|page|tab|section|bucket|website|portal|app|boardprep)\b/i,
    /\b(website|boardprep|portal|dashboard|platform)\b.*\b(help|guide|where|how|upload|navigate|use|feature)\b/i,
    /\bwhere\s+(?:to|can\s+i|do\s+i|should\s+i)\s+(?:upload|post|create|add|publish|schedule|check|see|view|find)\b/i,
  ];

  return websitePatterns.some((rx) => rx.test(q));
}

/**
 * Answers teacher questions about BoardPrep website features and navigation.
 * Returns null if the question is not about the website.
 */
export function answerWebsiteHelp(rawQuestion: string): string | null {
  const q = rawQuestion.toLowerCase().trim();
  if (!isWebsiteHelpQuestion(q)) return null;

  // 1. Revision Sheet PDFs & Videos
  if (/\b(revision|pdf|sheet|video|bucket)\b/.test(q)) {
    return [
      "**Where & How to Upload Revision PDFs:**",
      "1. Open the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)) and click **Upload Revision Sheets** ([/teacher/revision](/teacher/revision)), or go to [/teacher/upload](/teacher/upload).",
      "2. Select the target class (**Class 10** or **Class 12** - assigned to all students of that class).",
      "3. Pick the **Subject** and **Chapter**, and optionally enter a custom **Revision Sheet Title**.",
      "4. Under **Select Revision Sheet PDF**, choose your `.pdf` file and click **Upload Revision Sheet for Class 10/12**.",
      "5. Your PDF is stored in the `REVISION_SHEETS` bucket and listed under **Uploaded Revision Sheets**, where you can **View PDF** or **Delete** it anytime. You can also attach a chapter video in the **Revision Sheet Video** section on [/teacher/revision](/teacher/revision).",
    ].join("\n");
  }

  // 2. Mock Tests
  if (/\b(mock|timed\s*test|create\s*test|publish\s*test)\b/.test(q)) {
    return [
      "**Where & How to Upload Mock Tests:**",
      "1. From the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)), click **Upload Mock Tests** ([/teacher/mock](/teacher/mock)) or open [/teacher/upload](/teacher/upload).",
      "2. Select **Class 10** or **Class 12** (shared with all students in that class across all sections).",
      "3. Choose the **Subject**, **Primary Chapter / Topic**, enter a **Mock Test Title**, and set **Time Allowed** (5 to 30 minutes).",
      "4. Add **1 to 15 questions**. Toggle each question between **MCQ** (2-4 options; select the radio button for the correct answer) and **Subjective** (enter the Teacher's Reference Answer so the AI can grade student responses proportionally).",
      "5. Click **Publish Mock Test**. You can view or remove published mock papers at the bottom of the page.",
    ].join("\n");
  }

  // 3. Question of the Day (QOTD)
  if (/\b(qotd|question\s*of\s*the\s*day|daily\s*question|schedule\s*question)\b/.test(q)) {
    return [
      "**Where & How to Schedule Question of the Day (QOTD):**",
      "1. Go to the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)) and click **Question of the Day** ([/teacher/qotd](/teacher/qotd)).",
      "2. Click the **+ Schedule Question** button.",
      "3. Select a **Subject** (or click **+ Add New Subject**), choose **Class 10** or **Class 12**, and pick the **Scheduled Date** (Today, Tomorrow, +2 Days, +5 Days, or any date).",
      "4. Choose **Subjective (AI Evaluated)** or **Multiple Choice (MCQ)**, fill in the question text and model answer/options, and save.",
    ].join("\n");
  }

  // 4. Announcements
  if (/\b(announcement|notice|pin|alert|reminder)\b/.test(q)) {
    return [
      "**Where & How to Post Class Announcements:**",
      "1. From the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)), open **Announcements** ([/teacher/announcements](/teacher/announcements)).",
      "2. Enter the **Announcement Title** and **Announcement Message**.",
      "3. Choose the **Priority Level** (*Normal*, *Urgent*, or *Low*) and **Target Audience** (*All Classes*, *Class 10*, or *Class 12*).",
      "4. Optionally set an **Expiration Date** and check **Pin to top of student dashboard**, then click **Publish Announcement**.",
    ].join("\n");
  }

  // 5. Student Doubts
  if (/\b(doubt|student\s*question|resolve|discard)\b/.test(q)) {
    return [
      "**Where & How to Manage Student Doubts:**",
      "1. From the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)), click **Student Doubts** ([/teacher/doubts](/teacher/doubts)).",
      "2. Filter doubts by **Pending**, **Resolved**, **Discarded**, or **All**.",
      "3. Click **Answer Doubt** (or **Edit Answer**), type your explanation, and click **Answer & Resolve**.",
      "4. To dismiss spam or off-topic doubts, click **Discard / Dismiss**, enter an optional reason, and click **Confirm Discard**.",
    ].join("\n");
  }

  // 6. Class Reports
  if (/\b(report|score|analytics|completion|weak\s*chapter|participation)\b/.test(q)) {
    return [
      "**Where to View Class Reports & Weak Chapters:**",
      "1. From the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)), click **Class Reports** ([/teacher/reports](/teacher/reports)).",
      "2. Review the **Who did what** table for student participation and average scores across Question of the Day, Mock Tests, Revision Sheets, and PYQ practice.",
      "3. Check **Chapters needing attention** (chapters where students scored under 60%) and click **Assign revision**.",
    ].join("\n");
  }

  // 7. Content Requests / PYQ / Books
  if (/\b(request|book|pyq|previous\s*year|admin)\b/.test(q)) {
    return [
      "**Where to Request Books, PYQ Papers, or Admin Uploads:**",
      "1. From the **Teacher Hub** ([/teacher/dashboard](/teacher/dashboard)), open **Content Requests** ([/teacher/requests](/teacher/requests)).",
      "2. Choose **Digital book**, **PYQ paper**, or **Mock test**, select the class, describe the book name/year/chapter, and click **Send request**.",
      "3. If you have admin access, you can also manage curriculum, users, and storage buckets directly from the **Admin Panel** ([/admin](/admin)).",
    ].join("\n");
  }

  // 8. General Teacher Hub & Navigation Overview
  return [
    "**BoardPrep Teacher Hub Guide ([/teacher/dashboard](/teacher/dashboard)):**",
    "- **Upload Revision PDFs & Videos:** Open [Upload Revision Sheets](/teacher/revision) (or [/teacher/upload](/teacher/upload)) to upload chapter PDFs to `REVISION_SHEETS` for Class 10 or 12.",
    "- **Upload Mock Tests:** Open [Upload Mock Tests](/teacher/mock) to publish timed MCQ and AI-graded subjective papers (1-15 questions, 5-30 mins).",
    "- **Question of the Day:** Open [Question of the Day](/teacher/qotd) to schedule daily MCQ or AI-evaluated subjective questions ahead of time.",
    "- **Student Doubts:** Open [Student Doubts](/teacher/doubts) to answer, resolve, or discard student doubts.",
    "- **Announcements:** Open [Announcements](/teacher/announcements) to post, pin, or schedule class notices.",
    "- **Class Reports & Requests:** Open [Class Reports](/teacher/reports) for participation stats or [Content Requests](/teacher/requests) to request books/PYQs from the admin.",
    "- **Switch View:** Use **Switch to Student View** in the top banner to preview [/student/dashboard](/student/dashboard).",
  ].join("\n");
}

/** Admin-specific navigation help; does not perform actions or bypass app permissions. */
export function answerAdminWebsiteHelp(rawQuestion: string): string | null {
  const q = rawQuestion.toLowerCase().trim();
  if (!/\b(admin|dashboard|panel|manage|review|open|where|how|find|update|edit|create|assign|configure|access|view|list)\b/.test(q)) {
    return null;
  }

  if (/\b(user|users|account|accounts|role|roles|permission|permissions)\b/.test(q)) {
    return "**Users & Roles:** Open [User & Role Manager](/admin/users) to review accounts and manage role assignments. The actions available there are controlled by your signed-in account's permissions.";
  }
  if (/\b(curriculum|syllabus|chapter|chapters|subject|subjects)\b/.test(q)) {
    return "**Syllabus & Chapters:** Open [Syllabus & Chapters Manager](/admin/curriculum) to manage curriculum subjects, chapters, and chapter keywords.";
  }
  if (/\b(storage|bucket|buckets|file|files|content)\b/.test(q)) {
    return "**Storage & Content:** Open [Storage & Content Audit Hub](/admin/storage) to review and manage stored content and storage buckets.";
  }
  if (/\b(announcement|announcements|notice|notices)\b/.test(q)) {
    return "**Announcements:** Open [Announcements Manager](/admin/announcements) to manage platform announcements.";
  }
  if (/\b(doubt|doubts|ai audit|ai activity|telemetry)\b/.test(q)) {
    return "**Doubts & AI Audit:** Open [Doubts & AI Audit](/admin/doubts) to review student doubts and AI activity.";
  }
  if (/\b(admin|dashboard|panel|control center)\b/.test(q)) {
    return [
      "**Admin Control Center:** Open the [Admin Dashboard](/admin).",
      "- [Users & Roles](/admin/users) for user accounts and role assignments.",
      "- [Syllabus & Chapters](/admin/curriculum) for curriculum management.",
      "- [Announcements](/admin/announcements) for platform notices.",
      "- [Storage & Content](/admin/storage) for stored content.",
      "- [Doubts & AI Audit](/admin/doubts) for student doubts and AI activity.",
    ].join("\n");
  }
  return null;
}

const ACADEMIC_CONTEXT_WORDS =
  /\b(math|maths|mathematics|science|physics|chemistry|biology|history|geography|civics|economics|politics|political|english|hindi|sanskrit|computer|python|sql|html|css|algorithm|artificial intelligence|cbse|ncert|board exam|syllabus|chapter|theorem|formula|equation|solve|derive|derivation|prove|proof|calculate|find the|value of|simplify|factorise|factorize|differentiate|derivative|integrate|integral|matrix|matrices|determinant|vector|probability|statistics|mean|median|mode|variance|standard deviation|trigonometry|sin|cos|tan|cosec|sec|cot|triangle|circle|area|volume|surface area|perimeter|polynomial|quadratic|linear|arithmetic progression|geometric progression|coordinate|geometry|logarithm|exponent|fraction|ratio|proportion|percentage|interest|profit|loss|speed|velocity|acceleration|force|mass|momentum|energy|work|power|pressure|density|gravity|gravitation|newton|ohm|current|voltage|resistance|circuit|magnetic|magnetism|lens|mirror|refraction|reflection|focal length|prism|spectrum|wave|frequency|wavelength|sound|heat|temperature|thermodynamics|atom|molecule|electron|proton|neutron|valency|periodic table|element|compound|reaction|chemical|acid|base|salt|ph|oxidation|reduction|redox|metal|non-metal|carbon|hydrocarbon|alkane|alkene|alkyne|functional group|isomer|mole|molarity|electrochemistry|kinetics|equilibrium|solution|colloid|cell|tissue|organ|photosynthesis|respiration|digestion|excretion|circulation|heart|blood|neuron|nervous|hormone|reproduction|genetics|dna|rna|chromosome|mendel|evolution|ecosystem|environment|food chain|biodiversity|mitosis|meiosis|nationalism|revolution|industrialization|democracy|federalism|constitution|parliament|judiciary|agriculture|resources|minerals|manufacturing|globalization|gdp|inflation|money|credit|bank|sector|grammar|tense|noun|pronoun|verb|adjective|adverb|preposition|conjunction|active voice|passive voice|direct speech|indirect speech|narration|essay|letter writing|notice writing|comprehension|poem|poet|author|summary|character sketch|metaphor|simile|alliteration|sandhi|samas|alankar|pratyay|upsarg|vibhakti|dhatu|shabd|study|studying|revision|exam|homework|doubt|concept|definition|define|difference between|short note)\b/i;

const MATH_EXPRESSION_PATTERN =
  /(?:\d+\s*[xXyYzZ]\b|\b[xXyYzZ]\s*\^\s*\d+|\b\d+\s*[+\-*/=^]\s*\d+|√|\\frac|\\sqrt|\b(?:lhs|rhs)\b)/i;

const OFF_TOPIC_PATTERNS = [
  // Video games & gaming
  /\b(minecraft|gta|grand theft auto|valorant|pubg|bgmi|free fire|fortnite|roblox|call of duty|warzone|apex legends|clash of clans|clash royale|brawl stars|geometry dash|genshin|elden ring|cyberpunk|playstation|ps4|ps5|xbox|nintendo|steam|epic games|cheat code|mod menu|aimbot|hypixel|pikanetwork|donutsmp)\b/i,
  // Movies, series, anime, entertainment, gossip
  /\b(movie|movies|film|netflix|amazon prime|hotstar|disney|bollywood|hollywood|tollywood|actor|actress|celebrity|box office|trailer|spoiler|web series|tv show|sitcom|anime|manga|naruto|one piece|dragon ball|attack on titan|jujutsu kaisen|demon slayer|avengers|marvel|dc comics|batman|spiderman|superman|iron man|k-drama|bigg boss|oscar|grammy)\b/i,
  // Sports & match results (unless math/physics word problem)
  /\b(ipl|world cup|t20|odi|test match|fifa|premier league|la liga|champions league|nba|wwe|olympics|virat kohli|ms dhoni|rohit sharma|sachin tendulkar|messi|ronaldo|neymar|mbappe|who won the match|live score|cricket score|football score|fantasy team|dream11)\b/i,
  // Jokes, pranks, memes, dating, astrology, recipes, lifestyle, crypto
  /\b(tell me a joke|crack a joke|funny joke|jokes|meme|memes|roast me|prank|girlfriend|boyfriend|crush|dating|love tip|pickup line|marriage|breakup|horoscope|zodiac|astrology|tarot|palmistry|recipe|how to cook|how to make pizza|how to make pasta|how to make maggi|biryani|burger|cake recipe|bitcoin|ethereum|dogecoin|crypto|nft|stock tip|betting|gambling|casino|shopping|iphone|samsung galaxy|lamborghini|ferrari|bugatti)\b/i,
  // Non-academic personal/social chit-chat
  /^\s*(hi+|hello+|hey+|yo+|sup|what'?s up|wassup|good morning|good afternoon|good evening|good night|how are you|how r u|who are you|what is your name|are you human|are you a bot|are you single|i am bored|sing a song|rap for me|tell me a story|do you like me)\s*[?!.]*\s*$/i,
];

/**
 * Checks whether a question is clearly off-topic (non-study) for a student.
 */
export function isClearlyOffTopicForStudent(rawQuestion: string): boolean {
  const q = rawQuestion.trim();
  if (!q) return true;

  // Website administration / teacher tool questions are for teachers, not student study
  if (isWebsiteHelpQuestion(q)) return true;

  const hasAcademicContext =
    ACADEMIC_CONTEXT_WORDS.test(q) || MATH_EXPRESSION_PATTERN.test(q);

  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(q)) {
      // Allow legitimate math/physics word problems that mention a sport or object
      // ONLY if they contain clear mathematical/scientific problem terms and aren't gaming/movie/joke queries.
      if (hasAcademicContext && !/\b(minecraft|gta|valorant|pubg|free fire|fortnite|roblox|netflix|bollywood|hollywood|tell me a joke|roast me|girlfriend|boyfriend|bitcoin)\b/i.test(q)) {
        return false;
      }
      return true;
    }
  }

  return false;
}

/**
 * Checks whether a question is study-related for a student.
 */
export function isStudyRelatedQuestion(rawQuestion: string): boolean {
  const q = rawQuestion.trim();
  if (!q) return false;
  if (isClearlyOffTopicForStudent(q)) return false;

  if (ACADEMIC_CONTEXT_WORDS.test(q) || MATH_EXPRESSION_PATTERN.test(q)) {
    return true;
  }

  // Also check if it matches any syllabus question in either Class 10 or 12
  if (findMatches(q, 10, 1).length > 0 || findMatches(q, 12, 1).length > 0) {
    return true;
  }

  return false;
}

/**
 * Fallback study responder when Gemini API key is not configured on the server
 * and the student asks a valid study-related question not in the small sample bank.
 */
export function answerBuiltInStudyQuestion(
  question: string,
  classLevel: 10 | 12,
  command: TutorCommand = null
): SyllabusReply | null {
  // First check both class levels in the sample pool
  const primary = findMatches(question, classLevel, 1)[0];
  const secondary = primary ?? findMatches(question, classLevel === 10 ? 12 : 10, 1)[0];
  if (secondary) {
    let body = secondary.entry.answer;
    if (command === "steps") body = formatSteps(body);
    else if (command === "explain") body = `In simple words: ${body}`;
    return {
      matched: true,
      text: `${body}\n\nThis comes from the sample question: "${secondary.entry.text}"`,
    };
  }

  if (!isStudyRelatedQuestion(question)) {
    return null;
  }

  const q = question.toLowerCase();

  const builtInTopics: { test: RegExp; answer: string }[] = [
    {
      test: /\b(photosynthesis|chlorophyll|stomata)\b/i,
      answer:
        "**Photosynthesis** is the process by which green plants synthesize food (glucose) from carbon dioxide and water using sunlight in the presence of chlorophyll. The balanced chemical equation is: 6CO2 + 6H2O -> C6H12O6 + 6O2. It takes place in the chloroplasts of leaf cells.",
    },
    {
      test: /\b(ohm'?s\s*law|v\s*=\s*i\s*r|resistance|resistivity)\b/i,
      answer:
        "**Ohm's Law** states that at constant temperature, the electric current (I) flowing through a conductor is directly proportional to the potential difference (V) across its ends: **V = I × R**, where R is the resistance measured in Ohms (Ω).",
    },
    {
      test: /\b(quadratic\s*formula|quadratic\s*equation|discriminant|b\^2\s*-\s*4ac)\b/i,
      answer:
        "For a standard quadratic equation **ax² + bx + c = 0** (where a ≠ 0), the roots are given by the **Quadratic Formula**: **x = (-b ± √(b² - 4ac)) / (2a)**. The term **D = b² - 4ac** is the discriminant: if D > 0, there are two distinct real roots; if D = 0, two equal real roots; if D < 0, no real roots.",
    },
    {
      test: /\b(pythagoras|pythagorean|hypotenuse)\b/i,
      answer:
        "**Pythagoras Theorem:** In a right-angled triangle, the square of the hypotenuse is equal to the sum of the squares of the other two sides: **Hypotenuse² = Base² + Perpendicular²** (c² = a² + b²).",
    },
    {
      test: /\b(newton'?s|laws?\s*of\s*motion|inertia|f\s*=\s*m\s*a)\b/i,
      answer:
        "**Newton's Three Laws of Motion:**\n1. **First Law (Inertia):** An object remains at rest or in uniform motion unless acted upon by an unbalanced external force.\n2. **Second Law:** Force equals mass times acceleration (**F = m × a**).\n3. **Third Law:** For every action, there is an equal and opposite reaction.",
    },
    {
      test: /\b(trigonometry|sin|cos|tan|identit(?:y|ies))\b/i,
      answer:
        "**Key Trigonometric Ratios & Identities:** In a right triangle, **sin θ = Opposite / Hypotenuse**, **cos θ = Adjacent / Hypotenuse**, and **tan θ = Opposite / Adjacent = sin θ / cos θ**. The three fundamental Pythagorean identities are: **sin²θ + cos²θ = 1**, **1 + tan²θ = sec²θ**, and **1 + cot²θ = cosec²θ**.",
    },
    {
      test: /\b(arithmetic\s*progression|nth\s*term|sum\s*of\s*ap)\b/i,
      answer:
        "**Arithmetic Progression (AP):** A sequence with first term *a* and common difference *d*. The *n*th term is **a_n = a + (n - 1)d**, and the sum of the first *n* terms is **S_n = (n/2) × [2a + (n - 1)d]** or **S_n = (n/2) × (a + l)**.",
    },
    {
      test: /\b(acid|base|salt|ph\s*scale|neutralization|neutralisation)\b/i,
      answer:
        "**Acids, Bases, and Salts:** Acids release H+ ions in aqueous solution (pH < 7) and turn blue litmus red. Bases release OH- ions (pH > 7) and turn red litmus blue. When an acid reacts with a base, they undergo **neutralization** to form a salt and water: **Acid + Base -> Salt + H2O**.",
    },
    {
      test: /\b(french\s*revolution|nationalism\s*in\s*europe|non-cooperation|civil\s*disobedience|federalism|power\s*sharing)\b/i,
      answer:
        "In **CBSE Social Science**, focus on structuring your answer into clear points: (1) Background & Causes, (2) Key Events / Features with dates and leaders, and (3) Impact / Significance. Writing 3 to 5 bulleted points with underlined keywords helps secure full marks in board exams.",
    },
  ];

  for (const item of builtInTopics) {
    if (item.test.test(q)) {
      let body = item.answer;
      if (command === "steps") body = formatSteps(body);
      else if (command === "explain") body = `In simple words: ${body}`;
      return { matched: true, text: body };
    }
  }

  return {
    matched: true,
    text: `Here is a study tip for your Class ${classLevel} question: Break the problem into given data, relevant CBSE/NCERT formula or concept, and step-by-step substitution. (Connect a Gemini API key on the server for full AI-generated solutions to any study question, or use /steps and /explain on syllabus problems.)`,
  };
}
