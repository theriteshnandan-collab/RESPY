"use client";

import { motion, useMotionValue, useTransform, useAnimation } from "framer-motion";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Calendar, Heart, MessageCircle, Repeat2, Share } from "lucide-react";

interface TweetPayload {
    body: string;
}

interface TweetCardProps {
    id: string;
    payload: TweetPayload;
    description: string;
    onSwipe: (id: string, direction: "approve" | "reject") => void;
    index: number;
}

export function TweetCard({ id, payload, description, onSwipe, index }: TweetCardProps) {
    const controls = useAnimation();
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-10, 10]);
    const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0, 1, 1, 1, 0]);

    // Background color shifts on drag
    const background = useTransform(
        x,
        [-200, 0, 200],
        ["rgba(239, 68, 68, 0.2)", "rgba(24, 24, 27, 0.6)", "rgba(34, 197, 94, 0.2)"]
    );

    const handleDragEnd = async (event: any, info: any) => {
        const offset = info.offset.x;
        const velocity = info.velocity.x;

        if (offset > 100 || velocity > 500) {
            await controls.start({ x: 500, opacity: 0 });
            onSwipe(id, "approve");
        } else if (offset < -100 || velocity < -500) {
            await controls.start({ x: -500, opacity: 0 });
            onSwipe(id, "reject");
        } else {
            controls.start({ x: 0, opacity: 1 });
        }
    };

    return (
        <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            style={{ x, rotate, opacity, background }}
            animate={controls}
            onDragEnd={handleDragEnd}
            className="absolute w-full max-w-md cursor-grab active:cursor-grabbing hover:scale-[1.02] transition-transform duration-200"
            // Stack effect: cards behind are smaller and lower opacity
            initial={{ scale: 1 - index * 0.05, y: index * 20, zIndex: 100 - index }}
        >
            <div className="backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl bg-zinc-950/50">
                {/* Header */}
                <div className="flex items-center gap-3 mb-4">
                    <Avatar className="h-10 w-10 border border-white/10">
                        <AvatarImage src="/agents/mercury-avatar.png" />
                        <AvatarFallback>M</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-white">Mercury</span>
                            <Badge variant="outline" className="text-[10px] h-4 border-cyan-500/30 text-cyan-400 bg-cyan-950/20">
                                NEWS AGENT
                            </Badge>
                        </div>
                        <span className="text-xs text-zinc-500">@autocorp_mercury</span>
                    </div>
                    <div className="text-xs text-zinc-600 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>Now</span>
                    </div>
                </div>

                {/* Content */}
                <div className="text-base text-zinc-200 leading-relaxed mb-6 whitespace-pre-wrap font-sans">
                    {payload.body}
                </div>

                {/* Fake Metrics (for vibe) */}
                <div className="flex justify-between text-zinc-500 pt-4 border-t border-white/5">
                    <div className="flex items-center gap-1.5 text-xs group hover:text-cyan-400 transition-colors">
                        <MessageCircle className="h-4 w-4" />
                        <span>0</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs group hover:text-green-400 transition-colors">
                        <Repeat2 className="h-4 w-4" />
                        <span>0</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs group hover:text-pink-400 transition-colors">
                        <Heart className="h-4 w-4" />
                        <span>0</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs group hover:text-white transition-colors">
                        <Share className="h-4 w-4" />
                    </div>
                </div>

                {/* Overlay Text tips */}
                <motion.div
                    style={{ opacity: useTransform(x, [50, 150], [0, 1]) }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                    <div className="text-green-500 font-black text-4xl border-4 border-green-500 rounded-lg px-4 py-2 -rotate-12 bg-black/50 backdrop-blur-sm">
                        APPROVE
                    </div>
                </motion.div>

                <motion.div
                    style={{ opacity: useTransform(x, [-150, -50], [1, 0]) }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                    <div className="text-red-500 font-black text-4xl border-4 border-red-500 rounded-lg px-4 py-2 rotate-12 bg-black/50 backdrop-blur-sm">
                        REJECT
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
}
