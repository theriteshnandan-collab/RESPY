"use client";

import { useState } from "react";
import { Shell } from "@/components/layout/Shell";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion } from "framer-motion";
import { Settings, Cpu, Brain, Zap, RefreshCw, AlertTriangle, CheckCircle2, Code } from "lucide-react";
import { cn } from "@/lib/utils";

interface Improvement {
    file: string;
    priority: string;
    change: string;
}

interface AnalysisResult {
    filesAnalyzed: number;
    totalIssues: number;
    improvements: Improvement[];
}

export default function SettingsPage() {
    const { user, loading } = useAuth();
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

    // Auth guard
    if (!loading && !user) {
        redirect("/login");
    }

    const runSelfImprove = async () => {
        setIsAnalyzing(true);
        try {
            const res = await fetch("/api/cto", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "self-improve" }),
            });
            const data = await res.json();
            if (data.result) {
                setAnalysisResult(data.result);
            }
        } catch (error) {
            console.error("Self-improve failed:", error);
        }
        setIsAnalyzing(false);
    };

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 border border-zinc-500/30 bg-zinc-500/10 flex items-center justify-center">
                            <Settings className="w-5 h-5 text-zinc-400" />
                        </div>
                        <div>
                            <h1 className="font-mono text-lg font-bold text-white tracking-tight">PROTOCOL SETTINGS</h1>
                            <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                SYSTEM CONFIGURATION // CTO-01 CONTROLS
                            </p>
                        </div>
                    </div>
                </div>

                {/* CTO Bot Section */}
                <div className="border border-red-500/30 bg-red-500/5 p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 border border-red-500/30 bg-red-500/10 flex items-center justify-center">
                                <Brain className="w-5 h-5 text-red-400" />
                            </div>
                            <div>
                                <h2 className="font-mono text-sm font-bold text-red-400">CTO-01 // SELF-CODING ENGINE</h2>
                                <p className="font-mono text-[9px] text-zinc-500">PHASE 4: SINGULARITY PROTOCOL</p>
                            </div>
                        </div>
                        <button
                            onClick={runSelfImprove}
                            disabled={isAnalyzing}
                            className="px-4 py-2 border border-red-500/50 bg-red-500/10 text-red-400 font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-500/20 transition-colors disabled:opacity-50"
                        >
                            <RefreshCw className={cn("w-3 h-3 inline mr-2", isAnalyzing && "animate-spin")} />
                            {isAnalyzing ? "ANALYZING..." : "SELF-IMPROVE"}
                        </button>
                    </div>

                    <div className="p-3 bg-black/40 border border-zinc-800 font-mono text-[10px] text-zinc-500">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                            <span className="text-amber-400">EXPERIMENTAL</span>
                        </div>
                        <p>The CTO-01 Self-Coding Engine analyzes its own source code and proposes optimizations.</p>
                        <p className="mt-1">This is the foundation for autonomous code evolution.</p>
                    </div>

                    {/* Analysis Results */}
                    {analysisResult && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-4 p-3 bg-zinc-900/50 border border-zinc-800"
                        >
                            <div className="grid grid-cols-3 gap-3 mb-4">
                                <div className="p-2 border border-zinc-800">
                                    <div className="font-mono text-[9px] text-zinc-600">FILES ANALYZED</div>
                                    <div className="font-mono text-lg text-white">{analysisResult.filesAnalyzed}</div>
                                </div>
                                <div className="p-2 border border-zinc-800">
                                    <div className="font-mono text-[9px] text-zinc-600">ISSUES FOUND</div>
                                    <div className="font-mono text-lg text-amber-400">{analysisResult.totalIssues}</div>
                                </div>
                                <div className="p-2 border border-zinc-800">
                                    <div className="font-mono text-[9px] text-zinc-600">IMPROVEMENTS</div>
                                    <div className="font-mono text-lg text-emerald-400">{analysisResult.improvements.length}</div>
                                </div>
                            </div>

                            {analysisResult.improvements.length > 0 && (
                                <div className="space-y-2">
                                    <div className="font-mono text-[10px] text-zinc-500 uppercase">Proposed Changes:</div>
                                    {analysisResult.improvements.map((imp, i) => (
                                        <div key={i} className="flex items-start gap-3 p-2 bg-zinc-900 border border-zinc-800">
                                            <span className={cn(
                                                "px-1 py-0.5 text-[8px] font-mono uppercase",
                                                imp.priority === "HIGH" ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"
                                            )}>
                                                {imp.priority}
                                            </span>
                                            <div className="flex-1">
                                                <div className="font-mono text-[10px] text-white">{imp.file}</div>
                                                <div className="font-mono text-[9px] text-zinc-500">{imp.change}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    )}
                </div>

                {/* System Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                        { label: "API STATUS", value: "ONLINE", icon: Zap, color: "text-emerald-400" },
                        { label: "MODEL", value: "GEMINI-2.0", icon: Cpu, color: "text-blue-400" },
                        { label: "SUPABASE", value: "CONNECTED", icon: CheckCircle2, color: "text-emerald-400" },
                        { label: "AGENTS", value: "8 ACTIVE", icon: Brain, color: "text-purple-400" },
                    ].map((stat) => (
                        <div key={stat.label} className="p-3 border border-zinc-800 bg-zinc-900/50">
                            <div className="flex items-center gap-2 mb-1">
                                <stat.icon className={cn("w-3 h-3", stat.color)} />
                                <span className="font-mono text-[9px] text-zinc-600 uppercase">{stat.label}</span>
                            </div>
                            <div className={cn("font-mono text-sm font-bold", stat.color)}>{stat.value}</div>
                        </div>
                    ))}
                </div>
            </div>
        </Shell>
    );
}
