"use client";

import { Agent } from "@/types/agent";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
    Bot,
    Zap,
    CheckCircle2,
    AlertCircle,
    Activity,
    Clock,
    Target,
    TrendingUp,
    Code,
    Cpu,
    Shield
} from "lucide-react";

const statusConfig = {
    idle: { color: "text-zinc-500", bg: "bg-zinc-500/20", border: "border-zinc-500/30", label: "STANDBY", icon: Clock },
    running: { color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30", label: "ACTIVE", icon: Activity },
    completed: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/30", label: "COMPLETE", icon: CheckCircle2 },
    error: { color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/30", label: "FAULT", icon: AlertCircle },
};

const typeIcons: Record<string, typeof Zap> = {
    sales: Zap,
    research: Target,
    outreach: Bot,
    analyst: Activity,
    marketing: TrendingUp,
    coder: Code,
    general: Cpu,
};

interface AgentCardProps {
    agent: Agent;
    onClick?: () => void;
}

export function AgentCard({ agent, onClick }: AgentCardProps) {
    const status = statusConfig[agent.status];
    const TypeIcon = typeIcons[agent.type] || Bot;
    const StatusIcon = status.icon;

    // Generate a serial ID from the agent ID
    const serialId = agent.id.slice(0, 8).toUpperCase();

    return (
        <motion.div
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={onClick}
            className={cn(
                "group relative cursor-pointer overflow-hidden",
                "p-3 border bg-black/60 backdrop-blur-md",
                "transition-all duration-300",
                status.border,
                agent.status === "running" && "shadow-[0_0_30px_rgba(16,185,129,0.15)]"
            )}
        >
            {/* Scanline Effect */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]">
                <div className="w-full h-full" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)' }} />
            </div>

            {/* Status Bar Top */}
            <div className={cn("absolute top-0 left-0 right-0 h-[2px]", status.bg)}>
                {agent.status === "running" && (
                    <motion.div
                        className="h-full bg-emerald-400"
                        animate={{ left: ["0%", "100%", "0%"] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        style={{ width: "30%", position: "absolute" }}
                    />
                )}
            </div>

            {/* Header Row */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className={cn(
                        "w-8 h-8 flex items-center justify-center border",
                        status.bg, status.border
                    )}>
                        <TypeIcon className={cn("w-4 h-4", status.color)} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-zinc-600">#{serialId}</span>
                            {agent.status === "running" && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            )}
                        </div>
                        <h3 className="font-mono text-xs font-semibold text-white tracking-tight">
                            {agent.name}
                        </h3>
                    </div>
                </div>
                <div className={cn(
                    "px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-widest",
                    status.bg, status.color, status.border, "border"
                )}>
                    {status.label}
                </div>
            </div>

            {/* Current Task (if any) */}
            {agent.currentTask && (
                <div className="mb-2 p-1.5 bg-zinc-900/80 border border-zinc-800 font-mono text-[10px] text-zinc-400 truncate">
                    <span className="text-zinc-600">TASK:</span> {agent.currentTask}
                </div>
            )}

            {/* Progress Bar (Running Only) */}
            {agent.status === "running" && (
                <div className="mb-2">
                    <div className="flex justify-between text-[9px] font-mono text-zinc-600 mb-0.5">
                        <span>PROGRESS</span>
                        <span className="text-emerald-400">{agent.progress}%</span>
                    </div>
                    <div className="h-1 bg-zinc-900 overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${agent.progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Metrics Grid */}
            <div className="grid grid-cols-3 gap-1 pt-2 border-t border-zinc-800/50">
                {[
                    { label: "REVENUE", value: `$${agent.metrics.revenue?.toLocaleString() || 0}`, icon: TrendingUp },
                    { label: "LEADS", value: agent.metrics.leadsFound?.toLocaleString() || 0, icon: Target },
                    { label: "SUCCESS", value: `${agent.metrics.successRate}%`, icon: CheckCircle2 },
                ].map((metric) => (
                    <div key={metric.label} className="text-center py-1">
                        <div className="text-[10px] font-mono font-bold text-white overflow-hidden text-ellipsis">{metric.value}</div>
                        <div className="text-[8px] font-mono text-zinc-600 uppercase flex items-center justify-center gap-1">
                            <metric.icon className="w-2 h-2" />
                            {metric.label}
                        </div>
                    </div>
                ))}
            </div>

            {/* Hover Glow */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent" />
            </div>
        </motion.div>
    );
}
