"use client";

import { SwipeDeck } from "@/components/newsroom/SwipeDeck";
import { Button } from "@/components/ui/button";
import { playSound } from "@/lib/sounds";

export default function NewsroomPage() {
    return (
        <div className="p-8 h-full min-h-screen bg-[#0a0a0a] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.1),rgba(255,255,255,0))] text-white flex flex-col items-center">

            {/* Header */}
            <div className="w-full max-w-4xl flex justify-between items-center mb-12">
                <div>
                    <h1 className="text-4xl font-black tracking-tighter bg-gradient-to-br from-white to-zinc-500 bg-clip-text text-transparent">
                        THE NEWSROOM
                    </h1>
                    <p className="text-zinc-500 mt-1">
                        Curate the narrative. Approve content before it goes live.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                            playSound("click");
                            // Trigger generation manually
                            await fetch("/api/cron/newsroom", { method: "POST" });
                            window.location.reload();
                        }}
                    >
                        ⚡ Trigger Agent
                    </Button>
                </div>
            </div>

            {/* Main Stage */}
            <div className="flex-1 w-full flex flex-col items-center justify-center relative">
                {/* Ambient Background Elements */}
                <div className="absolute w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />

                <SwipeDeck />
            </div>

            <div className="mt-12 text-zinc-800 text-xs uppercase tracking-widest">
                Autocorp Media Division • Secure Channel
            </div>
        </div>
    );
}
