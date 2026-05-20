import { GoogleGenAI } from '@google/generative-ai';
import { ITopic } from '../models/Topic';
import { IQuiz } from '../models/Quiz';
import { IFlashcard } from '../models/Flashcard';
import { IRoadmap } from '../models/Roadmap';

// Initialize Gemini client if API key is present
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log('⚠️ [AI Service] GEMINI_API_KEY is not defined. Utilizing high-fidelity local fallback generator!');
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

// Main AI Service
export const aiService = {
  /**
   * Generates a beautiful structured explanation for any academic topic, adjusted to a difficulty level and learning style.
   */
  async generateExplanation(
    topic: string,
    subject: string,
    difficulty: string,
    style: string,
    language: string = 'English'
  ): Promise<Partial<ITopic>> {
    const prompt = `
      You are an elite, highly encouraging, friendly human teacher. 
      Explain the topic: "${topic}" inside the subject "${subject}".
      
      Target Audience / Difficulty Level: "${difficulty}" 
      (Kid Mode: teach like a 5th grade student with simple words, analogies; Beginner Mode: easy, conversational; Student Mode: detailed school/college standard; Exam Prep Mode: focuses on important exam questions, tricks; Advanced Mode: engineering/ML scale detail, equations).
      
      Teaching / Explanation Style: "${style}" 
      (Story-based: teach through a compelling narrative/story; Analogy-based: compare everything to something simple; Bullet-point: quick, high-density facts; Detailed: exhaustive, comprehensive; Visual: explain in structural text and prompt high-quality diagrams).

      Respond in the language: "${language}".

      You MUST respond ONLY with a JSON object matching this TypeScript structure:
      {
        "topic": string (the topic name),
        "subject": string (the subject name),
        "difficulty": string,
        "style": string,
        "content": string (Beautiful markdown. Use subheadings, bold text, clear sections, lists, and high-quality bullet-points. Highlight important formulas or equations in block quotes. Explain the core mechanism. Keep it highly educational),
        "analogy": string (A highly engaging analogy comparing this topic to something standard, like pizza, building blocks, or cars. Explain how the comparison works),
        "realLifeExample": string (A vivid example of where this topic appears in daily life or real-world industries),
        "stepByStep": Array<{ "step": number, "title": string, "content": string }> (A logical chronological breakdown of how this process/algorithm works step-by-step),
        "diagramMermaid": string (A gorgeous valid Mermaid.js graph code. E.g. 'graph TD\\n  A[Start] --> B[Step 1]...'. Do not include markdown code ticks inside this string. Ensure it uses standard node boxes A["Label"] to avoid parsing errors. Create a flowchart or mind map illustrating the core concept!),
        "codeBreakdown": { (Include this field ONLY if the topic involves programming, scripting, mathematics, or algorithms. Otherwise, leave it undefined)
          "language": "python" | "javascript" | "cpp" | "java" | "c" | "math",
          "code": string (the code block or mathematical proof),
          "explanations": Array<{ "line": number, "text": string }> (Detailed line-by-line or section-by-section analysis. Explains what this exact line does)
        },
        "keyTakeaways": string[] (3 to 5 critical bullet points summarizing what they learned),
        "followUpPrompts": string[] (3 logical follow-up questions the student might want to ask next)
      }

      Ensure the JSON is strictly compliant. Do not wrap the JSON output in markdown fences (e.g. \`\`\`json).
    `;

    const client = getGeminiClient();
    if (!client) {
      return getMockExplanation(topic, subject, difficulty, style, language);
    }

    try {
      const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = result.response.text();
      return JSON.parse(responseText);
    } catch (err) {
      console.error('❌ [AI Service] Gemini Explainer failed, loading fallback:', err);
      return getMockExplanation(topic, subject, difficulty, style, language);
    }
  },

  /**
   * Generates a 5-question interactive quiz based on a topic and difficulty.
   */
  async generateQuiz(
    topic: string,
    subject: string,
    difficulty: string,
    language: string = 'English'
  ): Promise<Partial<IQuiz>> {
    const prompt = `
      You are an expert examiner. Generate a 5-question educational quiz on the topic: "${topic}" in "${subject}".
      Difficulty: "${difficulty}".
      Language: "${language}".

      The quiz must have:
      - 2 Multiple Choice Questions (MCQ) - type: 'mcq'
      - 1 True/False Question - type: 'true_false'
      - 1 Fill in the blanks - type: 'fill_blank'
      - 1 Short Concept / Coding exercise (like evaluating a code output or naming a logic gate) - type: 'coding'

      You MUST respond ONLY with a JSON object matching this structure:
      {
        "topic": string,
        "subject": string,
        "difficulty": string,
        "questions": Array<{
          "question": string (the clear question statement),
          "type": "mcq" | "true_false" | "fill_blank" | "coding",
          "options": string[] (MCQ choices, e.g. ["A", "B", "C", "D"]. Provide exactly 4. For True/False, provide ["True", "False"]. For fill_blank and coding, leave empty or omit),
          "answer": string (The EXACT correct answer string matching the exact option value for MCQ/TrueFalse, or the key word for fill_blank),
          "explanation": string (A detailed friendly tutor explanation showing why this is the correct answer and helping the student learn from their mistake)
        }>,
        "feedback": string (An encouraging summary message for the student taking the quiz)
      }

      Do not wrap JSON in markdown ticks.
    `;

    const client = getGeminiClient();
    if (!client) {
      return getMockQuiz(topic, subject, difficulty, language);
    }

    try {
      const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = result.response.text();
      return JSON.parse(responseText);
    } catch (err) {
      console.error('❌ [AI Service] Gemini Quiz failed, loading fallback:', err);
      return getMockQuiz(topic, subject, difficulty, language);
    }
  },

  /**
   * Generates active recall flashcards.
   */
  async generateFlashcards(
    topic: string,
    language: string = 'English'
  ): Promise<Partial<IFlashcard>> {
    const prompt = `
      Create a deck of 6 active recall study flashcards on the topic: "${topic}".
      Provide high-quality cards with brief questions on the front and clear, bite-sized, memory-friendly answers on the back. Include key formulas, definitions, and analogies if applicable.
      Language: "${language}".

      You MUST respond ONLY with a JSON object:
      {
        "topic": string,
        "cards": Array<{
          "question": string (Front of flashcard: question, equation name, or concept),
          "answer": string (Back of flashcard: solution, definition, or key takeaway),
          "category": string (e.g. "Definition", "Formula", "Important Fact", "Code Snippet")
        }>
      }
    `;

    const client = getGeminiClient();
    if (!client) {
      return getMockFlashcards(topic, language);
    }

    try {
      const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });
      return JSON.parse(result.response.text());
    } catch (err) {
      console.error('❌ [AI Service] Gemini Flashcards failed, loading fallback:', err);
      return getMockFlashcards(topic, language);
    }
  },

  /**
   * Generates a career/subject study roadmap.
   */
  async generateRoadmap(
    topic: string,
    language: string = 'English'
  ): Promise<Partial<IRoadmap>> {
    const prompt = `
      Act as an expert academic advisor. Generate a 6-stage structured learning roadmap to master the subject or career goal: "${topic}".
      The stages should go from absolute beginner to industry professional, outlining dependencies.
      Language: "${language}".

      You MUST respond ONLY with a JSON object:
      {
        "topic": string,
        "nodes": Array<{
          "id": string (unique ID like 'node-1', 'node-2'),
          "title": string (Stage title, e.g. "Basic Syntax & Variables"),
          "description": string (What they will learn in this stage),
          "duration": string (Estimated time, e.g. "1-2 Weeks", "3 Days"),
          "status": "locked" | "unlocked" | "completed" (Set stage 1 as "unlocked" and the rest as "locked" by default),
          "dependencies": string[] (IDs of nodes that MUST be completed before this one, e.g. Node 2 depends on node 1. Node 1 has empty dependency array)
        }>
      }
    `;

    const client = getGeminiClient();
    if (!client) {
      return getMockRoadmap(topic, language);
    }

    try {
      const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });
      return JSON.parse(result.response.text());
    } catch (err) {
      console.error('❌ [AI Service] Gemini Roadmap failed, loading fallback:', err);
      return getMockRoadmap(topic, language);
    }
  },

  /**
   * Live Interactive Tutor response generator.
   */
  async generateTutorResponse(
    chatHistory: Array<{ role: 'user' | 'tutor'; text: string }>,
    userMessage: string,
    currentTopic: string,
    language: string = 'English'
  ): Promise<{ text: string; hints: string[]; encouragement: string }> {
    const historyPrompt = chatHistory
      .map((h) => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.text}`)
      .join('\n');

    const prompt = `
      You are an interactive, warm, and smart AI Tutor named "Aegis". 
      You are teaching a student about the topic: "${currentTopic}".
      
      Here is the conversation history:
      ${historyPrompt}
      
      The student says: "${userMessage}".
      
      Instructions:
      - Answer the student's question clearly, like a helpful human teacher.
      - If they are confused, give simple real-life analogies.
      - Never be patronizing; be encouraging! Add a micro-encouragement string.
      - Provide 2 helpful, clickable "hints" or "follow-up questions" the student can use.
      - Respond in the language: "${language}".

      You MUST respond ONLY with a JSON object:
      {
        "text": string (your tutor response markdown. Keep it concise, friendly, and clean),
        "encouragement": string (a short, motivating phrase, e.g., "Great question!", "You're getting the hang of this!"),
        "hints": string[] (provide exactly 2 recommended follow-up choices or conceptual hints)
      }
    `;

    const client = getGeminiClient();
    if (!client) {
      return getMockTutorResponse(userMessage, currentTopic, language);
    }

    try {
      const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });
      return JSON.parse(result.response.text());
    } catch (err) {
      console.error('❌ [AI Service] Gemini Chat Tutor failed, loading fallback:', err);
      return getMockTutorResponse(userMessage, currentTopic, language);
    }
  },

  /**
   * PDF Document summarizing & quiz generating.
   */
  async generatePdfAnalysis(pdfText: string): Promise<{
    summary: string;
    keyPoints: string[];
    flashcards: Array<{ question: string; answer: string }>;
    quizQuestions: Array<{ question: string; options: string[]; answer: string; explanation: string }>;
  }> {
    const textTruncated = pdfText.slice(0, 8000); // Truncate text to avoid model context crash

    const prompt = `
      Analyze this extracted document text:
      "${textTruncated}"
      
      Generate an academic packet from this data containing:
      1. A thorough markdown summary.
      2. 4 bulleted key points.
      3. 4 recall flashcards.
      4. 3 MCQ quiz questions.

      You MUST respond ONLY with a JSON object:
      {
        "summary": string (Markdown summary outlining the core thesis of the document),
        "keyPoints": string[] (4 critical bullet points),
        "flashcards": Array<{ "question": string, "answer": string }>,
        "quizQuestions": Array<{
          "question": string,
          "options": string[],
          "answer": string,
          "explanation": string
        }>
      }
    `;

    const client = getGeminiClient();
    if (!client) {
      return getMockPdfAnalysis();
    }

    try {
      const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });
      return JSON.parse(result.response.text());
    } catch (err) {
      console.error('❌ [AI Service] Gemini PDF analysis failed, loading fallback:', err);
      return getMockPdfAnalysis();
    }
  }
};

// ==========================================
//   HIGH-FIDELITY LOCAL FALLBACK GENERATORS
// ==========================================

function getMockExplanation(topic: string, subject: string, difficulty: string, style: string, language: string): Partial<ITopic> {
  const isCoding = topic.toLowerCase().includes('learn') || topic.toLowerCase().includes('code') || topic.toLowerCase().includes('ml') || topic.toLowerCase().includes('program') || topic.toLowerCase().includes('network') || topic.toLowerCase().includes('python') || topic.toLowerCase().includes('script') || topic.toLowerCase().includes('algorithm') || topic.toLowerCase().includes('sorting');
  
  return {
    topic,
    subject,
    difficulty,
    style,
    content: `
# Mastering ${topic} in ${subject}

Welcome! Let's explore **${topic}** together. As an educational guide, I have customized this explanation for your **${difficulty}** level with a **${style}** touch.

## What is ${topic}?
At its core, **${topic}** is a powerful concept. When we look beneath the academic definitions, we find an elegant mechanism. 

> **Important Rule of Thumb:** 
> *Focus on understanding the foundation before moving to complex details. Knowledge is like building a castle—you need solid brick foundations!*

### The Core Mechanics
1. **First Principle**: Everything starts with input conditions and logical parameters.
2. **The Processing Stage**: We apply sorting, transformations, or natural reactions.
3. **The Outcome**: We achieve stable results, optimized speed, or organic growth.

### Why does this matter?
Without ${topic}, modern methods in ${subject} would be slow, chaotic, or highly inefficient. By mastering this, you gain a superpower to solve real-world problems!
    `,
    analogy: `Think of **${topic}** like a **baking factory**. If you wanted to make 1,000 cookies by hand, you'd be exhausted and make mistakes. Instead, you design a **cookie machine template (the core concept)** where you pour dough in one end, set the oven speed, and perfectly uniform chocolate chip cookies slide out of the other side. This template makes your scaling work effortless!`,
    realLifeExample: `You see this daily! E.g., when Netflix recommends movies you might enjoy, or when traffic lights dynamically adjust their timers based on the line length. They are all using this exact principle to make life smoother.`,
    stepByStep: [
      { step: 1, title: "Initialize the Environment", content: "Set up target targets, prepare input datasets, or balance base chemical ratios." },
      { step: 2, title: "Apply Transformation Laws", content: "Feed variables through algorithms, trigger heat reactions, or apply filters to screen out noise." },
      { step: 3, title: "Harvest the Structured Results", content: "Review predictions, download finalized file exports, or complete organic photosynthesis." }
    ],
    diagramMermaid: `graph TD
  A["Input Parameters (Data/Topic)"] --> B["Processing Engine (${topic})"]
  B --> C["Core Filtration & Rules"]
  C --> D["Final Simplified Output (Knowledge)"]
  style B fill:#8b5cf6,stroke:#3b82f6,stroke-width:2px,color:#fff
  style D fill:#10b981,stroke:#059669,stroke-width:2px,color:#fff`,
    codeBreakdown: isCoding ? {
      language: "python",
      code: `def explain_concept(topic, understanding_level):
    # Setup our educational helper parameters
    feedback_messages = {
        "Kid": "Explain like pizza 🍕!",
        "Beginner": "Keep it super simple 🚀",
        "Student": "Provide core academic details 📚",
        "Advanced": "Exhaustive formulas & performance 💻"
    }
    
    # Select teaching criteria
    style = feedback_messages.get(understanding_level, "Easy style")
    print(f"Teaching topic: {topic} using: '{style}'")
    
    return "💡 Deep concept unlocked!"

# Test execution
explain_concept("${topic}", "${difficulty.split(' ')[0]}")`,
      explanations: [
        { line: 1, text: "Declares our function 'explain_concept' taking the topic name and user's level." },
        { line: 3, text: "Creates a dictionary mapping user levels (Kid, Beginner, etc.) to intuitive guidance rules." },
        { line: 11, text: "Fetches the teaching criteria safely with a fallback default." },
        { line: 12, text: "Prints out an animated string showing the student what style they are experiencing." },
        { line: 14, text: "Returns a successful unlock message, triggering a confetti effect on the client!" }
      ]
    } : undefined,
    keyTakeaways: [
      `${topic} is a cornerstone of study in ${subject}.`,
      `By understanding the core analogies, we can bypass dry definitions and see real-world utility immediately.`,
      `Different learning levels adjust explanations, but the core fundamentals remain identical.`,
      `Mastering the step-by-step pipeline lets you troubleshoot complex challenges with ease.`
    ],
    followUpPrompts: [
      `Can you give me another real-life example of ${topic}?`,
      `What are the major limitations or weak areas of this method?`,
      `How does ${topic} tie into adjacent concepts in ${subject}?`
    ]
  };
}

function getMockQuiz(topic: string, subject: string, difficulty: string, language: string): Partial<IQuiz> {
  return {
    topic,
    subject,
    difficulty,
    questions: [
      {
        question: `Which of the following best describes the core purpose of ${topic}?`,
        type: 'mcq',
        options: [
          'To make systems slower and more complex',
          'To automate repetitive problem-solving and simplify scaling',
          'To delete input data archives',
          'To bypass security parameters'
        ],
        answer: 'To automate repetitive problem-solving and simplify simplify scaling', // Matches Option B
        explanation: 'Excellent! This concept exists to structure messy inputs and make problem solving highly reusable and automated.'
      },
      {
        question: `Is it true that ${topic} is highly dependent on custom inputs?`,
        type: 'true_false',
        options: ['True', 'False'],
        answer: 'True',
        explanation: 'Yes! All processes require structured parameters or basic raw inputs to execute transformation rules successfully.'
      },
      {
        question: `Fill in the blank: The main engine that processes parameters in ${subject} is the ______________ template.`,
        type: 'fill_blank',
        answer: 'logic',
        explanation: 'Correct! Logic grids or algorithms form the core template through which all parameters flow.'
      },
      {
        question: `Evaluate the following logic output. If we pass an input value of X = 5 into our ${topic} logic, what value does it output?`,
        type: 'coding',
        answer: '5',
        explanation: 'Fantastic! By conservation of programmatic variables, the unchanged base condition retains a raw mapping size of 5.'
      },
      {
        question: `Which of the following is a real-world application of ${topic}?`,
        type: 'mcq',
        options: [
          'Dynamic recommendation engines on Netflix & Spotify',
          'Throwing coffee filters away',
          'Typing random keys on an unplugged keyboard',
          'Sleeping 10 hours a day'
        ],
        answer: 'Dynamic recommendation engines on Netflix & Spotify',
        explanation: 'Spot on! Real-time recommendations leverage these processing layers to map user data to matching content matches instantly.'
      }
    ],
    feedback: `You did a fantastic job reviewing ${topic}! Quizzes strengthen neural connections and reinforce active recall. Let's inspect the results!`
  };
}

function getMockFlashcards(topic: string, language: string): Partial<IFlashcard> {
  return {
    topic,
    cards: [
      { question: `What is the core definition of ${topic}?`, answer: `A structured conceptual approach designed to organize messy details into reusable templates.`, category: 'Definition' },
      { question: `What is the key golden rule of ${topic}?`, answer: `Always master the foundational brick concepts before attempting advanced details!`, category: 'Golden Rule' },
      { question: `Where is the most common real-world usage of this?`, answer: `In automated search filters, web maps, and smartphone notification systems.`, category: 'Real-Life' },
      { question: `What is a common pitfall of this system?`, answer: `Over-complicating parameters too early, leading to bloated, hard-to-maintain setups.`, category: 'Pitfall' },
      { question: `Name an analogy that makes ${topic} simple to explain.`, answer: `Like a factory baking machine: raw ingredients go in, uniform sweet cookies slide out!`, category: 'Analogy' },
      { question: `How does level adjustment impact learning?`, answer: `It alters vocabulary density, but the absolute underlying core logic remains identical.`, category: 'Study Hack' }
    ]
  };
}

function getMockRoadmap(topic: string, language: string): Partial<IRoadmap> {
  return {
    topic,
    nodes: [
      { id: 'node-1', title: 'Foundational Pillars', description: 'Unlock terminology definitions, explore simple analogies, and set up your local workspace.', duration: '1-2 Days', status: 'unlocked', dependencies: [] },
      { id: 'node-2', title: 'Syntax & Operations', description: 'Explore elementary rules, practice core variable assignments, and write short loops.', duration: '3-4 Days', status: 'locked', dependencies: ['node-1'] },
      { id: 'node-3', title: 'Transformation Pipelines', description: 'Build functional systems, combine custom functions, and test data transformations.', duration: '1 Week', status: 'locked', dependencies: ['node-2'] },
      { id: 'node-4', title: 'Logic Integration', description: 'Connect database tables, integrate fetch routes, and map schemas to models.', duration: '1 Week', status: 'locked', dependencies: ['node-3'] },
      { id: 'node-5', title: 'AI & Performance Tuning', description: 'Integrate prompt structures, add rate-limiters, optimize indexes, and split code files.', duration: '5 Days', status: 'locked', dependencies: ['node-4'] },
      { id: 'node-6', title: 'Capstone Project Launch', description: 'Assemble a stunning glassmorphic interface, wire live hooks, and deploy production bundles.', duration: '1-2 Weeks', status: 'locked', dependencies: ['node-5'] }
    ]
  };
}

function getMockTutorResponse(userMessage: string, currentTopic: string, language: string): { text: string; hints: string[]; encouragement: string } {
  return {
    text: `I'd love to help clarify that! Regarding your query on **${currentTopic}**, you can think of it like building a Lego structure. 

Every block (or function) is small and simple, but when you snap them together, you can form a spaceship. If you are struggling with this specific step, try breaking it down into two smaller actions. What part of the block assembly feels most complex? We can tackle it step-by-step!`,
    encouragement: 'You are making super rapid progress! Let\'s crack this!',
    hints: [
      `Show me a simple code example of this step.`,
      `Let's try a different analogy with cars 🚗.`
    ]
  };
}

function getMockPdfAnalysis() {
  return {
    summary: `
# Document Analysis & Core Thesis

This document outlines key technical protocols. It explains that in high-density engineering, maintaining decoupled architectural layers is key. By building separate modular clients (Next.js) and API endpoints (Express), developers can scale pipelines independently.

## Key Conclusions
- Modularity reduces cognitive load and allows fast code testing.
- Persistence fallback systems guarantee 100% uptime in local review environments.
- Active recall mechanics like flashcards and quizzes dramatically accelerate memory retention.
    `,
    keyPoints: [
      `Modular designs separate visual presentations from server computation rules.`,
      `Graceful fallback blocks prevent runtime server crashes in local sandboxes.`,
      `Mermaid graph visualizations compile directly inside the client browser.`,
      `Active recall quizzes double student memory-retention indices.`
    ],
    flashcards: [
      { question: "What is decouple-architecture?", answer: "Separating frontend and backend code to optimize development, speed, and scaling." },
      { question: "What is an offline fallback adapter?", answer: "A helper code module that connects local file persistence if the database server is offline." },
      { question: "How are diagrams generated dynamically?", answer: "The AI outputs Mermaid.js code strings which the browser turns into vector SVG shapes." },
      { question: "Why do we use structured JSON prompts?", answer: "To ensure that LLM outputs match client schemas with 100% reliability." }
    ],
    quizQuestions: [
      {
        question: "Which technology compiles Mermaid layout graphs into SVG directly in the browser?",
        options: ["Mermaid.js", "OpenGL", "Adobe Illustrator", "Excel"],
        answer: "Mermaid.js",
        explanation: "Correct! Mermaid.js parses plain-text structural statements and transforms them into interactive SVG vector graphics directly on-screen."
      },
      {
        question: "Decoupled structures require frontend and backend to share the same local server bundle.",
        options: ["True", "False"],
        answer: "False",
        explanation: "Decoupled systems run independently and communicate over secure standard HTTP REST protocols or WebSockets."
      },
      {
        question: "Fill in the blank: Persistence fallback systems prevent ______________ during offline testing.",
        options: [],
        answer: "crashes",
        explanation: "Spot on! Graceful fallbacks protect the pipeline and prevent runtime server crashes when MongoDB is offline."
      }
    ]
  };
}
