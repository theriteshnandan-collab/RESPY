"use client";

import { Sidebar } from "./Sidebar";
import { useState, useEffect } from "react";
import { Wifi, Shield, Clock } from "lucide-react";

export function Shell({ children }: { children: React.ReactNode }) {
    const [time, setTime] = useState<string>("");

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setTime(now.toLocaleTimeString("en-US", {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex h-screen w-full overflow-hidden bg-black text-foreground">
            <Sidebar />
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
                {/* Corporation Header Bar */}
                <header className="h-12 flex items-center justify-between px-4 border-b border-zinc-800 bg-zinc-950 z-10 shrink-0">
                    <div className="flex items-center gap-4">
                        {/* Session ID */}
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                SESSION: 0x8A4F2B
                            </span>
                        </div>
                        <div className="h-4 w-px bg-zinc-800" />
                        {/* Security Status */}
                        <div className="flex items-center gap-1.5">
                            <Shield className="w-3 h-3 text-emerald-500" />
                            <span className="font-mono text-[10px] text-emerald-500 uppercase">SECURE</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Network Status */}
                        <div className="flex items-center gap-1.5">
                            <Wifi className="w-3 h-3 text-cyan-400" />
                            <span className="font-mono text-[10px] text-zinc-500">12ms</span>
                        </div>
                        <div className="h-4 w-px bg-zinc-800" />
                        {/* System Time */}
                        <div className="flex items-center gap-1.5">
                            <Clock className="w-3 h-3 text-zinc-600" />
                            <span className="font-mono text-[11px] text-zinc-400 tabular-nums">{time}</span>
                        </div>
                    </div>
                </header>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-hidden bg-zinc-950 relative">
                    <div className="h-full w-full">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
}
