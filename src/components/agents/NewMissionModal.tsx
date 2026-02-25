"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Cpu, Zap, Target, Bot, Loader2, TrendingUp, Code } from "lucide-react";
import { cn } from "@/lib/utils";

const agentTypes = [
    { id: "sales", name: "SalesAgent", icon: Zap, description: "Lead generation & outreach" },
    { id: "research", name: "ResearchBot", icon: Target, description: "Data collection & analysis" },
    { id: "marketing", name: "GrowthGenius", icon: TrendingUp, description: "Viral content & trends" },
    { id: "coder", name: "DevBot", icon: Code, description: "Code review & testing" },
];

interface NewMissionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (mission: { type: string; task: string }) => void;
}

export function NewMissionModal({ isOpen, onClose, onSubmit }: NewMissionModalProps) {
    const [selectedType, setSelectedType] = useState<string | null>(null);
    const [task, setTask] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async () => {
        if (!selectedType || !task) return;
        setIsLoading(true);
        await onSubmit({ type: selectedType, task });
        setIsLoading(false);
        setTask("");
        setSelectedType(null);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed inset-0 flex items-center justify-center z-50 p-4"
                    >
                        <div className="w-full max-w-lg bg-zinc-900 border border-white/10 rounded-sm shadow-2xl overflow-hidden">
                            {/* Header */}
                            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-black/40">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-primary/20 rounded-sm flex items-center justify-center">
                                        <Cpu className="w-4 h-4 text-primary" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-white">Initialize New Mission</h2>
                                        <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Deploy Autonomous Agent</p>
                                    </div>
                                </div>
                                <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-sm transition-colors">
                                    <X className="w-5 h-5 text-zinc-500" />
                                </button>
                            </div>

                            {/* Body */}
                            <div className="p-6 space-y-6">
                                {/* Agent Type Selection */}
                                <div>
                                    <label className="block text-xs text-zinc-400 uppercase tracking-wider mb-3">
                                        Select Agent Type
                                    </label>
                                    <div className="grid grid-cols-2 gap-3">
                                        {agentTypes.map((type) => (
                                            <button
                                                key={type.id}
                                                onClick={() => setSelectedType(type.id)}
                                                className={cn(
                                                    "p-4 rounded-sm border transition-all text-left",
                                                    selectedType === type.id
                                                        ? "border-primary bg-primary/10 shadow-[0_0_20px_rgba(234,88,12,0.2)]"
                                                        : "border-white/5 bg-white/5 hover:border-white/20"
                                                )}
                                            >
                                                <type.icon className={cn(
                                                    "w-6 h-6 mb-2",
                                                    selectedType === type.id ? "text-primary" : "text-zinc-500"
                                                )} />
                                                <div className="text-sm font-medium text-white">{type.name}</div>
                                                <div className="text-[10px] text-zinc-500 mt-1">{type.description}</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Task Input */}
                                <div>
                                    <label className="block text-xs text-zinc-400 uppercase tracking-wider mb-3">
                                        Mission Objective
                                    </label>
                                    <textarea
                                        value={task}
                                        onChange={(e) => setTask(e.target.value)}
                                        placeholder="e.g., Find 500 crypto startup founders on Twitter and collect their emails..."
                                        rows={4}
                                        className="w-full bg-black/40 border border-white/10 rounded-sm px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 resize-none font-mono"
                                    />
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5 bg-black/20">
                                <button
                                    onClick={onClose}
                                    className="px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={!selectedType || !task || isLoading}
                                    className={cn(
                                        "px-6 py-2 bg-primary text-black font-medium text-sm flex items-center gap-2 transition-all",
                                        (!selectedType || !task || isLoading)
                                            ? "opacity-50 cursor-not-allowed"
                                            : "hover:bg-primary/90"
                                    )}
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Deploying...
                                        </>
                                    ) : (
                                        <>
                                            <Zap className="w-4 h-4" />
                                            Deploy Agent
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
