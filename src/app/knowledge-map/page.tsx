"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Loader2,
  Maximize2,
  Network,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { SAMPLE_KNOWLEDGE_MAPS } from "@/data/sampleData";
import { useStudy } from "@/context/StudyContext";
import { safeFetchJson } from "@/lib/safeFetch";
import { KnowledgeMapGraph, KnowledgeNode, MasteryLevel } from "@/types/study";

const MASTERY_STYLES: Record<
  MasteryLevel,
  { stroke: string; fill: string; badgeLabel: string }
> = {
  strong: {
    stroke: "#34d399",
    fill: "rgba(16, 185, 129, 0.16)",
    badgeLabel: "Strong",
  },
  medium: {
    stroke: "#fbbf24",
    fill: "rgba(245, 158, 11, 0.16)",
    badgeLabel: "Medium",
  },
  weak: {
    stroke: "#fb7185",
    fill: "rgba(244, 63, 94, 0.18)",
    badgeLabel: "Weak",
  },
};

export default function KnowledgeMapPage() {
  const {
    activeDocument,
    aiMapsByDocId,
    saveAiMap,
    aiConfigured,
    realTopicPerformances,
  } = useStudy();

  const aiMapForActiveDoc = activeDocument
    ? aiMapsByDocId[activeDocument.id] ?? null
    : null;

  const [selectedSampleId, setSelectedSampleId] = useState(
    SAMPLE_KNOWLEDGE_MAPS[0].id
  );
  const [viewMode, setViewMode] = useState<"ai" | "sample">(
    aiMapForActiveDoc ? "ai" : "sample"
  );
  const [zoom, setZoom] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeGraph: KnowledgeMapGraph =
    viewMode === "ai" && aiMapForActiveDoc
      ? aiMapForActiveDoc
      : SAMPLE_KNOWLEDGE_MAPS.find((m) => m.id === selectedSampleId) ??
        SAMPLE_KNOWLEDGE_MAPS[0];

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    activeGraph.nodes[0].id
  );

  const activeNode: KnowledgeNode =
    activeGraph.nodes.find((n) => n.id === selectedNodeId) ??
    activeGraph.nodes[0];

  const handleSelectSample = (mapId: string) => {
    setSelectedSampleId(mapId);
    setViewMode("sample");
    const nextMap =
      SAMPLE_KNOWLEDGE_MAPS.find((m) => m.id === mapId) ??
      SAMPLE_KNOWLEDGE_MAPS[0];
    setSelectedNodeId(nextMap.nodes[0].id);
    setZoom(1);
  };

  const handleGenerateMap = async () => {
    if (!activeDocument) return;
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const result = await safeFetchJson<{
        map?: {
          mainTopic: string;
          subtitle: string;
          nodes: KnowledgeNode[];
        };
        error?: string;
      }>("/api/ai/knowledge-map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText: activeDocument.extractedText,
          title: activeDocument.title,
          subject: activeDocument.subject,
        }),
      });

      if (!result.ok || !result.data?.map) {
        setErrorMsg(
          result.error ?? "Could not generate knowledge map from Gemini."
        );
        return;
      }
      const generatedMapPayload = result.data.map;

      const generatedGraph: KnowledgeMapGraph = {
        id: `ai-map-${activeDocument.id}`,
        documentId: activeDocument.id,
        subject: activeDocument.subject,
        mainTopic: generatedMapPayload.mainTopic,
        subtitle: generatedMapPayload.subtitle,
        isSampleData: false,
        nodes: generatedMapPayload.nodes,
      };

      saveAiMap(activeDocument.id, generatedGraph);
      setViewMode("ai");
      setSelectedNodeId(generatedGraph.nodes[0]?.id ?? "node-core");
      setZoom(1);
    } catch {
      setErrorMsg("Network error while generating knowledge map.");
    } finally {
      setIsGenerating(false);
    }
  };

  const resolveNodeMastery = (node: KnowledgeNode): MasteryLevel => {
    if (viewMode === "sample" || realTopicPerformances.length === 0) {
      return node.mastery;
    }
    const haystack = [node.label, ...node.keyTerms]
      .join(" ")
      .toLowerCase();
    const matched = realTopicPerformances.find((perf) => {
      const needle = perf.topic.toLowerCase();
      return (
        haystack.includes(needle) ||
        needle.includes(node.label.toLowerCase())
      );
    });
    return matched ? matched.level : node.mastery;
  };

  // Deduplicate undirected edges for clean SVG lines
  const edges = (() => {
    const pairs = new Map<string, { from: KnowledgeNode; to: KnowledgeNode }>();
    const nodeMap = new Map(activeGraph.nodes.map((n) => [n.id, n]));

    activeGraph.nodes.forEach((node) => {
      node.connections.forEach((targetId) => {
        const target = nodeMap.get(targetId);
        if (!target) return;
        const key = [node.id, target.id].sort().join("--");
        if (!pairs.has(key)) {
          pairs.set(key, { from: node, to: target });
        }
      });
    });

    return Array.from(pairs.values());
  })();

  const connectedNodes = activeNode.connections
    .map((id) => activeGraph.nodes.find((n) => n.id === id))
    .filter((n): n is KnowledgeNode => Boolean(n));

  return (
    <div className="space-y-6">
      <JourneyStepBar currentStep={3} compact />

      <PageHeader
        eyebrow="Step 3 of 6"
        title="AI Knowledge Map"
        description="Visualize how the main topic of your study material connects to subtopics and key concepts."
        badgeText={
          viewMode === "ai" && aiMapForActiveDoc
            ? "AI Generated Map"
            : "Sample Topic Map"
        }
        action={
          <div className="flex flex-wrap gap-2">
            {activeDocument && (
              <button
                type="button"
                disabled={isGenerating || aiConfigured === false}
                onClick={handleGenerateMap}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building Map...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {aiMapForActiveDoc ? "Regenerate Map" : "Generate AI Map"}
                  </>
                )}
              </button>
            )}

            {aiMapForActiveDoc && (
              <button
                type="button"
                onClick={() => {
                  setViewMode("ai");
                  setSelectedNodeId(aiMapForActiveDoc.nodes[0]?.id ?? "node-core");
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  viewMode === "ai"
                    ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
                    : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
                }`}
              >
                AI Map: {aiMapForActiveDoc.mainTopic}
              </button>
            )}

            {SAMPLE_KNOWLEDGE_MAPS.map((graph) => (
              <button
                key={graph.id}
                type="button"
                onClick={() => handleSelectSample(graph.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  viewMode === "sample" && graph.id === selectedSampleId
                    ? "border-indigo-400/50 bg-gradient-to-r from-indigo-500/25 to-violet-500/20 text-white"
                    : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-white"
                }`}
              >
                Sample: {graph.mainTopic}
              </button>
            ))}
          </div>
        }
      />

      <AiSetupBanner />

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!activeDocument && (
        <DemoNotice
          title="Sample Map Preview"
          description="Upload study material in Step 1 to generate an AI Knowledge Map from your own document, or click any node below to explore sample topic maps."
        />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive Canvas */}
        <GlassCard accent="indigo" className="overflow-hidden p-4 sm:p-5 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5">
                <Network className="h-4 w-4 text-indigo-300" />
                <span className="text-xs font-semibold text-white sm:text-sm">
                  {activeGraph.subject}: {activeGraph.mainTopic}
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-indigo-200">
                  {activeGraph.nodes.length} nodes • {edges.length} edges
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#040711]/70 px-3 py-1.5 text-[11px] font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Strong
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Medium
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  Weak
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/75 p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.1).toFixed(1)))}
                aria-label="Zoom out"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="w-12 text-center font-mono text-xs text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(1)))}
                aria-label="Zoom in"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Fit</span>
              </button>
            </div>
          </div>

          <div className="canvas-grid relative overflow-auto rounded-2xl border border-white/[0.08]">
            <div
              className="origin-center transition-transform duration-300 ease-out"
              style={{ transform: `scale(${zoom})` }}
            >
              <svg
                viewBox="0 0 1000 560"
                className="h-[360px] w-full min-w-[620px] sm:h-[460px]"
                role="img"
                aria-label={`Knowledge map for ${activeGraph.mainTopic}`}
              >
                <defs>
                  <radialGradient id="map-bg-glow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="rgba(99, 102, 241, 0.16)" />
                    <stop offset="100%" stopColor="rgba(4, 8, 20, 0)" />
                  </radialGradient>
                  <linearGradient id="active-edge" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>

                <rect width="1000" height="560" fill="url(#map-bg-glow)" />

                {edges.map(({ from, to }) => {
                  const isHighlighted =
                    from.id === activeNode.id || to.id === activeNode.id;
                  return (
                    <line
                      key={`${from.id}-${to.id}`}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={isHighlighted ? "url(#active-edge)" : "rgba(148, 163, 184, 0.22)"}
                      strokeWidth={isHighlighted ? 3 : 1.75}
                      strokeDasharray={isHighlighted ? undefined : "5 5"}
                      className="transition-all duration-300"
                    />
                  );
                })}

                {activeGraph.nodes.map((node) => {
                  const isSelected = node.id === activeNode.id;
                  const isNeighbor = activeNode.connections.includes(node.id);
                  const effectiveMastery = resolveNodeMastery(node);
                  const style = MASTERY_STYLES[effectiveMastery];
                  const isCore = node.role === "core";
                  const boxWidth = isCore ? 215 : 182;
                  const boxHeight = isCore ? 66 : 56;

                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`${node.label} (${node.role} node, ${style.badgeLabel})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedNodeId(node.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {isSelected && (
                        <rect
                          x={node.x - boxWidth / 2 - 6}
                          y={node.y - boxHeight / 2 - 6}
                          width={boxWidth + 12}
                          height={boxHeight + 12}
                          rx={18}
                          fill="none"
                          stroke="#818cf8"
                          strokeOpacity={0.55}
                          strokeWidth={2}
                        />
                      )}

                      <rect
                        x={node.x - boxWidth / 2}
                        y={node.y - boxHeight / 2}
                        width={boxWidth}
                        height={boxHeight}
                        rx={14}
                        fill={
                          isSelected
                            ? "rgba(79, 70, 229, 0.34)"
                            : isNeighbor
                            ? "rgba(30, 41, 59, 0.92)"
                            : "rgba(15, 23, 42, 0.88)"
                        }
                        stroke={isSelected ? "#a5b4fc" : style.stroke}
                        strokeWidth={isSelected ? 2.4 : 1.5}
                      />

                      <circle
                        cx={node.x - boxWidth / 2 + 16}
                        cy={node.y - 6}
                        r={4.5}
                        fill={style.stroke}
                      />

                      <text
                        x={node.x - boxWidth / 2 + 28}
                        y={node.y - 2}
                        fill="#f8fafc"
                        fontSize={isCore ? 14 : 12.5}
                        fontWeight={isCore ? 700 : 600}
                      >
                        {node.label.length > 22
                          ? `${node.label.slice(0, 21)}…`
                          : node.label}
                      </text>

                      <text
                        x={node.x - boxWidth / 2 + 16}
                        y={node.y + 17}
                        fill="#94a3b8"
                        fontSize={10.5}
                      >
                        {node.role.toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-3">
            {activeGraph.nodes.map((node) => (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNodeId(node.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  node.id === activeNode.id
                    ? "border-indigo-400/40 bg-indigo-500/30 text-indigo-100"
                    : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
                }`}
              >
                {node.label}
              </button>
            ))}
          </div>
        </GlassCard>

        {/* Node Inspector Panel */}
        <GlassCard className="flex flex-col justify-between p-6 xl:col-span-4">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  <Compass className="h-3.5 w-3.5" />
                  {activeNode.role} Node
                </div>
                <h2 className="mt-1 text-xl font-bold text-white">
                  {activeNode.label}
                </h2>
              </div>
              <StatusBadge
                variant={resolveNodeMastery(activeNode)}
                label={`${MASTERY_STYLES[resolveNodeMastery(activeNode)].badgeLabel} • ${activeNode.role.toUpperCase()}`}
                dot
              />
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              {activeNode.description}
            </p>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Key Concepts
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeNode.keyTerms.map((term) => (
                  <span
                    key={term}
                    className="rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-200"
                  >
                    {term}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Connected Topics ({connectedNodes.length})
              </h3>
              <div className="space-y-2">
                {connectedNodes.map((neighbor) => (
                  <button
                    key={neighbor.id}
                    type="button"
                    onClick={() => setSelectedNodeId(neighbor.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/55 px-3.5 py-2.5 text-left transition hover:border-indigo-400/40 hover:bg-slate-900/75"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-100">
                        {neighbor.label}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {neighbor.role}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-800/80 pt-4">
            <Link
              href="/notes"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
            >
              Read Notes
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/teach"
              className="gradient-border-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white"
            >
              Next: Take Smart Quiz
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
