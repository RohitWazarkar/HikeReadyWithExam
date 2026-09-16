// -----------------------------------------------------------------------------
// Import "Basics of Prompt Engineering" tutorial into the From-Scratch Tutorials
// section of HikeReady.
//
// Structure created:
//   Section : From-Scratch Tutorials (sec_tutorials, already exists)
//     Category : GEN AI DEV                (created here, under sec_tutorials)
//       Topic  : Prompt Engineering        (created here)
//         Lessons (as "questions"): 7 well-formatted markdown lessons
//
// The source PDF is prose teaching content, so each lesson's markdown lives in
// bodyMd (the lesson itself). answerMd holds a short "Key takeaways" recap so
// the existing question/answer renderer shows a clean summary too.
//
// Idempotent: skips a lesson whose slug already exists. Slug prefix "genai-pe-".
//
// Usage:  node scripts/import-genai-prompt-engineering.mjs
// -----------------------------------------------------------------------------

import { jsonDb as db } from "../lib/jsonDb.js";

const SECTION_ID = "sec_tutorials";
const DOMAIN_ID = null; // tutorials section has no domains
const CATEGORY_NAME = "GEN AI DEV";
const CATEGORY_SLUG = "genai-dev";
const CATEGORY_DESC =
  "Learn Generative AI development from scratch — starting with Prompt Engineering: prompt structure, crafting, and core prompting techniques.";
const TOPIC_NAME = "Prompt Engineering";
const TOPIC_SLUG = "genai-prompt-engineering";

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[`*_>#|"'().,/]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// -----------------------------------------------------------------------------
// Lessons (ordered). order controls display; difficulty kept "Easy" for a
// beginner tutorial track.
// -----------------------------------------------------------------------------
const LESSONS = [
  {
    order: 1,
    title: "What is a Prompt & Why Prompt Engineering Matters",
    takeaway:
      "A prompt is how you talk to an LLM. The same model gives wildly different answers depending on how you ask — so the quality of your input drives the quality of the output.",
    bodyMd: `# Lesson 1 — What is a Prompt & Why It Matters

## What is a prompt?
A **prompt** is the instruction or input you give to a language model (ChatGPT, Gemini, Claude) to generate a response. It is your way of communicating with the model — asking a question, giving a task, or requesting specific behavior.

> Example: "What is Artificial Intelligence?" is a prompt.

## The restaurant analogy
Walk into a restaurant and say *"Get me food."* — the waiter is confused. Veg or non-veg? Spicy or mild? Starter or main?

Now say: *"I'd like a spicy paneer tikka starter, served hot, and a glass of lemon soda. Make sure it's not too salty."* — the waiter knows exactly what to bring.

LLMs behave the same way:
- *"Explain photosynthesis."* -> a basic textbook definition.
- *"Explain photosynthesis like I'm 12, using emojis and a simple story."* -> a fun, engaging explanation.

## So what is Prompt Engineering?
**Prompt Engineering** is the craft of writing smart, structured, and context-aware instructions that guide AI models to produce high-quality, useful, and creative outputs. It's not just about *asking* — it's about knowing **how to ask, what to include, and how to guide** the model to your intent.

## Why it matters
No matter how powerful an LLM is, its output depends on your input. Two people using the same model:

- *"Tell me something about climate change."* -> a general, surface-level answer.
- *"Act as an environmental journalist. Write a 200-word report explaining the recent rise in global temperatures, with statistics and real examples."* -> a detailed, focused, high-quality answer.

Same model, completely different outcomes — because of **how the prompt was written**. You're not changing the model, just the way you talk to it.`,
  },
  {
    order: 2,
    title: "The 4 Prompt Components (Role, Instruction, Input, Output Format)",
    takeaway:
      "Great prompts usually have four parts: Role (who the AI should be), Instruction (what to do), Input (the context/data), and Output Format (how the answer should look).",
    bodyMd: `# Lesson 2 — Prompt Structuring: The Building Blocks

A prompt is a set of instructions. AI models perform best when those instructions are **clear, complete, and well-organized**. Most great prompts include **4 essential components**.

## a. Role — Who should the AI be?
Defining a clear role helps the model "get into character." Say *"You are a senior UX designer,"* and the model adopts that lens.

- "You are a travel blogger who writes short Instagram captions."
- "You are a strict grammar teacher correcting essays."
- "Act like a Sherlock Holmes-style detective solving a case."

## b. Instruction — What should the AI do?
This is the heart of your prompt: the specific task or goal.

- "Summarize this text in two lines."
- "Translate this paragraph into Spanish."
- "Write a thank-you email to a recruiter."

## c. Input — What information does it need?
LLMs work on patterns in context. **No input = no context = poor output.**

- "Here's the resume: [paste content]"
- "This is the paragraph I wrote: [paste] — improve its tone."
- "Based on this job description: [paste JD], write a cover letter."

> "The better your input, the better your output."

## d. Output Format — How should the answer look?
Define tone, length, format, or structure so you get exactly what you need.

- "Reply in bullet points under 100 words."
- "Write it as a tweet, under 280 characters."
- "Present it in JSON format."

## Putting it all together
> "You are a professional career coach with 10+ years of experience. Review the following resume and suggest improvements that would make it more appealing for product management roles. Resume: [Insert resume text here]. Provide your feedback in bullet points, under 150 words, and use a friendly, constructive tone."

- **Role** -> career coach
- **Instruction** -> review and suggest improvements
- **Input** -> the resume
- **Output Format** -> bullet points, under 150 words, friendly tone`,
  },
  {
    order: 3,
    title: 'Loss in the Middle: Where You Place Information Matters',
    takeaway:
      "LLMs pay most attention to the start and end of a prompt and can miss the middle. Put critical instructions early, restate them at the end, use clear formatting, and break long prompts into smaller calls.",
    bodyMd: `# Lesson 3 — Loss in the Middle

Even a well-structured prompt can fail if key information sits in the wrong place. Like skimming the middle of a long WhatsApp message, LLMs pay the most attention to:

- **The start** (where instructions usually are)
- **The end** (where examples or final tasks are)

Anything in the **middle** risks being ignored — this is called **"Loss in the Middle."** It happens because models process input token by token and weight the beginning and end more heavily.

## How to structure prompts to reduce it

### 1. Place critical instructions early
Instead of: *"Let's write a blog. It should be about mental health. Use a friendly tone. Use emojis. Keep it under 200 words."*

Do this: *"Write a short (under 200 words), friendly blog post about mental health using emojis."*

### 2. Repeat key points at the end (recency bias)
> "Summarize the following article in 3 bullet points... [long article] — Reminder: Summarize in just 3 short bullet points."

### 3. Use clear formatting
Numbered steps, bullets, and bold text highlight what matters:
1. Translate the text to French
2. Keep the tone casual
3. Output only the translation

### 4. Break long prompts into smaller calls
Instead of one overloaded prompt, chain smaller ones:
- **Prompt 1:** "Summarize this article in 3 bullet points."
- **Prompt 2:** "Based on that summary, write a tweet in a friendly tone."
- **Prompt 3:** "Now explain in 2 lines why this topic is important."

Each task is handled clearly and step-by-step -> better control, cleaner output.`,
  },
  {
    order: 4,
    title: "Prompt Crafting Techniques: The Art of Wording",
    takeaway:
      "Beyond structure, craft your wording: be clear and concise, be specific, control tone and style, set depth and constraints, and frame the intent (how the model should think).",
    bodyMd: `# Lesson 4 — Prompt Crafting Techniques

Structure alone isn't enough — a well-structured prompt still needs thoughtful **crafting**: how you phrase, tone, and guide the model. It's not just *what* you ask, but *how* you ask it.

## a. Clarity & Conciseness
Be clear, be direct, remove ambiguity. Use active language and focus on intent.

- Poor: "Tell me something helpful."
- Better: "Give me 3 quick tips to stay focused while studying for exams."

## b. Specificity
Add context — who, what, why, how, and for whom. Mention the audience, use-case, and format.

- Poor: "Write a message."
- Better: "Write a birthday message for my manager in a professional tone."

## c. Tone & Style
Control how the model sounds — fun, serious, formal, technical.

- "Explain machine learning like I'm 10 years old."
- "Summarize this privacy policy in a formal tone."
- "Describe our app in a fun, informal style for a Gen Z audience."

## d. Depth & Constraints
Control how much detail and how it's formatted: number of points, word/character limits, paragraph count, step-by-step, do's and don'ts.

- "List 5 pros and cons of electric cars, each under 20 words."
- "Give a step-by-step explanation of how blockchain works — in under 100 words."

## e. Intent Framing
Guide *how* the model should approach the task, not just what to do.

- "You are brainstorming, not finalizing."
- "Give constructive but kind feedback."
- "Act like a critical reviewer."

This sets expectations for the AI's behavior — especially useful for creative or conversational tasks.`,
  },
  {
    order: 5,
    title: "Core Prompting Techniques: Zero-Shot, One-Shot, Few-Shot & Role-Based",
    takeaway:
      "Zero-Shot = task with no examples. One-Shot = one example first. Few-Shot = 2-5 examples to teach a pattern. Role-Based = assign the AI a persona. Few-Shot teaches format; Role-Based adds depth and tone — and they combine well.",
    bodyMd: `# Lesson 5 — Core Prompting Techniques

Crafting fine-tunes *how the model talks*. Sometimes you need to teach it *how to think*. Relate it to teaching a math problem:

1. Just give the problem -> **Zero-Shot**
2. Give one solved example first -> **One-Shot**
3. Show multiple examples -> **Few-Shot**
4. Tell them to act like a teacher -> **Role-Based**

(Advanced techniques — Chain-of-Thought, ReAct, Self-Consistency, Tree of Thought — build on these.)

## 1. Zero-Shot Prompting
Give the model a task with **no examples**, relying on its pretrained knowledge. Like telling a new employee "Reply to this customer email" with no training.

> "Translate the following English sentence to French: 'The weather is nice today.'" -> *"Il fait beau aujourd'hui."*

- **Advantages:** simple, needs no extra data, flexible.
- **Limitations:** unpredictable on complex tasks; depends on what the model already knows.

## 2. One-Shot Prompting
Provide **one** example input-output pair before the real task, so the model learns the format and style.

> Convert to passive voice.
> Example — Input: "The chef cooked the meal." Output: "The meal was cooked by the chef."
> Now try: "The teacher praised the student."

- **Advantages:** saves time/data, fast to deploy, works across many tasks.
- **Limitations:** can inherit biases; may fall short on complex reasoning.

## 3. Few-Shot Prompting
Include **2-5** example pairs, then a new input. Helps the model learn the pattern, generalize, and handle subtle tasks. Like showing 3-4 sample Instagram captions before asking for the next one.

## 4. Role-Based Prompting
Assign the AI a **role** (doctor, teacher, lawyer, chef) to shape tone, style, and knowledge depth. Ask three people to "explain this medical report" and the doctor, teacher, and parent each answer differently.

> "You are a professional career counselor. Suggest suitable job roles for someone with a background in mechanical engineering and good communication skills."

## Few-Shot vs Role-Based

| Aspect | Few-Shot | Role-Based |
|--------|----------|------------|
| Purpose | Teach with a few examples | Guide behavior via a role |
| Style | Example-driven | Persona-driven |
| Best for | Clear patterns (translation, classification) | Expert advice, tone, simulations |
| Strength | Learns structure & formatting | Adds depth, context, realism |
| Combine? | Yes — role + examples is powerful | Yes |`,
  },
  {
    order: 6,
    title: "Dynamic Prompting: Making Prompts Smarter with Context",
    takeaway:
      "Dynamic prompting builds prompts on the fly from real-time input using templates and variables. It powers chatbots, personalized experiences, and multi-step prompt chaining in real GenAI apps.",
    bodyMd: `# Lesson 6 — Dynamic Prompting

Static prompts don't scale. What if the prompt needs to change with user input, pull in a document, or use one response to build the next? That's **Dynamic Prompting**.

Like a waiter adapting to each customer (a couple celebrating, a family with kids, someone in a rush), dynamic prompting **automatically adjusts, generates, or modifies** prompts based on real-time input instead of fixed instructions.

## How it works
- Read user input
- Extract context, intent, or preferences
- Generate a new prompt from that

Typically done with code logic (JavaScript, Python) plus templates + dynamic data.

\`\`\`text
Template: "Summarize the following \${topic} in \${style} style for a \${audience} audience:"

topic = "budget report"
style = "concise"
audience = "non-finance"
\`\`\`

## Where it's used
1. **Chatbots & virtual assistants** — the prompt is generated from the user's previous message.
2. **Personalized experiences** — recommendation engines and resume coaches fill prompts with user history/preferences.
3. **Multi-step tasks & chaining** — one prompt's output feeds the next:
   1. "Summarize this resume."
   2. "Now, based on that summary, write a cover letter."
   3. "Suggest 3 interview questions based on the resume."
4. **Prompt templates in apps** — variables filled from user selections:
   > "You are a [role]. Based on this [input], write a [format] that achieves [goal]."

Dynamic prompting is how modern GenAI systems work behind the scenes — prompts are rarely static, they adapt.`,
  },
  {
    order: 7,
    title: "Key Takeaways: Prompt Engineering Basics",
    takeaway:
      "Prompts are the language of AI. Understand the components, structure for clarity, craft your wording, and pick the right prompting technique for the task.",
    bodyMd: `# Lesson 7 — Key Takeaways

1. **Prompts are the language of AI.** How you speak to a model directly affects the output. Clear, structured prompts = better, more relevant results.
2. **Understand the components before crafting.** A great prompt has a clear role, precise instructions, relevant input, and a well-defined output format.
3. **Structure enhances clarity.** Formatting, instruction-first placement, and bullet points reduce confusion and boost performance.
4. **Crafting techniques add finesse.** Clarity, specificity, tone, and style turn a basic response into a polished one — small phrasing tweaks matter.
5. **Prompting techniques shape output powerfully.** Zero-Shot, One-Shot, Few-Shot, and Role-Based prompting give flexibility by task complexity — and combine for stronger results.

> Next up: advanced techniques — Chain-of-Thought, ReAct, Self-Consistency, and Tree of Thought.`,
  },
];

async function main() {
  // 1) Category under the tutorials section.
  let category = await db.categories.findUnique({ slug: CATEGORY_SLUG });
  if (!category) {
    const payload = {
      name: CATEGORY_NAME,
      slug: CATEGORY_SLUG,
      description: CATEGORY_DESC,
      sectionId: SECTION_ID,
    };
    if (DOMAIN_ID) payload.domainId = DOMAIN_ID;
    category = await db.categories.create(payload);
    console.log(`Created category: ${CATEGORY_NAME} (${category.id})`);
  } else {
    console.log(`Category exists: ${CATEGORY_NAME} (${category.id})`);
  }

  // 2) Topic under the category.
  let topic = await db.topics.findUnique({ slug: TOPIC_SLUG });
  if (!topic) {
    topic = await db.topics.create({
      categoryId: category.id,
      name: TOPIC_NAME,
      slug: TOPIC_SLUG,
    });
    console.log(`Created topic: ${TOPIC_NAME} (${topic.id})`);
  } else {
    console.log(`Topic exists: ${TOPIC_NAME} (${topic.id})`);
  }

  // 3) Lessons as questions.
  let created = 0;
  let skipped = 0;
  for (const lesson of LESSONS) {
    const slug = `genai-pe-${String(lesson.order).padStart(2, "0")}-${slugify(
      lesson.title
    )}`;
    const existing = await db.questions.findUnique({ slug });
    if (existing) {
      skipped++;
      continue;
    }
    // The lesson reads as a formatted article from bodyMd, so fold the
    // takeaway into the body (as a highlighted note) instead of a separate
    // "answer". answerMd keeps the same recap for any non-tutorial fallback.
    const bodyWithTakeaway = `${lesson.bodyMd}\n\n---\n\n> **Key takeaway:** ${lesson.takeaway}`;
    await db.questions.create({
      topicId: topic.id,
      title: `${lesson.order}. ${lesson.title}`,
      slug,
      bodyMd: bodyWithTakeaway,
      answerMd: `## Key takeaway\n${lesson.takeaway}`,
      difficulty: "Easy",
      tags: ["gen-ai", "prompt-engineering", "tutorial", "llm"],
      isPremium: false,
      status: "Published",
    });
    created++;
  }

  console.log(
    `\nImport complete: ${created} lessons created, ${skipped} skipped.`
  );
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
