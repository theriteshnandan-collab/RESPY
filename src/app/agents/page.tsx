"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion } from "framer-motion";
import { Users, Plus, Trash2, RefreshCw, Zap, Activity, Cpu, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface Agent {
    id: string;
    name: string;
    type: string;
    status: string;
    tasks_completed: number;
    success_rate: number;
}

interface Metrics {
    activeWorkers: number;
    queuedTasks: number;
    cpuLoad: number;
    recommendedWorkers: number;
}

export default function AgentsPage() {
    const { user, loading } = useAuth();
    const [agents, setAgents] = useState<Agent[]>([]);
    const [metrics, setMetrics] = useState<Metrics | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSpawning, setIsSpawning] = useState(false);

    const supabase = createClient();

    // Auth guard
    if (!loading && !user) {
        redirect("/login");
    }

    const fetchAgents = async () => {
        const { data } = await supabase
            .from("agents")
            .select("*")
            .order("created_at", { ascending: false });
        if (data) setAgents(data);
        setIsLoading(false);
    };

    const fetchMetrics = async () => {
        const res = await fetch("/api/swarm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "metrics" }),
        });
        const data = await res.json();
        if (data.metrics) setMetrics(data.metrics);
    };

    useEffect(() => {
        fetchAgents();
        fetchMetrics();
    }, []);

    const spawnWorker = async (type: string) => {
        setIsSpawning(true);
        await fetch("/api/swarm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "spawn", type }),
        });
        await fetchAgents();
        await fetchMetrics();
        setIsSpawning(false);
    };

    const terminateWorker = async (workerId: string) => {
        await fetch("/api/swarm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "terminate", workerId }),
        });
        await fetchAgents();
        await fetchMetrics();
    };

    const autoScale = async () => {
        setIsSpawning(true);
        await fetch("/api/swarm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "autoscale" }),
        });
        await fetchAgents();
        await fetchMetrics();
        setIsSpawning(false);
    };

    const typeColors: Record<string, string> = {
        sales: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
        marketing: "text-pink-400 border-pink-500/30 bg-pink-500/10",
        research: "text-blue-400 border-blue-500/30 bg-blue-500/10",
        coder: "text-green-400 border-green-500/30 bg-green-500/10",
        general: "text-zinc-400 border-zinc-500/30 bg-zinc-500/10",
    };

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 border border-amber-500/30 bg-amber-500/10 flex items-center justify-center">
                                <Users className="w-5 h-5 text-amber-400" />
                            </div>
                            <div>
                                <h1 className="font-mono text-lg font-bold text-white tracking-tight">THE HIVE</h1>
                                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                    SWARM CONTROL // {agents.length} UNITS DEPLOYED
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={autoScale}
                            disabled={isSpawning}
                            className="px-4 py-2 border border-emerald-500/50 bg-emerald-500/10 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                        >
                            <RefreshCw className={cn("w-3 h-3 inline mr-2", isSpawning && "animate-spin")} />
                            AUTO-SCALE
                        </button>
                    </div>

                    {/* Metrics Grid */}
                    {metrics && (
                        <div className="grid grid-cols-4 gap-3">
                            {[
                                { label: "ACTIVE", value: metrics.activeWorkers, icon: Activity, color: "text-emerald-400" },
                                { label: "QUEUED", value: metrics.queuedTasks, icon: Zap, color: "text-amber-400" },
                                { label: "CPU LOAD", value: `${metrics.cpuLoad.toFixed(0)}%`, icon: Cpu, color: "text-cyan-400" },
                                { label: "RECOMMENDED", value: metrics.recommendedWorkers, icon: TrendingUp, color: "text-blue-400" },
                            ].map((stat) => (
                                <div key={stat.label} className="p-3 border border-zinc-800 bg-zinc-900/50">
                                    <div className="flex items-center gap-2 mb-1">
                                        <stat.icon className={cn("w-3 h-3", stat.color)} />
                                        <span className="font-mono text-[9px] text-zinc-600 uppercase">{stat.label}</span>
                                    </div>
                                    <div className={cn("font-mono text-xl font-bold", stat.color)}>{stat.value}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Spawn Controls */}
                <div className="flex gap-2">
                    {["sales", "marketing", "research", "coder"].map((type) => (
                        <button
                            key={type}
                            onClick={() => spawnWorker(type)}
                            disabled={isSpawning}
                            className={cn(
                                "flex-1 px-3 py-2 border font-mono text-xs uppercase tracking-wider transition-colors",
                                typeColors[type],
                                "hover:opacity-80 disabled:opacity-50"
                            )}
                        >
                            <Plus className="w-3 h-3 inline mr-1" />
                            SPAWN {type.toUpperCase()}
                        </button>
                    ))}
                </div>

                {/* Agent Grid */}
                {isLoading ? (
                    <div className="text-center py-12">
                        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {agents.map((agent, i) => (
                            <motion.div
                                key={agent.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.02 }}
                                className={cn(
                                    "border p-3 relative group",
                                    typeColors[agent.type] || typeColors.general
                                )}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div>
                                        <div className="font-mono text-[9px] text-zinc-600">#{agent.id.slice(0, 8)}</div>
                                        <div className="font-mono text-sm font-bold text-white">{agent.name}</div>
                                    </div>
                                    <span className={cn(
                                        "px-2 py-0.5 text-[9px] font-mono uppercase",
                                        agent.status === "running" ? "bg-emerald-500/20 text-emerald-400" :
                                            agent.status === "error" ? "bg-red-500/20 text-red-400" :
                                                "bg-zinc-500/20 text-zinc-400"
                                    )}>
                                        {agent.status}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                                    <span>TASKS: {agent.tasks_completed}</span>
                                    <span>SUCCESS: {agent.success_rate}%</span>
                                </div>
                                {agent.status === "idle" && (
                                    <button
                                        onClick={() => terminateWorker(agent.id)}
                                        className="absolute top-2 right-2 p-1 opacity-0 group-hover:opacity-100 text-red-400 hover:bg-red-500/20 transition-all"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </Shell>
    );
}
