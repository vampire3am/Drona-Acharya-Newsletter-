import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { loadStore, saveStore } from "@/lib/store";
import { generateGeminiText, isGeminiConfigured } from "@/lib/gemini";
import { checkRateLimit, wrapUntrustedSourceContent } from "@/lib/security";

const AssistantRequestSchema = z.object({
  question: z.string().min(2).max(2000),
  conversationId: z.string().optional(),
  useWebGrounding: z.boolean().default(true),
});

export async function GET() {
  const user = await getCurrentUser();
  const store = loadStore();
  const conversations = store.conversations
    .filter((c) => (!user ? !c.userId : c.userId === user.id || !c.userId))
    .slice(0, 25);
  return NextResponse.json({ conversations });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`assistant:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please wait before sending another query." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = AssistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid research question." }, { status: 400 });
  }

  const { question, conversationId, useWebGrounding } = parsed.data;
  const user = await getCurrentUser();
  const store = loadStore();
  const qTokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const rankText = (text: string) => {
    const l = text.toLowerCase();
    return qTokens.reduce((acc, tok) => acc + (l.includes(tok) ? 1 : 0), 0);
  };

  // Retrieve top relevant internal records (visas, states, policies, articles, occupations)
  const matchedVisas = store.visas
    .map((v) => ({ v, score: rankText(`${v.subclass} ${v.name} ${v.overview} ${v.prPathways}`) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.v);

  const matchedStates = store.states
    .map((s) => ({ s, score: rankText(`${s.stateCode} ${s.stateName} ${s.subclass190Info} ${s.offshoreEligibility}`) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.s);

  const matchedPolicies = store.policyChanges
    .map((p) => ({ p, score: rankText(`${p.headline} ${p.previousRule} ${p.newRule} ${p.affectedVisaSubclasses.join(" ")}`) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.p);

  const matchedArticles = store.articles
    .map((a) => ({ a, score: rankText(`${a.title} ${a.excerpt} ${a.sourceName} ${a.primaryCategorySlug}`) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.a);

  const internalCitations: Array<{ title: string; url: string; source: string; date?: string }> = [
    ...matchedPolicies.map((p) => ({
      title: p.headline,
      url: p.officialReferenceUrl,
      source: p.officialSource,
      date: p.effectiveDate,
    })),
    ...matchedVisas.map((v) => ({
      title: `Subclass ${v.subclass} — ${v.name}`,
      url: v.officialUrl,
      source: "Department of Home Affairs",
    })),
    ...matchedStates.map((s) => ({
      title: `${s.stateName} State Nomination (${s.portalName})`,
      url: s.officialUrl,
      source: s.portalName,
    })),
    ...matchedArticles.map((a) => ({
      title: a.title,
      url: a.canonicalUrl,
      source: a.sourceName,
      date: a.publishedAt,
    })),
  ];

  const internalContext = [
    matchedPolicies.length > 0
      ? "OFFICIAL POLICY RECORDS:\n" +
        matchedPolicies
          .map(
            (p, idx) =>
              `[P${idx + 1}] ${p.headline} | Status: ${p.legalStatus} | Effective: ${p.effectiveDate} | Previous: ${p.previousRule} | New: ${p.newRule} | URL: ${p.officialReferenceUrl}`
          )
          .join("\n")
      : "",
    matchedVisas.length > 0
      ? "OFFICIAL VISA REFERENCE:\n" +
        matchedVisas
          .map(
            (v) =>
              `Subclass ${v.subclass} (${v.name}) | Status: ${v.currentStatus} | Residency: ${v.residencyType} | Overview: ${v.overview} | PR Pathways: ${v.prPathways} | URL: ${v.officialUrl}`
          )
          .join("\n")
      : "",
    matchedStates.length > 0
      ? "STATE NOMINATION REFERENCE:\n" +
        matchedStates
          .map(
            (s) =>
              `${s.stateName} (${s.stateCode}) | 190: ${s.subclass190Info} | 491: ${s.subclass491Info} | Offshore: ${s.offshoreEligibility} | URL: ${s.officialUrl}`
          )
          .join("\n")
      : "",
    matchedArticles.length > 0
      ? "INGESTED AUSTRALIAN NEWS:\n" +
        matchedArticles
          .map((a) =>
            wrapUntrustedSourceContent(
              `${a.sourceName} (${a.publishedAt})`,
              `${a.title} — ${a.shortSummary || a.excerpt} [URL: ${a.canonicalUrl}]`,
              700
            )
          )
          .join("\n")
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  let answerText = "";
  let modelUsed = "internal-knowledge-fallback";
  const finalCitations = [...internalCitations];

  if (isGeminiConfigured()) {
    const aiRes = await generateGeminiText({
      feature: "ai_research_assistant",
      useGoogleSearch: useWebGrounding,
      temperature: 0.2,
      systemInstruction: [
        "You are the AI Research Assistant for Samir's Newsletter, an Australian News, Migration & Policy Intelligence Platform.",
        "RULES:",
        "1. Prioritise official Australian government sources (.gov.au, legislation.gov.au, immi.homeaffairs.gov.au, state migration portals) for migration and legal questions.",
        "2. Distinguish minimum statutory eligibility from competitive invitation thresholds.",
        "3. Never fabricate legislation, visa fees, invitation round numbers, or effective dates. State clearly when live portal verification is required.",
        "4. Include inline source attributions and relevant dates.",
        "5. Highlight any conflicting information or uncertainty.",
        "6. End migration/legal responses with a brief note that this is research intelligence and not individualised registered migration agent or legal advice.",
      ].join("\n"),
      prompt: `User Research Question: ${question}

Internal Intelligence Context (as of ${new Date().toISOString()}):
${internalContext || "No direct internal articles matched; rely on verified official Australian government frameworks and web grounding where available."}

Provide a clear, structured, evidence-based research response in Markdown with bullet points and citations.`,
    });

    if (aiRes.ok && aiRes.text) {
      answerText = aiRes.text;
      modelUsed = aiRes.model;
      for (const gs of aiRes.groundingSources) {
        if (!finalCitations.some((c) => c.url === gs.url)) {
          finalCitations.push({ title: gs.title, url: gs.url, source: "Google Search Grounding" });
        }
      }
    } else {
      const reason = aiRes.ok ? "Empty response returned from Gemini" : aiRes.error;
      answerText = `Gemini AI could not complete the live request (${reason}). Below are the verified internal intelligence records matching your query:\n\n` +
        (internalCitations.length > 0
          ? internalCitations.map((c) => `- **${c.title}** (${c.source}) — ${c.url}`).join("\n")
          : "No internal matches found yet. Please run a live news sync in Administration or try another search term.");
    }
  } else {
    answerText =
      "GEMINI_API_KEY is not configured on this server. Matching internal official records:\n\n" +
      (internalCitations.length > 0
        ? internalCitations.map((c) => `- **${c.title}** (${c.source}) — ${c.url}`).join("\n")
        : "No internal matches found.");
  }

  // Persist conversation
  const now = new Date().toISOString();
  let conv = conversationId
    ? store.conversations.find((c) => c.id === conversationId)
    : undefined;

  if (!conv) {
    conv = {
      id: crypto.randomUUID(),
      userId: user?.id,
      title: question.slice(0, 90),
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    store.conversations.unshift(conv);
  }

  conv.messages.push(
    {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
      citations: [],
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      role: "assistant",
      content: answerText,
      citations: finalCitations.slice(0, 12),
      modelUsed,
      createdAt: new Date().toISOString(),
    }
  );
  conv.updatedAt = new Date().toISOString();
  store.conversations = store.conversations.slice(0, 60);
  saveStore(store);

  return NextResponse.json({
    conversationId: conv.id,
    answer: answerText,
    citations: finalCitations.slice(0, 12),
    modelUsed,
    disclaimer:
      "AI-generated research assistance only — not individualised professional migration or legal advice. Always confirm requirements against official Australian Government portals.",
  });
}
