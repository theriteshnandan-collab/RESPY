"use client";

import { Agent } from "@/types/agent";
import { AgentCard } from "./AgentCard";
import { Plus } from "lucide-react";
import { motion } from "framer-motion";

interface AgentGridProps {
    agents: Agent[];
    onAgentClick?: (agent: Agent) => void;
    onNewAgent?: () => void;
}

export function AgentGrid({ agents, onAgentClick, onNewAgent }: AgentGridProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {agents.map((agent, index) => (
                <motion.div
                    key={agent.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                >
                    <AgentCard agent={agent} onClick={() => onAgentClick?.(agent)} />
                </motion.div>
            ))}

            {/* New Agent Card */}
            <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: agents.length * 0.1 }}
                onClick={onNewAgent}
                className="group min-h-[200px] rounded-sm border-2 border-dashed border-white/10 bg-transparent hover:border-primary/30 hover:bg-white/5 transition-all duration-300 flex flex-col items-center justify-center gap-3 cursor-pointer"
            >
                <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center group-hover:border-primary/50 group-hover:bg-primary/10 transition-all">
                    <Plus className="w-6 h-6 text-zinc-600 group-hover:text-primary transition-colors" />
                </div>
                <div className="text-center">
                    <p className="text-sm text-zinc-500 group-hover:text-zinc-300 transition-colors">Deploy New Agent</p>
                    <p className="text-[10px] text-zinc-700 mt-1 uppercase tracking-widest">Click to initialize</p>
                </div>
            </motion.button>
        </div>
    );
}
