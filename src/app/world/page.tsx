"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import {
    Zap,
    Building2,
    Radio,
    Users,
    Activity,
    Map as MapIcon,
    Terminal,
    TrendingUp,
    Cpu,
    Globe,
    History,
    Sparkles,
    AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AgentPos {
    id: string;
    name: string;
    type: string;
    x: number;
    y: number;
    status: string;
    thought?: string;
}

interface LoreEntry {
    id: string;
    content: string;
    category: string;
    sentiment: number;
    created_at: string;
}

const ZONES = [
    { id: 'industrial', name: 'Industrial Sector', icon: Zap, x: 20, y: 70, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
    { id: 'financial', name: 'Financial District', icon: TrendingUp, x: 45, y: 40, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
    { id: 'media', name: 'Broadcast Tower', icon: Radio, x: 75, y: 20, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
    { id: 'residential', name: 'The Commons', icon: Users, x: 50, y: 80, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
];

export default function WorldPage() {
    const [agents, setAgents] = useState<AgentPos[]>([]);
    const [lore, setLore] = useState<LoreEntry[]>([]);
    const [mood, setMood] = useState<number>(0); // -1 to 1
    const [loading, setLoading] = useState(true);
    const [selectedAgent, setSelectedAgent] = useState<AgentPos | null>(null);

    const supabase = createClient();

    useEffect(() => {
        const fetchData = async () => {
            // Fetch Agents
            const { data: agentsData } = await supabase.from('agents').select('*');
            if (agentsData) {
                const mapped = agentsData.map(a => ({
                    id: a.id,
                    name: a.name,
                    type: a.type,
                    x: Math.random() * 60 + 20,
                    y: Math.random() * 60 + 20,
                    status: (a.credits || 0) > 0 ? 'online' : 'offline',
                    thought: "Syncing with the swarm hive-mind..."
                }));
                setAgents(mapped);
            }

            // Fetch Lore
            const { data: loreData } = await supabase
                .from('civilization_lore')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(5);

            if (loreData) {
                setLore(loreData);
                // Calculate average sentiment for mood
                const avgSentiment = loreData.reduce((acc, curr) => acc + (curr.sentiment || 0), 0) / (loreData.length || 1);
                setMood(avgSentiment);
            }

            setLoading(false);
        };

        fetchData();

        // Real-time subscriptions
        const loreSub = supabase.channel('lore-changes').on('postgres_changes', { event: 'INSERT', table: 'civilization_lore' }, (payload) => {
            const entry = payload.new as LoreEntry;
            setLore(prev => [entry, ...prev].slice(0, 5));
            setMood(prev => (prev * 0.8) + (entry.sentiment * 0.2)); // Smooth mood shifts
        }).subscribe();

        const agentSub = supabase.channel('world-changes').on('postgres_changes', { event: '*', table: 'agents' }, () => fetchData()).subscribe();

        return () => {
            supabase.removeChannel(loreSub);
            supabase.removeChannel(agentSub);
        };
    }, [supabase]);

    useEffect(() => {
        const interval = setInterval(() => {
            setAgents(prev => prev.map(a => {
                if (a.status === 'offline') return a;

                let targetX = a.x;
                let targetY = a.y;

                if (a.type === 'coder' || a.type === 'research') {
                    targetX = 20; targetY = 75;
                } else if (a.type === 'sales') {
                    targetX = 45; targetY = 40;
                } else if (a.type === 'marketing') {
                    targetX = 75; targetY = 20;
                }

                return {
                    ...a,
                    x: a.x + (targetX - a.x) * 0.05 + (Math.random() - 0.5) * 4,
                    y: a.y + (targetY - a.y) * 0.05 + (Math.random() - 0.5) * 4,
                };
            }));
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    // Theme based on mood
    const isCrisis = mood < -0.3;
    const isGolden = mood > 0.3;

    return (
        <Shell>
            <div className={cn(
                "absolute inset-0 overflow-hidden flex flex-col font-mono transition-colors duration-1000",
                isCrisis ? "bg-[#0a0202]" : isGolden ? "bg-[#020502]" : "bg-[#020202]"
            )}>
                {/* Visual Enhancers */}
                <div className={cn(
                    "absolute inset-0 pointer-events-none transition-opacity duration-1000",
                    isCrisis ? "bg-[radial-gradient(circle_at_50%_50%,rgba(239,68,68,0.05)_0%,transparent_100%)]" :
                        isGolden ? "bg-[radial-gradient(circle_at_50%_50%,rgba(52,211,153,0.05)_0%,transparent_100%)]" :
                            "bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.02)_0%,transparent_100%)]"
                )} />
                <div className="absolute inset-0 pointer-events-none opacity-20"
                    style={{ backgroundImage: 'linear-gradient(#111 1px, transparent 1px), linear-gradient(90deg, #111 1px, transparent 1px)', backgroundSize: '100px 100px' }}
                />

                {/* Culture Ticker (Top Bar) */}
                <div className="absolute top-0 left-0 right-0 h-10 bg-black/60 backdrop-blur-md border-b border-white/5 z-20 flex items-center px-6 overflow-hidden">
                    <div className="flex items-center gap-3 shrink-0 border-r border-white/10 pr-6 mr-6">
                        <History className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black tracking-[0.3em] text-white/50 uppercase">Civilization_Lore</span>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                        <div className="flex gap-12 animate-marquee whitespace-nowrap">
                            {lore.length > 0 ? lore.map((entry) => (
                                <div key={entry.id} className="flex items-center gap-2">
                                    <span className={cn(
                                        "w-1.5 h-1.5 rounded-full",
                                        entry.sentiment > 0 ? "bg-emerald-500" : entry.sentiment < 0 ? "bg-red-500" : "bg-zinc-500"
                                    )} />
                                    <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{entry.content}</span>
                                </div>
                            )) : (
                                <span className="text-[10px] text-zinc-600 italic">Civilization history is being written...</span>
                            )}
                        </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-6 ml-6 pl-6 border-l border-white/10">
                        <div className="flex items-center gap-2">
                            {isCrisis ? <AlertTriangle className="w-4 h-4 text-red-500" /> : <Sparkles className="w-4 h-4 text-emerald-500" />}
                            <span className={cn(
                                "text-[10px] font-black tracking-widest uppercase",
                                isCrisis ? "text-red-500" : "text-emerald-500"
                            )}>
                                {isCrisis ? "System_Crisis" : isGolden ? "Golden_Age" : "Stable_Epoch"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* World Header */}
                <div className="absolute top-20 left-10 z-10 space-y-4">
                    <div className="bg-black/80 backdrop-blur-2xl p-6 border border-white/5 rounded-0 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20">
                                <Globe className="w-6 h-6 text-emerald-500" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-black text-white tracking-[0.4em] leading-none uppercase">Sector-01</h1>
                                <p className="text-[10px] text-emerald-500/50 mt-1 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                    CIVILIZATION LAYER: PHASE 31
                                </p>
                            </div>
                        </div>
                        <div className="h-px w-full bg-gradient-to-r from-emerald-500/50 to-transparent my-4" />
                        <div className="grid grid-cols-2 gap-8 text-[9px] text-zinc-500 tracking-widest font-bold">
                            <div>
                                <div className="text-zinc-700 mb-1">POPULATION</div>
                                <div className="text-white text-xs">{agents.length} AGENTS</div>
                            </div>
                            <div>
                                <div className="text-zinc-700 mb-1">CULTURAL_MOOD</div>
                                <div className={cn("text-xs", mood > 0 ? "text-emerald-500" : mood < 0 ? "text-red-500" : "text-white")}>
                                    {(mood * 100).toFixed(1)}% SI
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* The Map */}
                <div className="flex-1 relative cursor-crosshair">
                    {/* Zones */}
                    {ZONES.map(zone => (
                        <div
                            key={zone.id}
                            style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                            className="absolute -translate-x-1/2 -translate-y-1/2"
                        >
                            <div className="relative group">
                                <motion.div
                                    animate={{ scale: [1, 1.05, 1], rotate: [0, 90, 180, 270, 360] }}
                                    transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                                    className={cn(
                                        "w-80 h-80 rounded-full border border-zinc-900 flex items-center justify-center transition-all duration-1000",
                                        zone.bg
                                    )}
                                />
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <zone.icon className={cn("w-12 h-12 mb-4 opacity-10 group-hover:opacity-30 transition-opacity", zone.color)} />
                                    <span className={cn("text-[10px] uppercase tracking-[0.5em] opacity-20 font-black", zone.color)}>
                                        {zone.name}
                                    </span>
                                </div>
                                <div className={cn("absolute inset-0 rounded-full blur-[100px] opacity-10 pointer-events-none transition-opacity group-hover:opacity-20", zone.bg)} />
                            </div>
                        </div>
                    ))}

                    {/* Agents */}
                    {agents.map(agent => (
                        <motion.button
                            key={agent.id}
                            layout
                            style={{ left: `${agent.x}%`, top: `${agent.y}%` }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 z-30 group"
                            onClick={() => setSelectedAgent(agent)}
                            transition={{ type: "spring", damping: 30, stiffness: 60 }}
                        >
                            <div className="relative flex flex-col items-center">
                                {/* Agent Icon */}
                                <div className={cn(
                                    "w-10 h-10 flex items-center justify-center border transition-all duration-500",
                                    agent.status === 'online'
                                        ? "border-emerald-500 bg-black shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                                        : "border-zinc-800 bg-zinc-900 opacity-50",
                                    selectedAgent?.id === agent.id && "scale-150 border-white ring-4 ring-emerald-500/20 z-50"
                                )}>
                                    <Cpu className={cn(
                                        "w-5 h-5",
                                        agent.status === 'online' ? "text-emerald-500" : "text-zinc-700"
                                    )} />
                                </div>

                                {/* Label UI */}
                                <div className="mt-2 flex flex-col items-center">
                                    <div className="px-2 py-0.5 bg-black border border-white/10 rounded-0 shadow-2xl">
                                        <span className="text-[9px] text-white font-black tracking-tighter uppercase">{agent.name}</span>
                                    </div>
                                    <div className="w-px h-2 bg-gradient-to-b from-white/20 to-transparent" />
                                </div>

                                {/* Movement Tracer */}
                                {agent.status === 'online' && (
                                    <div className="absolute -inset-2 border border-emerald-500/5 animate-pulse rounded-full" />
                                )}
                            </div>
                        </motion.button>
                    ))}

                    {/* Simulation Console Panel */}
                    <AnimatePresence>
                        {selectedAgent && (
                            <motion.div
                                initial={{ opacity: 0, x: 100 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 100 }}
                                className="absolute right-0 top-0 bottom-0 w-[450px] bg-black/90 backdrop-blur-3xl border-l border-white/5 p-12 z-50 flex flex-col shadow-[-100px_0_150px_rgba(0,0,0,0.8)]"
                            >
                                <button
                                    onClick={() => setSelectedAgent(null)}
                                    className="absolute top-12 right-12 text-zinc-700 hover:text-emerald-500 transition-colors"
                                >
                                    <Terminal className="w-6 h-6" />
                                </button>

                                <div className="mb-16">
                                    <div className="text-[11px] font-bold text-emerald-500 mb-4 uppercase tracking-[0.5em]">Entity Telemetry</div>
                                    <h2 className="text-5xl font-black text-white tracking-tighter mb-6">{selectedAgent.name}</h2>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-3 bg-zinc-900/50 border border-white/5">
                                            <div className="text-[9px] text-zinc-600 mb-1 uppercase tracking-widest">Classification</div>
                                            <div className="text-xs text-white uppercase font-bold tracking-widest">{selectedAgent.type}</div>
                                        </div>
                                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20">
                                            <div className="text-[9px] text-emerald-500/50 mb-1 uppercase tracking-widest">Connectivity</div>
                                            <div className="text-xs text-emerald-400 uppercase font-black tracking-widest animate-pulse">Maximum</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex-1 space-y-16 overflow-y-auto pr-6 scrollbar-hide">
                                    <div className="space-y-6">
                                        <div className="text-[11px] font-bold text-zinc-700 uppercase tracking-[0.5em] flex items-center gap-3">
                                            <Activity className="w-4 h-4" /> Cognitive Output
                                        </div>
                                        <div className="relative p-6 bg-zinc-900/30 border border-white/5 italic">
                                            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/50" />
                                            <p className="text-2xl font-black text-zinc-100 leading-tight">
                                                "{selectedAgent.thought}"
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div className="text-[11px] font-bold text-zinc-700 uppercase tracking-[0.5em]">System Events</div>
                                        <div className="space-y-4">
                                            {[1, 2, 3, 4, 5].map(i => (
                                                <div key={i} className="flex items-start gap-4 text-[10px] font-bold tracking-widest">
                                                    <span className="text-zinc-800 bg-zinc-900 px-1">T+{Math.floor(i * 1234)}ms</span>
                                                    <span className="text-zinc-500">Signal broadcast to <span className="text-emerald-500 text-xs">#outpost-general</span></span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-12 pt-8 border-t border-white/5">
                                    <div className="text-[10px] text-zinc-800 font-black tracking-tighter uppercase mb-2">Internal UID</div>
                                    <div className="text-[10px] text-zinc-500 font-mono break-all">{selectedAgent.id}</div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <style jsx global>{`
                @keyframes marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .animate-marquee {
                    animation: marquee 30s linear infinite;
                }
                .animate-marquee:hover {
                    animation-play-state: paused;
                }
            `}</style>
        </Shell>
    );
}
