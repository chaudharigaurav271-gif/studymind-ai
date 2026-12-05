import { NextRequest, NextResponse } from "next/server";
import {
  generateStructuredJson,
  truncateDocumentForPrompt,
} from "@/lib/server/gemini";
import { handleAiRouteError } from "@/lib/server/apiResponse";
import { KnowledgeNode } from "@/types/study";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RawMapPayload {
  mainTopic: string;
  subtitle: string;
  subtopics: {
    id: string;
    label: string;
    description: string;
    keyTerms: string[];
    childConcept?: {
      id: string;
      label: string;
      description: string;
      keyTerms: string[];
    };
  }[];
  coreDescription: string;
  coreKeyTerms: string[];
}

function layoutKnowledgeNodes(raw: RawMapPayload): KnowledgeNode[] {
  const coreId = "node-core";
  const subtopics = raw.subtopics.slice(0, 5);

  const subtopicPositions = [
    { x: 220, y: 130 },
    { x: 500, y: 88 },
    { x: 780, y: 130 },
    { x: 745, y: 465 },
    { x: 255, y: 465 },
  ];

  const childPositions = [
    { x: 115, y: 295 },
    { x: 350, y: 88 },
    { x: 885, y: 295 },
    { x: 525, y: 495 },
    { x: 145, y: 475 },
  ];

  const nodes: KnowledgeNode[] = [];
  const coreConnections: string[] = [];

  subtopics.forEach((sub, idx) => {
    const subId = sub.id || `node-sub-${idx + 1}`;
    coreConnections.push(subId);
    const pos = subtopicPositions[idx % subtopicPositions.length];
    const subConnections = [coreId];

    if (sub.childConcept && nodes.length < 10) {
      const childId = sub.childConcept.id || `node-concept-${idx + 1}`;
      subConnections.push(childId);
      const cPos = childPositions[idx % childPositions.length];
      nodes.push({
        id: childId,
        label: sub.childConcept.label,
        role: "concept",
        mastery: "medium",
        x: cPos.x,
        y: cPos.y,
        description: sub.childConcept.description,
        keyTerms: sub.childConcept.keyTerms.slice(0, 4),
        connections: [subId],
      });
    }

    nodes.push({
      id: subId,
      label: sub.label,
      role: "subtopic",
      mastery: "medium",
      x: pos.x,
      y: pos.y,
      description: sub.description,
      keyTerms: sub.keyTerms.slice(0, 4),
      connections: subConnections,
    });
  });

  const coreNode: KnowledgeNode = {
    id: coreId,
    label: raw.mainTopic,
    role: "core",
    mastery: "medium",
    x: 500,
    y: 280,
    description: raw.coreDescription,
    keyTerms: raw.coreKeyTerms.slice(0, 4),
    connections: coreConnections,
  };

  return [coreNode, ...nodes];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      documentText?: string;
      title?: string;
      subject?: string;
    };

    const documentText = body.documentText?.trim() ?? "";
    if (documentText.length < 30) {
      return NextResponse.json(
        {
          error: "Not enough extracted text to build a knowledge map.",
          code: "INSUFFICIENT_CONTENT",
        },
        { status: 400 }
      );
    }

    const { excerpt } = truncateDocumentForPrompt(documentText);
    const docTitle = body.title?.trim() || "Uploaded Study Material";
    const subject = body.subject?.trim() || "General Studies";

    const schema = {
      type: "object",
      properties: {
        mainTopic: { type: "string" },
        subtitle: { type: "string" },
        coreDescription: { type: "string" },
        coreKeyTerms: { type: "array", items: { type: "string" } },
        subtopics: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              label: { type: "string" },
              description: { type: "string" },
              keyTerms: { type: "array", items: { type: "string" } },
              childConcept: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  label: { type: "string" },
                  description: { type: "string" },
                  keyTerms: { type: "array", items: { type: "string" } },
                },
                required: ["id", "label", "description", "keyTerms"],
              },
            },
            required: ["id", "label", "description", "keyTerms"],
          },
        },
      },
      required: [
        "mainTopic",
        "subtitle",
        "coreDescription",
        "coreKeyTerms",
        "subtopics",
      ],
    };

    const raw = await generateStructuredJson<RawMapPayload>({
      systemInstruction:
        "You are STUDYMIND AI. Extract a clean concept hierarchy (1 core topic, 4-5 main subtopics, and 2-3 optional child concepts) strictly from the provided study material. Keep labels short (2-4 words) and explanations simple.",
      prompt: `Build a visual Knowledge Map for "${docTitle}" (Subject: ${subject}).
Identify the main topic, 4-5 connected subtopics, and optionally a child concept on up to 3 subtopics.

STUDY MATERIAL:
${excerpt}`,
      schema,
    });

    const nodes = layoutKnowledgeNodes(raw);

    return NextResponse.json({
      map: {
        mainTopic: raw.mainTopic || docTitle,
        subtitle:
          raw.subtitle ||
          "AI-generated concept map from your uploaded study material.",
        nodes,
      },
    });
  } catch (err) {
    return handleAiRouteError(err, "knowledge-map");
  }
}
