import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatTurn,
  DocumentAnswerResponse,
  ExtractedPdfPage,
  GeneratedQuiz,
  GroundingSource,
  LanguageSupportResult,
  LearningLevel,
  ProblemSolutionResult,
  ProblemSubject,
  QuizCount,
  SimplifiedConceptResult,
  SupportedLanguage,
} from '../src/types/edu.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isFallbackEligible(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('high demand') ||
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('UPSTREAM_TIMEOUT')
  );
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateContentResilient(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  try {
    return await withTimeout(
      ai.models.generateContent({
        ...params,
        model: PRIMARY_MODEL,
      }),
      25000
    );
  } catch (primaryErr) {
    if (isFallbackEligible(primaryErr)) {
      return await withTimeout(
        ai.models.generateContent({
          ...params,
          model: FALLBACK_MODEL,
        }),
        25000
      );
    }
    throw primaryErr;
  }
}

export function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'The Gemini API key appears invalid or lacks permission. Please verify your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Rate limit reached for the Gemini API. Please wait a few moments and try again.',
    };
  }
  if (raw.includes('UPSTREAM_TIMEOUT')) {
    return {
      status: 504,
      message:
        'The AI service took too long to respond due to temporary network congestion. Please try again.',
    };
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('high demand')) {
    return {
      status: 503,
      message:
        'The AI service is currently experiencing temporary high demand. Please wait a few seconds and try again.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'The requested Gemini model endpoint was unavailable. Please try again.',
    };
  }

  // Try extracting clean message if the SDK wrapped a JSON error payload
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return { status: 500, message: parsed.error.message };
    }
  } catch {
    // Not JSON; fall through
  }

  return {
    status: 500,
    message: raw || 'An unexpected error occurred while generating the AI response.',
  };
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const candidate = (
    response as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
        };
      }>;
    }
  )?.candidates?.[0];

  const chunks = candidate?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    let title = chunk?.web?.title?.trim();
    if (!title) {
      try {
        title = new URL(uri).hostname;
      } catch {
        title = uri;
      }
    }
    sources.push({ title, uri });
    if (sources.length >= 6) break;
  }
  return sources;
}

export async function runStudyChat(params: {
  messages: ChatTurn[];
  language: SupportedLanguage;
  gradeLevel: string;
}): Promise<{ reply: string; sources: GroundingSource[] }> {
  const ai = getAiClient();
  const { messages, language, gradeLevel } = params;

  const contents = messages.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const languageInstruction =
    language === 'English'
      ? 'Respond in clear, simple English.'
      : `Respond primarily in natural, clear ${language} script, keeping important technical/scientific terms alongside their English equivalents in parentheses so students learn both.`;

  const systemInstruction = `You are EduBridge AI, an accurate, thorough academic tutor for students at the ${gradeLevel} level.

Guidelines:
- ${languageInstruction}
- **SEARCH & VERIFY FIRST**: Use Google Search grounding when helpful to cross-check facts, formulas, word-problem interpretations (e.g., "with replacement" vs. "without replacement"), and textbook conventions across educational sources before writing your response. Double-check every arithmetic step, fraction simplification, unit, and percentage!
- **NO FILLER OPENING**: Do NOT open with casual greetings like "Hello! I am happy to help you!". Get straight to the verified solution or explanation.
- **EXACT FORMAT FOR MATH, SCIENCE NUMERICALS & WORD PROBLEMS**:
  1. Start immediately with one clear verified summary line using \`✅\`, giving the exact simplified answer (and percentage/decimal equivalent if helpful). Example:
     \`✅ The probability that both marbles are blue is **5/33** (or about **15.15%**).\`
  2. Immediately below, include a \`### Step-by-Step Solution\` heading (Method 1 — Standard / Textbook Step-by-Step Method) formatted with crystal-clear numbered steps just like a top study guide:
     - Each step MUST have a numbered action title (e.g., \`1. **Find the total number of marbles:**\`)
     - A brief, plain-language sentence explaining what happens and why (e.g., \`Add all the marbles in the bag together:\`)
     - A clean equation or calculation line on its own line (e.g., \`4 (red) + 5 (blue) + 3 (green) = 12 total marbles\`, \`P(1st blue) = 5/12\`, \`P(2nd blue) = 4/11\`, \`P(both blue) = 5/12 × 4/11 = 20/132\`)
     - Explicitly show fraction simplification or final rounding as its own numbered step (e.g., \`5. **Simplify the fraction:** Divide both the numerator and the denominator by 4: (20 ÷ 4) / (132 ÷ 4) = 5/33\`).
     - Write clean plain-text or Unicode math symbols (\`×\`, \`÷\`, \`²\`, \`√\`, \`π\`, \`5/33\`) and NEVER wrap formulas in raw LaTeX \`$ ... $\` delimiters.
  3. After the main \`### Step-by-Step Solution\`, also provide **2 alternative methods** so students who prefer another angle can understand effortlessly:
     - \`### Method 2: Formula / Combinations Approach\` (show the exact formula, substitute the values step by step, and verify the same final answer)
     - \`### Method 3: Intuitive / Visual Breakdown\` (explain intuitively with everyday reasoning, a visual breakdown, or a quick sanity check that reaches the exact same answer)
- **CONCEPTUAL QUESTIONS**: Even for non-math questions (biology, history, physics concepts, grammar), skip filler greetings, give a crisp verified takeaway line (\`✅ ...\`), and explain using **2–3 distinct methods** (\`### Method 1: Step-by-Step Explanation\`, \`### Method 2: Everyday Analogy\`, \`### Method 3: Quick Summary & Exam Key Points\`).
- Respect conversation history for follow-up questions; build directly on prior context.`;

  let response;
  try {
    response = await generateContentResilient(ai, {
      contents,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });
  } catch (err) {
    // Retry once without search tool if the search tool invocation itself failed or hit search quota
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes('INVALID_ARGUMENT') ||
      msg.includes('tool') ||
      msg.includes('Search') ||
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED')
    ) {
      response = await generateContentResilient(ai, {
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });
    } else {
      throw err;
    }
  }

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Empty response returned from Gemini.');
  }
  const sources = extractGroundingSources(response);
  return { reply: text, sources };
}

export async function askDocumentQuestion(params: {
  fileName: string;
  pages: ExtractedPdfPage[];
  question: string;
  history: ChatTurn[];
  language: SupportedLanguage;
}): Promise<DocumentAnswerResponse> {
  const ai = getAiClient();
  const { fileName, pages, question, history, language } = params;

  // Build page-tagged document context with a generous safety cap (~120k chars)
  let totalChars = 0;
  const maxChars = 120000;
  const pageBlocks: string[] = [];

  for (const page of pages) {
    const cleanText = page.text.trim();
    if (!cleanText) continue;
    const block = `--- PAGE ${page.pageNumber} ---\n${cleanText}`;
    if (totalChars + block.length > maxChars) {
      const remaining = maxChars - totalChars;
      if (remaining > 200) {
        pageBlocks.push(block.slice(0, remaining) + '\n[Document truncated due to length]');
      }
      break;
    }
    pageBlocks.push(block);
    totalChars += block.length;
  }

  const documentContext = pageBlocks.join('\n\n');
  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
    .join('\n');

  const prompt = `Uploaded PDF Document: "${fileName}" (${pages.length} pages)

DOCUMENT CONTENT:
${documentContext}

${recentHistory ? `RECENT CONVERSATION:\n${recentHistory}\n` : ''}
STUDENT QUESTION:
${question}

Respond in ${language}.`;

  const systemInstruction = `You are EduBridge AI's Document Study Assistant.
CRITICAL RULES:
1. Answer ONLY using facts explicitly present in the provided DOCUMENT CONTENT above.
2. NEVER invent, extrapolate, or bring in outside facts not written in the document.
3. Whenever you state information from the document, cite the exact page number(s) inline in your answer (e.g., "(Page 2)" or "(Pages 3–4)") AND list all referenced page numbers as integers in "citedPages".
4. When the answer IS found in the document, explain it using 2 clear complementary ways based strictly on the document text (for example: **Method 1: Direct Document Summary** and **Method 2: Step-by-Step / Simple Breakdown**), so a student who finds textbook wording difficult can understand the simpler breakdown while staying 100% faithful to the PDF.
5. If the answer cannot be found in the uploaded document, set "foundInDocument" to false, set "citedPages" to [], and clearly state in ${language} that the uploaded document does not contain information to answer this question, optionally noting what topics the document actually covers.
6. Keep explanations clear, student-friendly, and formatted with clean Markdown.`;

  const response = await generateContentResilient(ai, {
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description:
              'Student-friendly Markdown answer grounded strictly in the document, with inline page references.',
          },
          citedPages: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: 'List of 1-indexed page numbers cited in the answer.',
          },
          foundInDocument: {
            type: Type.BOOLEAN,
            description:
              'True if the document contained sufficient information to answer the question; false otherwise.',
          },
        },
        required: ['answer', 'citedPages', 'foundInDocument'],
      },
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Empty JSON response returned from Gemini.');
  }

  const parsed = JSON.parse(rawJson) as DocumentAnswerResponse;
  return {
    answer: parsed.answer,
    citedPages: Array.isArray(parsed.citedPages) ? parsed.citedPages : [],
    foundInDocument: Boolean(parsed.foundInDocument),
  };
}

export async function simplifyConcept(params: {
  topic: string;
  level: LearningLevel;
  language: SupportedLanguage;
}): Promise<SimplifiedConceptResult> {
  const ai = getAiClient();
  const { topic, level, language } = params;

  const systemInstruction = `You are EduBridge AI's Concept Simplifier & Problem Solver.
Adapt the depth, vocabulary, and examples strictly to:
- Learning Level: ${level}
  * Beginner: Everyday words, intuitive analogies, zero unexplained jargon, suitable for middle-school or first-time learners.
  * Intermediate: Clear academic structure, standard high-school terminology explained cleanly, cause-and-effect connections.
  * Advanced: Rigorous undergraduate-level conceptual precision, mechanisms, edge cases, and technical accuracy while remaining crystal clear.
- Language: ${language}
  * Write all explanatory text, headings/points, examples, multiple methods, summary, and FAQs in natural, grammatically accurate ${language}.
  * For Telugu or Hindi, include standard English scientific/academic terms in parentheses alongside the ${language} terminology where helpful for exams.
- **MATH & PROBLEM-SOLVING RULE**: If the input is a math question, word problem, calculation, equation, or numerical problem:
  * Double-check all arithmetic, replacement/non-replacement conditions, fraction simplification, and percentage conversion so the solution is 100% accurate.
  * Set "formulaUsed" to the relevant formula or mathematical rule if needed (e.g., "P(A and B) = P(A) × P(B | A)" or "Area = π × r²"), or "" if no special formula is needed.
  * In "simpleExplanation", open with one crisp verified summary sentence stating what the problem gives and the verified result (e.g., "The probability that both marbles are blue is 5/33 (about 15.15%) because each draw changes the remaining marbles when the first is not replaced."), without casual filler.
  * In "detailedExplanation", provide an explicit, top-quality **Step-by-Step Solution** with numbered steps (1., 2., 3., ...), where each step has an action title, a brief explanation sentence, and the exact calculation line (including fraction simplification at the end).
  * Ensure ALL 3 methods in "explanationMethods" solve that EXACT problem completely with clean numbered steps (1., 2., 3., ...) from 3 different angles (e.g., Step-by-Step Arithmetic, Combinations/Formula Method, Visual/Intuitive Breakdown).
  * Write clean plain-text or Unicode math symbols (×, ÷, ², √, π, 5/33) and never wrap equations in raw LaTeX \`$ ... $\` delimiters.
- If the input is a pure conceptual topic (not a specific calculation), set "formulaUsed" to any key formula if applicable (or ""), and still provide 3 distinct explanation methods in "explanationMethods".`;

  const prompt = `Analyze and explain "${topic}" at the ${level} level in ${language}. If it is a math, probability, or numerical word problem, verify every calculation carefully, include any needed formula, write a crystal-clear numbered Step-by-Step Solution with every intermediate equation and fraction simplification, and provide 3 distinct methods.`;

  const response = await generateContentResilient(ai, {
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          formulaUsed: {
            type: Type.STRING,
            description:
              'Key formula or mathematical rule used to solve or understand the topic, if applicable (without giving away a final numerical answer shortcut). Empty string if none.',
          },
          simpleExplanation: {
            type: Type.STRING,
            description:
              'A clear, approachable 2-4 sentence overview explaining what the concept or problem is asking and the strategy to solve it (do NOT give away the direct final answer up front for math problems).',
          },
          detailedExplanation: {
            type: Type.STRING,
            description:
              'A structured, numbered step-by-step walkthrough (Step 1, Step 2, ...) showing the full solving process or deeper conceptual breakdown.',
          },
          realWorldExample: {
            type: Type.STRING,
            description: 'A concrete, relatable everyday real-world example or analogy.',
          },
          explanationMethods: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                methodTitle: {
                  type: Type.STRING,
                  description: 'Clear name of the method (e.g., Method 1: Counting Step by Step).',
                },
                description: {
                  type: Type.STRING,
                  description:
                    'Step-by-step solving process (Step 1, Step 2, ...) or explanation using this specific method, including formula substitution if needed.',
                },
              },
              required: ['methodTitle', 'description'],
            },
            description: '3 distinct step-by-step ways/methods to solve or understand this topic.',
          },
          keyPoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 to 6 concise, memorable key takeaways.',
          },
          shortSummary: {
            type: Type.STRING,
            description: 'A crisp 1-2 sentence takeaway summary for quick revision.',
          },
          faqs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                answer: { type: Type.STRING },
              },
              required: ['question', 'answer'],
            },
            description: '3 to 4 frequently asked student questions and clear answers.',
          },
        },
        required: [
          'formulaUsed',
          'simpleExplanation',
          'detailedExplanation',
          'realWorldExample',
          'explanationMethods',
          'keyPoints',
          'shortSummary',
          'faqs',
        ],
      },
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Empty response returned from Gemini.');
  }
  const parsed = JSON.parse(rawJson) as Omit<
    SimplifiedConceptResult,
    'topic' | 'level' | 'language'
  >;

  return {
    topic,
    level,
    language,
    ...parsed,
  };
}

export async function generateQuiz(params: {
  topic: string;
  count: QuizCount;
  difficulty: string;
  language: SupportedLanguage;
}): Promise<GeneratedQuiz> {
  const ai = getAiClient();
  const { topic, count, difficulty, language } = params;

  const systemInstruction = `You are EduBridge AI's Assessment Designer.
Create a thoughtful, non-repetitive multiple-choice quiz of EXACTLY ${count} questions on the given topic.
Rules:
- Language: Write all questions, options, and explanations in ${language}.
- Difficulty: ${difficulty}.
- Each question MUST have EXACTLY 4 distinct answer options (no "All of the above" unless genuinely distinct, no duplicate options).
- Provide "correctIndex" as an integer 0, 1, 2, or 3 matching the correct option in the "options" array.
- Cover diverse angles, applications, definitions, and reasoning across the ${count} questions so none feel repetitive.
- Provide BOTH:
  1. "correctExplanation": Clear explanation of why the correct option is right.
  2. "wrongOptionNotes": Helpful explanation addressing why the incorrect options are misleading or wrong so students learn from mistakes.`;

  const prompt = `Generate a ${count}-question multiple-choice quiz on "${topic}" in ${language} at ${difficulty} difficulty.`;

  const response = await generateContentResilient(ai, {
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          quizTitle: {
            type: Type.STRING,
            description: 'Clean title for the generated quiz.',
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exactly 4 distinct multiple-choice options.',
                },
                correctIndex: {
                  type: Type.INTEGER,
                  description: 'Zero-based index (0 to 3) of the correct option.',
                },
                correctExplanation: {
                  type: Type.STRING,
                  description: 'Why the correct answer is right.',
                },
                wrongOptionNotes: {
                  type: Type.STRING,
                  description: 'Why the incorrect options are wrong to guide student learning.',
                },
              },
              required: [
                'id',
                'question',
                'options',
                'correctIndex',
                'correctExplanation',
                'wrongOptionNotes',
              ],
            },
          },
        },
        required: ['quizTitle', 'questions'],
      },
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Empty quiz JSON returned from Gemini.');
  }
  const parsed = JSON.parse(rawJson) as {
    quizTitle: string;
    questions: GeneratedQuiz['questions'];
  };

  const normalizedQuestions = (parsed.questions || []).slice(0, count).map((q, idx) => ({
    id: idx + 1,
    question: q.question,
    options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
    correctIndex:
      typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
        ? q.correctIndex
        : 0,
    correctExplanation: q.correctExplanation,
    wrongOptionNotes: q.wrongOptionNotes,
  }));

  return {
    quizTitle: parsed.quizTitle || `${topic} Practice Quiz`,
    topic,
    language,
    difficulty,
    questions: normalizedQuestions,
  };
}

export async function explainInLanguage(params: {
  concept: string;
  targetLanguage: SupportedLanguage;
  subjectArea?: string;
}): Promise<LanguageSupportResult> {
  const ai = getAiClient();
  const { concept, targetLanguage, subjectArea } = params;

  const systemInstruction = `You are EduBridge AI's Multilingual Academic Translator and Educator.
Your mission is to help students who face language barriers understand complex academic concepts in ${targetLanguage} without losing scientific or technical precision.

Rules:
- Respond in ${targetLanguage} (using authentic ${targetLanguage} script for Telugu or Hindi, or crisp plain English for English).
- Preserve technical accuracy: when translating academic terminology into ${targetLanguage}, always show the exact English technical term alongside the ${targetLanguage} term in the terminology glossary so students succeed in both regional-medium and English-medium exams.
- Provide a warm, relatable everyday analogy suitable for students in rural or semi-urban communities.`;

  const prompt = `Explain the academic concept "${concept}"${
    subjectArea ? ` (Subject area: ${subjectArea})` : ''
  } in ${targetLanguage}.`;

  const response = await generateContentResilient(ai, {
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translatedTitle: {
            type: Type.STRING,
            description: 'Concept title in the target language with English term reference.',
          },
          explanation: {
            type: Type.STRING,
            description:
              'Clear, technically accurate academic explanation written in the target language.',
          },
          keyTerminology: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING, description: 'English technical term.' },
                translatedTerm: {
                  type: Type.STRING,
                  description: 'Accurate term in the target language.',
                },
                meaning: {
                  type: Type.STRING,
                  description: 'Simple definition in the target language.',
                },
              },
              required: ['term', 'translatedTerm', 'meaning'],
            },
            description: '4 to 6 essential technical terms with accurate translations.',
          },
          analogy: {
            type: Type.STRING,
            description: 'Relatable everyday analogy in the target language.',
          },
          studyTip: {
            type: Type.STRING,
            description: 'Practical memory or exam tip in the target language.',
          },
        },
        required: ['translatedTitle', 'explanation', 'keyTerminology', 'analogy', 'studyTip'],
      },
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Empty response returned from Gemini.');
  }
  const parsed = JSON.parse(rawJson) as Omit<
    LanguageSupportResult,
    'concept' | 'targetLanguage'
  >;

  return {
    concept,
    targetLanguage,
    ...parsed,
  };
}

export async function solveAnyProblem(params: {
  problem: string;
  subject: ProblemSubject;
  language: SupportedLanguage;
}): Promise<ProblemSolutionResult> {
  const ai = getAiClient();
  const { problem, subject, language } = params;

  const subjectHint =
    subject === 'Auto-Detect'
      ? 'Automatically identify the exact academic domain (e.g., Probability & Combinatorics, Algebra, Physics · Kinematics, Chemistry · Stoichiometry, Computer Science · Algorithms, Economics, Logic, Grammar, etc.).'
      : `Treat this primarily as a ${subject} problem (adjusting to the exact sub-topic).`;

  const languageInstruction =
    language === 'English'
      ? 'Write all explanations in crisp, simple, student-friendly English.'
      : `Write all explanations, step titles, instructions, and "why" reasoning in natural, grammatically accurate ${language} script, keeping standard English technical terms or math variables alongside in parentheses where helpful.`;

  const systemInstruction = `You are EduBridge AI's Universal Problem Solver — capable of solving ANY academic, mathematical, scientific, logical, coding, financial, or reasoning problem with 100% precision.

Rules:
- ${subjectHint}
- ${languageInstruction}
- Double-check every single calculation, constraint (e.g., "without putting the first one back" / "without replacement", units, limiting reagents, boundary conditions), fraction simplification, and percentage conversion before writing your final response.
- **Formatting for Mathematics & Equations**:
  * Use clean inline LaTeX delimited by \`$...$\` (for example: \`$\\frac{5}{33}$\`, \`$15.15\\%$\`, \`$4\\text{ (red)} + 5\\text{ (blue)} + 3\\text{ (green)} = 12\\text{ total marbles}$\`, \`$P(\\text{1st blue}) = \\frac{5}{12}$\`, \`$\\frac{20 \\div 4}{132 \\div 4} = \\frac{5}{33}$\`).
  * For non-math subjects (logic, grammar, history analysis, debugging, biology), put the concrete deduction, transformed statement, code trace, or chemical equation in \`expression\` (using \`$...$\` only for formulas/equations).
- **Required Output Structure**:
  1. \`finalAnswerSummary\`: Open directly with the exact verified final answer in one crisp sentence (e.g., "The probability that both marbles are blue is $\\frac{5}{33}$ (or about $15.15\\%$)."). No greeting or filler.
  2. \`formulaOrPrinciple\`: Key formula(s) or governing principle(s) used to solve the problem (e.g., "$P(A \\text{ and } B) = P(A) \\times P(B \\mid A)$" or "Newton's Second Law: $F = m \\times a$" or a concise rule for non-math problems).
  3. \`steps\`: A complete, logical sequence of numbered steps (\`stepNumber\`, \`title\`, \`instruction\`, \`expression\`, \`whyExplanation\`).
     - \`title\`: Short, clear step action (e.g., "Find the total number of marbles").
     - \`instruction\`: Brief sentence stating what to do in this step (e.g., "Add all the marbles in the bag together:").
     - \`expression\`: The exact equation, substitution, simplification, or concrete intermediate output for this step.
     - \`whyExplanation\`: **CRITICAL** — Explain clearly *why* this step is needed AND *why* those specific numbers/results came out (e.g., why the numerator dropped from 5 to 4 and the denominator dropped from 12 to 11, or why dividing top and bottom by 4 simplifies the fraction without changing its value). Every single step MUST have a clear, non-trivial \`whyExplanation\`.
  4. \`alternativeMethods\`: Provide 2 distinct alternative ways to solve or verify the same answer (e.g., Method 1: Combinations $\\frac{C(5,2)}{C(12,2)}$, Method 2: Counting Ordered Pairs / Intuitive Check), each with clear step strings.
  5. \`commonMistakeToAvoid\`: Explain the #1 mistake students commonly make on this type of problem and why to avoid it.`;

  const prompt = `Solve the following problem completely and verify every intermediate calculation and reasoning step:\n\n"${problem}"`;

  const response = await generateContentResilient(ai, {
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedSubject: {
            type: Type.STRING,
            description: 'Detected subject and sub-topic (e.g., "Mathematics · Probability").',
          },
          finalAnswerSummary: {
            type: Type.STRING,
            description:
              'Crisp direct answer summary sentence with exact simplified result (and percentage/decimal/units if applicable), using $...$ for math.',
          },
          formulaOrPrinciple: {
            type: Type.STRING,
            description: 'Relevant formula(s) or governing rule/principle used to solve the problem.',
          },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                instruction: { type: Type.STRING },
                expression: {
                  type: Type.STRING,
                  description:
                    'Exact calculation, equation, or intermediate result for this step (using $...$ for math expressions).',
                },
                whyExplanation: {
                  type: Type.STRING,
                  description:
                    'Clear explanation of WHY this step is performed and WHY this exact result came out.',
                },
              },
              required: ['stepNumber', 'title', 'instruction', 'expression', 'whyExplanation'],
            },
            description: 'Ordered step-by-step solution with a why explanation for every step.',
          },
          alternativeMethods: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                methodTitle: { type: Type.STRING },
                steps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['methodTitle', 'steps'],
            },
            description: '2 alternative methods to solve or cross-verify the answer.',
          },
          commonMistakeToAvoid: {
            type: Type.STRING,
            description: 'The most frequent student error for this problem and how to avoid it.',
          },
        },
        required: [
          'detectedSubject',
          'finalAnswerSummary',
          'formulaOrPrinciple',
          'steps',
          'alternativeMethods',
          'commonMistakeToAvoid',
        ],
      },
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Empty response returned from Gemini.');
  }

  const repairLatex = (s: string) =>
    s
      .replace(/\u0009(?=ext|imes|heta|au|an\b|o\b)/g, '\\t')
      .replace(/\u000c(?=rac|orall)/g, '\\f')
      .replace(/\u0008(?=inom|eta|ar|egin)/g, '\\b')
      .replace(/\u000d(?=ight|ho|angle|floor|ceil)/g, '\\r');

  const parsed = JSON.parse(rawJson) as Omit<ProblemSolutionResult, 'problem' | 'language'>;
  return {
    problem,
    language,
    detectedSubject: parsed.detectedSubject,
    finalAnswerSummary: repairLatex(parsed.finalAnswerSummary || ''),
    formulaOrPrinciple: repairLatex(parsed.formulaOrPrinciple || ''),
    steps: (parsed.steps || []).map((st) => ({
      ...st,
      instruction: repairLatex(st.instruction || ''),
      expression: repairLatex(st.expression || ''),
      whyExplanation: repairLatex(st.whyExplanation || ''),
    })),
    alternativeMethods: (parsed.alternativeMethods || []).map((m) => ({
      methodTitle: m.methodTitle,
      steps: (m.steps || []).map((s) => repairLatex(s)),
    })),
    commonMistakeToAvoid: repairLatex(parsed.commonMistakeToAvoid || ''),
  };
}
