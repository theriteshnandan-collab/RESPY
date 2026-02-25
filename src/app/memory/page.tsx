"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion } from "framer-motion";
import { Database, Search, Trash2, Brain, Zap, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Memory {
    id: string;
    agent_id: string;
    content: string;
    metadata?: Record<string, any>;
    created_at: string;
    similarity?: number;
}

interface Agent {
    id: string;
    name: string;
    type: string;
}

export default function MemoryPage() {
    const { user, loading } = useAuth();
    const [memories, setMemories] = useState<Memory[]>([]);
    const [agents, setAgents] = useState<Agent[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const supabase = createClient();

    // Auth guard
    if (!loading && !user) {
        redirect("/login");
    }

    // Fetch agents on mount
    useEffect(() => {
        const fetchAgents = async () => {
            const { data } = await supabase.from("agents").select("id, name, type");
            if (data) setAgents(data);
        };
        fetchAgents();
    }, []);

    // Fetch memories when agent changes
    useEffect(() => {
        const fetchMemories = async () => {
            setIsLoading(true);
            let query = supabase
                .from("memories")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(50);

            if (selectedAgent) {
                query = query.eq("agent_id", selectedAgent);
            }

            const { data, error } = await query;
            if (!error && data) {
                setMemories(data);
            }
            setIsLoading(false);
        };
        fetchMemories();
    }, [selectedAgent]);

    // Semantic search
    const handleSearch = async () => {
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        try {
            const res = await fetch("/api/memory", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "search",
                    query: searchQuery,
                    agentId: selectedAgent,
                    limit: 10,
                    threshold: 0.5,
                }),
            });
            const data = await res.json();
            if (data.memories) {
                setMemories(data.memories);
            }
        } catch (error) {
            console.error("Search failed:", error);
        }
        setIsSearching(false);
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 border border-cyan-500/30 bg-cyan-500/10 flex items-center justify-center">
                                <Brain className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div>
                                <h1 className="font-mono text-lg font-bold text-white tracking-tight">MEMORY BANK</h1>
                                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                    VECTOR STORE // RAG ENGINE
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Database className="w-4 h-4 text-zinc-600" />
                            <span className="font-mono text-xs text-zinc-500">{memories.length} RECORDS</span>
                        </div>
                    </div>

                    {/* Search & Filter */}
                    <div className="flex gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                            <input
                                type="text"
                                placeholder="Semantic search across all memories..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                                className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 font-mono text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50"
                            />
                        </div>
                        <button
                            onClick={handleSearch}
                            disabled={isSearching}
                            className="px-4 py-2 border border-cyan-500/50 bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold uppercase tracking-wider hover:bg-cyan-500/20 transition-colors disabled:opacity-50"
                        >
                            {isSearching ? "SEARCHING..." : "SEARCH"}
                        </button>
                    </div>

                    {/* Agent Filter */}
                    <div className="flex gap-2 mt-3">
                        <button
                            onClick={() => setSelectedAgent(null)}
                            className={cn(
                                "px-3 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors",
                                !selectedAgent
                                    ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-400"
                                    : "border-zinc-800 text-zinc-500 hover:text-white"
                            )}
                        >
                            ALL AGENTS
                        </button>
                        {agents.map((agent) => (
                            <button
                                key={agent.id}
                                onClick={() => setSelectedAgent(agent.id)}
                                className={cn(
                                    "px-3 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors",
                                    selectedAgent === agent.id
                                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-400"
                                        : "border-zinc-800 text-zinc-500 hover:text-white"
                                )}
                            >
                                {agent.name.split(" ")[0]}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Memory Grid */}
                {isLoading ? (
                    <div className="text-center py-12">
                        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto" />
                        <p className="font-mono text-xs text-zinc-500 mt-4">LOADING MEMORIES...</p>
                    </div>
                ) : memories.length === 0 ? (
                    <div className="text-center py-12 border border-zinc-800 bg-zinc-900/50">
                        <Brain className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                        <p className="font-mono text-sm text-zinc-500">NO MEMORIES FOUND</p>
                        <p className="font-mono text-[10px] text-zinc-600 mt-1">Agents will store memories as they complete tasks</p>
                    </div>
                ) : (
                    <div className="grid gap-3">
                        {memories.map((memory, i) => (
                            <motion.div
                                key={memory.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.03 }}
                                className="border border-zinc-800 bg-zinc-900/50 p-3 hover:bg-zinc-900 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-2">
                                            {memory.similarity && (
                                                <span className="px-1.5 py-0.5 bg-cyan-500/20 border border-cyan-500/30 font-mono text-[9px] text-cyan-400">
                                                    {(memory.similarity * 100).toFixed(0)}% MATCH
                                                </span>
                                            )}
                                            <span className="font-mono text-[10px] text-zinc-600">
                                                #{memory.id.slice(0, 8)}
                                            </span>
                                        </div>
                                        <p className="font-mono text-xs text-zinc-300 leading-relaxed">
                                            {memory.content}
                                        </p>
                                        <div className="flex items-center gap-3 mt-2">
                                            <div className="flex items-center gap-1">
                                                <Clock className="w-3 h-3 text-zinc-600" />
                                                <span className="font-mono text-[9px] text-zinc-600">
                                                    {formatDate(memory.created_at)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </Shell>
    );
}
