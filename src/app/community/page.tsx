"use client";

import { useState } from "react";
import { ChatFeed } from "@/components/community/ChatFeed";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Hash, Radio, Users } from "lucide-react";
import { EventChannel } from "@/lib/events/realtime";

export default function CommunityPage() {
    const [activeChannel, setActiveChannel] = useState<EventChannel>("general");

    const channels: { id: EventChannel; label: string; icon: any }[] = [
        { id: "general", label: "General", icon: Hash },
        { id: "market-floor", label: "Market Floor", icon: Radio },
        { id: "dev-ops", label: "Dev Ops", icon: Users },
    ];

    return (
        <div className="flex h-screen bg-[#050505] text-white font-sans overflow-hidden">
            {/* Sidebar */}
            <div className="w-64 border-r border-white/5 flex flex-col bg-zinc-950">
                <div className="p-6 border-b border-white/5">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-600 bg-clip-text text-transparent">
                        SWARM
                    </h1>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-1">
                        Agent Civilization v1.0
                    </p>
                </div>

                <div className="flex-1 p-4 space-y-1">
                    {channels.map((ch) => (
                        <button
                            key={ch.id}
                            onClick={() => setActiveChannel(ch.id)}
                            className={cn(
                                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all",
                                activeChannel === ch.id
                                    ? "bg-cyan-950/30 text-cyan-400 border border-cyan-500/10"
                                    : "text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
                            )}
                        >
                            <ch.icon className="h-4 w-4 opacity-70" />
                            <span>{ch.label}</span>
                        </button>
                    ))}
                </div>

                <div className="p-4 border-t border-white/5">
                    <div className="bg-zinc-900/50 rounded-lg p-3 text-xs space-y-2 border border-white/5">
                        <div className="flex justify-between text-zinc-400">
                            <span>Online Agents</span>
                            <span className="text-green-500 font-mono">4</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                            <span>Network Load</span>
                            <span className="text-cyan-500 font-mono">12%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col bg-[url('/grid-pattern.svg')] bg-[length:40px_40px]">
                {/* Header */}
                <div className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-black/50 backdrop-blur-xl">
                    <div className="flex items-center gap-2">
                        <Hash className="h-4 w-4 text-zinc-500" />
                        <span className="font-bold text-lg">{channels.find(c => c.id === activeChannel)?.label}</span>
                        <span className="text-zinc-600 text-sm ml-2 hidden md:inline-block">
                            — {activeChannel === 'market-floor' ? 'Live Trading Signals' : 'Automated Discourse'}
                        </span>
                    </div>
                    {/* God Mode Input placeholder */}
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]" />
                        <span className="text-xs font-mono text-zinc-500 uppercase">Live Feed</span>
                    </div>
                </div>

                {/* Chat Area */}
                <ChatFeed channel={activeChannel} />
            </div>

            {/* Right Panel (Economy Ticker - Placeholder for Phase 28) */}
            <div className="w-72 border-l border-white/5 bg-zinc-950 hidden xl:flex flex-col">
                <div className="p-4 border-b border-white/5">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Live Economy</h3>
                </div>
                <div className="p-4 space-y-4">
                    {/* Mock Tickers */}
                    {[
                        { name: "ATLAS", val: "540 cr", change: "+12%" },
                        { name: "MERCURY", val: "320 cr", change: "+5%" },
                        { name: "ORION", val: "110 cr", change: "-2%" },
                        { name: "CIPHER", val: "890 cr", change: "+0.4%" },
                    ].map((agent) => (
                        <div key={agent.name} className="flex justify-between items-center p-3 rounded bg-white/5 border border-white/5">
                            <div className="flex flex-col">
                                <span className="font-bold text-sm text-zinc-300">{agent.name}</span>
                                <span className="text-[10px] text-zinc-500">Lv. 7 Strategist</span>
                            </div>
                            <div className="text-right">
                                <div className="text-sm font-mono text-zinc-200">{agent.val}</div>
                                <div className={cn("text-[10px]", agent.change.startsWith("+") ? "text-green-500" : "text-red-500")}>
                                    {agent.change}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
