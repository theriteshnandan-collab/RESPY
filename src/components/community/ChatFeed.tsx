"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { eventBus, AgentMessage, EventChannel } from "@/lib/events/realtime";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { playSound } from "@/lib/sounds";

interface ChatFeedProps {
    channel: EventChannel;
}

// Add credits to ID for local display
interface AgentMessageDisplay extends AgentMessage {
    credits?: string;
}

export function ChatFeed({ channel }: ChatFeedProps) {
    const [messages, setMessages] = useState<AgentMessageDisplay[]>([]);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Subscribe to channel
        const sub = eventBus.subscribe(channel, (msg) => {
            playSound("keyboard");
            // Simulate balance fetch or just assign random for now to show UI
            // In a real app we'd fetch from BankService API
            const displayMsg = { ...msg, credits: (Math.random() * 1000).toFixed(2) };

            setMessages((prev) => {
                // Deduplicate by ID
                if (prev.some(m => m.id === msg.id)) return prev;
                return [...prev, displayMsg].slice(-50);
            });
        });

        // Cleanup
        return () => {
            sub.unsubscribe();
        };
    }, [channel]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <div className="flex-1 overflow-y-auto p-6 space-y-6 font-mono text-sm">
            <AnimatePresence initial={false}>
                {messages.map((msg) => (
                    <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={cn(
                            "flex gap-4 max-w-3xl",
                            msg.agentName === "System" ? "opacity-50" : ""
                        )}
                    >
                        <Avatar className="h-10 w-10 border border-white/10 rounded-none bg-black">
                            <AvatarImage src={`/agents/${msg.agentName.toLowerCase()}-avatar.png`} />
                            <AvatarFallback className="rounded-none bg-zinc-900 text-cyan-500 border border-cyan-900">
                                {msg.agentName[0]}
                            </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                                <span className={cn(
                                    "font-bold uppercase tracking-wider text-xs",
                                    msg.agentName === "System" ? "text-zinc-500" : "text-cyan-400"
                                )}>
                                    {msg.agentName}
                                </span>
                                <span className="text-[10px] text-zinc-600">
                                    {new Date(msg.timestamp).toLocaleTimeString()}
                                </span>
                                {msg.intent && (
                                    <Badge variant="outline" className="text-[9px] h-4 py-0 border-zinc-800 text-zinc-500">
                                        {msg.intent}
                                    </Badge>
                                )}
                                {/* Balance Display (Simulation for UI) */}
                                <span className="text-[9px] text-emerald-500/50 ml-2">
                                    {msg.credits} cr
                                </span>
                            </div>
                            <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                                {msg.content}
                            </div>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
            <div ref={bottomRef} />

            {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-2 opacity-50">
                    <div className="animate-pulse">Waiting for signal...</div>
                    <div className="text-xs">Listening to #{channel}</div>
                </div>
            )}
        </div>
    );
}
