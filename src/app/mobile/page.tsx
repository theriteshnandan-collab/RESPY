"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    Hexagon, Users, Activity, Wallet, Bell, ChevronRight,
    Zap, TrendingUp, CheckCircle2, AlertCircle, Menu, X,
    Brain, Scale, Package
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface Agent {
    id: string;
    name: string;
    type: string;
    status: string;
}

interface QuickStat {
    label: string;
    value: string;
    icon: typeof Users;
    color: string;
    trend?: string;
}

export default function MobileCommandPage() {
    const { user, loading } = useAuth();
    const [agents, setAgents] = useState<Agent[]>([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [greeting, setGreeting] = useState("Good evening");

    const supabase = createClient();

    // Auth guard
    if (!loading && !user) {
        redirect("/login");
    }

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting("Good morning");
        else if (hour < 18) setGreeting("Good afternoon");
        else setGreeting("Good evening");

        const fetchAgents = async () => {
            const { data } = await supabase.from("agents").select("*");
            if (data) setAgents(data);
        };
        fetchAgents();
    }, []);

    const activeAgents = agents.filter(a => a.status === "running").length;

    const stats: QuickStat[] = [
        { label: "Active Units", value: activeAgents.toString(), icon: Users, color: "text-emerald-400", trend: "+2" },
        { label: "Fleet Size", value: agents.length.toString(), icon: Zap, color: "text-blue-400" },
        { label: "Treasury", value: "$16K", icon: Wallet, color: "text-amber-400", trend: "+12%" },
        { label: "Uptime", value: "99.9%", icon: TrendingUp, color: "text-cyan-400" },
    ];

    const quickActions = [
        { label: "THE HIVE", href: "/agents", icon: Users, desc: "Manage fleet", color: "border-amber-500/30 bg-amber-500/10 text-amber-400" },
        { label: "MEMORY", href: "/memory", icon: Brain, desc: "Vector store", color: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400" },
        { label: "DAO", href: "/governance", icon: Scale, desc: "Governance", color: "border-purple-500/30 bg-purple-500/10 text-purple-400" },
        { label: "MARKET", href: "/marketplace", icon: Package, desc: "Skills", color: "border-green-500/30 bg-green-500/10 text-green-400" },
    ];

    const recentAlerts = [
        { type: "success", message: "Lead campaign completed", time: "2m ago" },
        { type: "info", message: "New proposal: Scale to 20 units", time: "15m ago" },
        { type: "warning", message: "Memory usage at 78%", time: "1h ago" },
    ];

    return (
        <div className="min-h-screen bg-black text-white pb-20">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800 px-4 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
                            <Hexagon className="w-5 h-5 text-black" />
                        </div>
                        <div>
                            <h1 className="font-mono text-sm font-bold">AUTOCORP</h1>
                            <div className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="font-mono text-[9px] text-emerald-400">ONLINE</span>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="p-2 border border-zinc-800 bg-zinc-900"
                    >
                        {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </header>

            {/* Menu Overlay */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed inset-x-0 top-16 z-40 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 p-4"
                    >
                        <nav className="grid grid-cols-2 gap-3">
                            {quickActions.map((action) => (
                                <Link
                                    key={action.label}
                                    href={action.href}
                                    onClick={() => setIsMenuOpen(false)}
                                    className={cn("p-3 border flex items-center gap-2", action.color)}
                                >
                                    <action.icon className="w-4 h-4" />
                                    <span className="font-mono text-xs">{action.label}</span>
                                </Link>
                            ))}
                        </nav>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Content */}
            <main className="px-4 py-6 space-y-6">
                {/* Greeting */}
                <div>
                    <h2 className="font-mono text-lg text-zinc-400">{greeting},</h2>
                    <h1 className="font-mono text-2xl font-bold">Chairman</h1>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-3">
                    {stats.map((stat) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="p-4 border border-zinc-800 bg-zinc-900/50"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <stat.icon className={cn("w-4 h-4", stat.color)} />
                                {stat.trend && (
                                    <span className="font-mono text-[9px] text-emerald-400">{stat.trend}</span>
                                )}
                            </div>
                            <div className={cn("font-mono text-2xl font-bold", stat.color)}>{stat.value}</div>
                            <div className="font-mono text-[10px] text-zinc-500 uppercase">{stat.label}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Quick Actions */}
                <div>
                    <h3 className="font-mono text-xs text-zinc-500 uppercase mb-3">Quick Actions</h3>
                    <div className="space-y-2">
                        {quickActions.map((action) => (
                            <Link
                                key={action.label}
                                href={action.href}
                                className="flex items-center justify-between p-3 border border-zinc-800 bg-zinc-900/50 active:bg-zinc-800"
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn("p-2 border", action.color)}>
                                        <action.icon className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="font-mono text-sm font-bold">{action.label}</div>
                                        <div className="font-mono text-[10px] text-zinc-500">{action.desc}</div>
                                    </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-zinc-600" />
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Recent Alerts */}
                <div>
                    <h3 className="font-mono text-xs text-zinc-500 uppercase mb-3">Recent Activity</h3>
                    <div className="space-y-2">
                        {recentAlerts.map((alert, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="flex items-start gap-3 p-3 border border-zinc-800 bg-zinc-900/50"
                            >
                                {alert.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5" />}
                                {alert.type === "info" && <Bell className="w-4 h-4 text-blue-400 mt-0.5" />}
                                {alert.type === "warning" && <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5" />}
                                <div className="flex-1">
                                    <div className="font-mono text-xs text-white">{alert.message}</div>
                                    <div className="font-mono text-[9px] text-zinc-600">{alert.time}</div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </main>

            {/* Bottom Nav */}
            <nav className="fixed bottom-0 inset-x-0 bg-zinc-950 border-t border-zinc-800 px-6 py-3">
                <div className="flex items-center justify-around">
                    <Link href="/mobile" className="flex flex-col items-center gap-1">
                        <Hexagon className="w-5 h-5 text-emerald-400" />
                        <span className="font-mono text-[9px] text-emerald-400">HOME</span>
                    </Link>
                    <Link href="/agents" className="flex flex-col items-center gap-1">
                        <Users className="w-5 h-5 text-zinc-500" />
                        <span className="font-mono text-[9px] text-zinc-500">HIVE</span>
                    </Link>
                    <Link href="/missions" className="flex flex-col items-center gap-1">
                        <Activity className="w-5 h-5 text-zinc-500" />
                        <span className="font-mono text-[9px] text-zinc-500">OPS</span>
                    </Link>
                    <Link href="/governance" className="flex flex-col items-center gap-1">
                        <Wallet className="w-5 h-5 text-zinc-500" />
                        <span className="font-mono text-[9px] text-zinc-500">DAO</span>
                    </Link>
                </div>
            </nav>
        </div>
    );
}
