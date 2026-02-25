
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, DollarSign, Users, Zap, Brain, TrendingUp } from "lucide-react";
import { clsx } from "clsx";
import { NexusState } from "@/lib/nexus/NexusService";
import { HistoryPoint, NetworkNode, NetworkLink } from "@/lib/nexus/AnalyticsService";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface GodModeState extends NexusState {
    history: HistoryPoint[];
    network: {
        nodes: NetworkNode[];
        links: NetworkLink[];
    };
}

export default function GodModePage() {
    const [state, setState] = useState<GodModeState | null>(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const eventSource = new EventSource("/api/nexus/stream");

        eventSource.onopen = () => setConnected(true);

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                setState(data);
            } catch (e) { console.error("Parse Error", e); }
        };

        eventSource.onerror = () => {
            setConnected(false);
            eventSource.close();
        };

        return () => eventSource.close();
    }, []);

    const updateParam = async (key: keyof NexusState, value: any) => {
        if (state) setState({ ...state, [key]: value });
        await fetch("/api/nexus/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [key]: value })
        });
    };

    if (!state) return <div className="p-10 text-xl font-mono text-zinc-500">Connecting to Nexus...</div>;

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-200 font-mono p-4 lg:p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10 pointer-events-none" />

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6 relative z-10">

                {/* HEADER */}
                <div className="lg:col-span-4 flex justify-between items-center border-b border-zinc-800 pb-6 mb-2">
                    <div>
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-500 to-purple-500 bg-clip-text text-transparent">
                            THE NEXUS
                        </h1>
                        <p className="text-zinc-500 mt-1">Global Simulation Controller (God Mode)</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className={clsx("w-3 h-3 rounded-full animate-pulse", connected ? "bg-green-500" : "bg-red-500")} />
                        <span className="text-sm uppercase tracking-widest text-zinc-600">{connected ? "ONLINE" : "OFFLINE"}</span>
                    </div>
                </div>

                {/* LEFT COLUMN - STATS & CONTROLS */}
                <div className="lg:col-span-1 space-y-6">
                    <StatsCard label="Active Agents" value={state.activeAgents} icon={<Users className="text-cyan-400" />} color="cyan" />
                    <StatsCard label="Global Wealth" value={`₳ ${state.totalWealth.toFixed(0)}`} icon={<DollarSign className="text-emerald-400" />} color="emerald" />
                    <StatsCard label="World Mood" value={state.worldMood.toUpperCase()} icon={<Brain className="text-purple-400" />} color="purple" />

                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 backdrop-blur-sm">
                        <h2 className="text-sm font-bold mb-6 flex items-center gap-2 uppercase tracking-wider text-zinc-400">
                            <Activity className="w-4 h-4" /> Parameters
                        </h2>
                        <div className="space-y-6">
                            <ControlSlider label="Time Dilation" value={state.tickSpeed} min={0.1} max={10.0} step={0.1} suffix="x" onChange={(v) => updateParam('tickSpeed', v)} />
                            <ControlSlider label="Inflation" value={state.inflationRate} min={0.0} max={0.2} step={0.01} suffix="%" format={(v) => (v * 100).toFixed(0)} onChange={(v) => updateParam('inflationRate', v)} />
                        </div>
                    </div>

                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 backdrop-blur-sm space-y-3">
                        <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wider text-zinc-400">
                            <Zap className="w-4 h-4" /> Actions
                        </h2>
                        <ActionButton
                            label={state.isPaused ? "RESUME" : "PAUSE"}
                            active={state.isPaused}
                            color="cyan"
                            onClick={() => updateParam('isPaused', !state.isPaused)}
                        />
                        <ActionButton
                            label="+ ₳1,000 STIMULUS"
                            color="emerald"
                            onClick={() => updateParam('totalWealth', state.totalWealth + 1000)}
                        />
                    </div>
                </div>

                {/* MIDDLE - CHARTS (THE OBSERVATORY) */}
                <div className="lg:col-span-3 space-y-6">

                    {/* CHART 1: WEALTH & POPULATION */}
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 h-[400px]">
                        <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wider text-zinc-400">
                            <TrendingUp className="w-4 h-4" /> Civilization History
                        </h2>
                        <div className="h-full w-full">
                            <ResponsiveContainer width="100%" height="90%">
                                <AreaChart data={state.history}>
                                    <defs>
                                        <linearGradient id="colorWealth" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                    <XAxis dataKey="timestamp" hide />
                                    <YAxis stroke="#666" />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46' }}
                                        itemStyle={{ color: '#e4e4e7' }}
                                        labelStyle={{ display: 'none' }}
                                    />
                                    <Area type="monotone" dataKey="wealth" stroke="#10b981" fillOpacity={1} fill="url(#colorWealth)" strokeWidth={2} />
                                    <Line type="monotone" dataKey="population" stroke="#06b6d4" strokeWidth={2} dot={false} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* CHART 2: NETWORK GRAPH (SIMULATED VISUALIZATION) */}
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 h-[300px] relative overflow-hidden">
                        <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wider text-zinc-400">
                            <Users className="w-4 h-4" /> Economy Network
                        </h2>
                        <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
                            {/* Simple CSS-based node animation as placeholder for complex graph */}
                            <div className="relative w-64 h-64">
                                <div className="absolute inset-0 border border-cyan-500/30 rounded-full animate-spin-slow"></div>
                                <div className="absolute inset-4 border border-purple-500/30 rounded-full animate-reverse-spin"></div>
                                {state.network.nodes.map((node, i) => (
                                    <div
                                        key={node.id}
                                        className="absolute w-2 h-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                                        style={{
                                            top: `${50 + Math.sin(i) * 40}%`,
                                            left: `${50 + Math.cos(i) * 40}%`,
                                            transition: 'all 1s ease-in-out'
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10 mt-8">
                            {state.network.nodes.slice(0, 8).map(node => (
                                <div key={node.id} className="bg-zinc-950/50 p-3 rounded border border-zinc-800 text-xs">
                                    <div className="text-zinc-400 uppercase">{node.type}</div>
                                    <div className="font-bold text-emerald-400">₳ {node.wealth.toFixed(0)}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

// ... helper components same as before ... 
function StatsCard({ label, value, icon, color }: any) {
    return (
        <motion.div layout className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-2">
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">{label}</span>
                {icon}
            </div>
            <div className={clsx("text-2xl font-bold tracking-tight", `text-${color}-500`)}>{value}</div>
        </motion.div>
    );
}

function ControlSlider({ label, value, min, max, step, suffix, onChange, format }: any) {
    const displayValue = format ? format(value) : value.toFixed(1);
    return (
        <div>
            <div className="flex justify-between text-xs mb-2">
                <span className="text-zinc-400 uppercase font-bold">{label}</span>
                <span className="text-white font-mono">{displayValue}{suffix}</span>
            </div>
            <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
        </div>
    );
}

function ActionButton({ label, onClick, color, active }: any) {
    return (
        <button onClick={onClick} className={clsx(
            "w-full py-3 text-xs font-bold uppercase tracking-wider rounded border transition-all",
            color === 'cyan' && !active && "bg-cyan-500/10 text-cyan-500 border-cyan-500/30 hover:bg-cyan-500/20",
            color === 'cyan' && active && "bg-green-500/10 text-green-500 border-green-500/30 hover:bg-green-500/20",
            color === 'emerald' && "bg-emerald-500/10 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/20",
        )}>
            {label}
        </button>
    );
}
