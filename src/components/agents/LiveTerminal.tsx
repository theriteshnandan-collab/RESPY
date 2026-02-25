"use client";

import { AgentLog } from "@/types/agent";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Zap, Eye, AlertTriangle, CheckCircle } from "lucide-react";
import { useEffect, useRef } from "react";

const logTypeConfig: Record<string, { icon: any, color: string, label: string }> = {
    thought: { icon: Brain, color: "text-blue-400", label: "THOUGHT" },
    action: { icon: Zap, color: "text-primary", label: "ACTION" },
    observation: { icon: Eye, color: "text-emerald-400", label: "OBSERVE" },
    error: { icon: AlertTriangle, color: "text-red-500", label: "ERROR" },
    complete: { icon: CheckCircle, color: "text-green-500", label: "COMPLETE" },
};

interface LiveTerminalProps {
    logs: AgentLog[];
    title?: string;
    className?: string;
}

export function LiveTerminal({ logs, title = "Agent Terminal", className }: LiveTerminalProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [logs]);

    return (
        <div className={cn(
            "rounded-sm border border-white/5 bg-black/60 backdrop-blur-md overflow-hidden",
            className
        )}>
            {/* Terminal Header */}
            <div className="flex items-center justify-between px-4 py-2 bg-black/40 border-b border-white/5">
                <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest ml-2">
                        {title}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    <span className="text-[10px] font-mono text-primary">LIVE</span>
                </div>
            </div>

            {/* Terminal Body */}
            <div
                ref={scrollRef}
                className="h-[300px] overflow-y-auto p-4 font-mono text-sm scrollbar-thin scrollbar-track-transparent scrollbar-thumb-zinc-800"
            >
                <AnimatePresence mode="popLayout">
                    {logs.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-zinc-600">
                            <span className="animate-pulse">Awaiting agent activity...</span>
                        </div>
                    ) : (
                        logs.map((log) => {
                            const config = logTypeConfig[log.type] || logTypeConfig.thought; // Fallback to thought
                            const Icon = config.icon;

                            return (
                                <motion.div
                                    key={log.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="flex gap-3 mb-3 last:mb-0"
                                >
                                    <div className="flex items-start gap-2 shrink-0">
                                        <span className="text-[10px] text-zinc-600 w-16 pt-0.5" suppressHydrationWarning>
                                            {log.timestamp.toLocaleTimeString("en-US", { hour12: false })}
                                        </span>
                                        <div className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10px] uppercase tracking-wider", config.color, "bg-current/10")}>
                                            <Icon className="w-3 h-3" />
                                            <span>{config.label}</span>
                                        </div>
                                    </div>
                                    <p className={cn("text-zinc-300 leading-relaxed", log.type === "error" && "text-red-400")}>
                                        {log.content}
                                    </p>
                                </motion.div>
                            );
                        })
                    )}
                </AnimatePresence>
            </div>

            {/* Input Line */}
            <div className="flex items-center gap-2 px-4 py-3 bg-black/40 border-t border-white/5">
                <span className="text-primary font-mono">❯</span>
                <span className="text-zinc-600 text-sm font-mono animate-pulse">_</span>
            </div>
        </div>
    );
}
