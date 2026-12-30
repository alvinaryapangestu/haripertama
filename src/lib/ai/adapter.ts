export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AiCompletionResult {
  text: string;
  model: string;
  tokenIn: number;
  tokenOut: number;
}

function getProviderConfig(kind: "chat" | "grader") {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_API_KEY belum dikonfigurasi.");
  }

  const defaultModel =
    kind === "chat"
      ? process.env.AI_MODEL_CHAT || "gemini-2.5-flash"
      : process.env.AI_MODEL_GRADER || "gemini-2.5-flash";

  const isGemini =
    defaultModel.toLowerCase().includes("gemini") || apiKey.startsWith("AIza");

  return { apiKey, model: defaultModel, isGemini };
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  turns: ChatTurn[];
  jsonMode?: boolean;
}): Promise<AiCompletionResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

  const contents = params.turns.map((t) => ({
    role: t.role === "assistant" ? "model" : "user",
    parts: [{ text: t.content }],
  }));

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: params.systemPrompt }] },
      contents,
      generationConfig: {
        temperature: params.jsonMode ? 0.1 : 0.6,
        ...(params.jsonMode
          ? { responseMimeType: "application/json" }
          : { maxOutputTokens: 350 }),
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
    };
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
  if (!text) {
    throw new Error("Respons AI kosong.");
  }

  return {
    text,
    model: params.model,
    tokenIn: data.usageMetadata?.promptTokenCount ?? 0,
    tokenOut: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

async function callOpenAiCompatible(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  turns: ChatTurn[];
  jsonMode?: boolean;
}): Promise<AiCompletionResult> {
  const baseUrl = (
    process.env.AI_BASE_URL || "https://api.openai.com/v1"
  ).replace(/\/$/, "");

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      temperature: params.jsonMode ? 0.1 : 0.6,
      messages: [
        { role: "system", content: params.systemPrompt },
        ...params.turns,
      ],
      ...(params.jsonMode
        ? { response_format: { type: "json_object" } }
        : { max_tokens: 350 }),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const text = data.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) {
    throw new Error("Respons AI kosong.");
  }

  return {
    text,
    model: params.model,
    tokenIn: data.usage?.prompt_tokens ?? 0,
    tokenOut: data.usage?.completion_tokens ?? 0,
  };
}

export async function generateSupervisorReply(params: {
  systemPrompt: string;
  history: ChatTurn[];
}): Promise<AiCompletionResult> {
  const cfg = getProviderConfig("chat");
  const recentHistory = params.history.slice(-10);

  if (cfg.isGemini) {
    return callGemini({
      apiKey: cfg.apiKey,
      model: cfg.model,
      systemPrompt: params.systemPrompt,
      turns: recentHistory,
      jsonMode: false,
    });
  }

  return callOpenAiCompatible({
    apiKey: cfg.apiKey,
    model: cfg.model,
    systemPrompt: params.systemPrompt,
    turns: recentHistory,
    jsonMode: false,
  });
}

export async function generateGraderJson(params: {
  prompt: string;
}): Promise<AiCompletionResult> {
  const cfg = getProviderConfig("grader");
  const systemPrompt =
    "Kamu adalah penilai objektif untuk simulasi kerja. Selalu balas JSON valid sesuai skema yang diminta.";
  const turns: ChatTurn[] = [{ role: "user", content: params.prompt }];

  if (cfg.isGemini) {
    return callGemini({
      apiKey: cfg.apiKey,
      model: cfg.model,
      systemPrompt,
      turns,
      jsonMode: true,
    });
  }

  return callOpenAiCompatible({
    apiKey: cfg.apiKey,
    model: cfg.model,
    systemPrompt,
    turns,
    jsonMode: true,
  });
}
