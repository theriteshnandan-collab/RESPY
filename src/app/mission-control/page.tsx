"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import { motion } from "framer-motion";
import {
    LayoutGrid,
    Wallet,
    Activity,
    TrendingUp,
    Zap,
    Clock,
    Play,
    Package,
    Star,
    DollarSign,
    Users,
    Target
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Agent {
    id: string;
    name: string;
    agent_type: string;
    success_rate: number;
    tasks_completed: number;
    status: string;
    wallet_balance?: number;
}

interface Transaction {
    id: string;
    amount: number;
    transaction_type: string;
    description: string;
    created_at: string;
}

interface Goal {
    id: string;
    agent_type: string;
    description: string;
    frequency: string;
    status: string;
    next_run_at: string;
}

interface Listing {
    id: string;
    title: string;
    price_per_task: number;
    avg_rating: number;
    total_hires: number;
    category: string;
}

export default function MissionControlPage() {
    const [agents, setAgents] = useState<Agent[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [goals, setGoals] = useState<Goal[]>([]);
    const [listings, setListings] = useState<Listing[]>([]);
    const [totals, setTotals] = useState({ totalBalance: 0, totalEarned: 0 });
    const [nextPulse, setNextPulse] = useState("--:--:--");
    const [pulseLoading, setPulseLoading] = useState(false);
    const [loading, setLoading] = useState(true);

    // Initial Data Fetch
    useEffect(() => {
        const fetchData = async () => {
            try {
                // 1. Fetch Wallets (includes Agents via join)
                const treasuryRes = await fetch("/api/treasury?view=wallets");
                const treasuryData = await treasuryRes.json();

                if (treasuryData.success && treasuryData.data) {
                    const loadedAgents = treasuryData.data.wallets?.map((w: any) => ({
                        id: w.agent_dna?.id || w.id || "unknown",
                        name: w.agent_dna?.name || "Unknown Agent",
                        agent_type: w.agent_dna?.agent_type || "general",
                        success_rate: w.agent_dna?.success_rate || 100,
                        tasks_completed: 0,
                        status: "active",
                        wallet_balance: w.balance
                    })) || [];

                    setAgents(loadedAgents);
                    if (treasuryData.data.totals) {
                        setTotals(treasuryData.data.totals);
                    }
                }

                // 2. Fetch Recent Transactions
                const txRes = await fetch("/api/treasury?view=transactions");
                const txData = await txRes.json();
                if (txData.success && txData.data) {
                    setTransactions(txData.data.slice(0, 10));
                }

                // 3. Fetch Marketplace
                const marketRes = await fetch("/api/marketplace");
                const marketData = await marketRes.json();
                if (marketData.success) {
                    setListings(marketData.data || []);
                }

                // 4. Fetch Goals
                const goalsRes = await fetch("/api/goals");
                const goalsData = await goalsRes.json();
                if (goalsData.success) {
                    setGoals(goalsData.data || []);
                }
            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    // Countdown timer
    useEffect(() => {
        const interval = setInterval(() => {
            const activeGoals = goals.filter(g => g.status === "active");
            if (activeGoals.length > 0) {
                const nextGoal = activeGoals.sort((a, b) =>
                    new Date(a.next_run_at).getTime() - new Date(b.next_run_at).getTime()
                )[0];
                const diff = new Date(nextGoal.next_run_at).getTime() - Date.now();
                if (diff > 0) {
                    const hours = String(Math.floor(diff / (1000 * 60 * 60))).padStart(2, "0");
                    const minutes = String(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, "0");
                    const seconds = String(Math.floor((diff % (1000 * 60)) / 1000)).padStart(2, "0");
                    setNextPulse(`${hours}:${minutes}:${seconds}`);
                }
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [goals]);

    const triggerPulse = async () => {
        setPulseLoading(true);
        try {
            await fetch("/api/pulse", { method: "POST" });
        } finally {
            setPulseLoading(false);
        }
    };

    const typeColors: Record<string, string> = {
        sales: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
        marketing: "text-pink-400 border-pink-500/30 bg-pink-500/10",
        research: "text-blue-400 border-blue-500/30 bg-blue-500/10",
        coder: "text-green-400 border-green-500/30 bg-green-500/10",
        general: "text-zinc-400 border-zinc-500/30 bg-zinc-500/10",
    };

    const avgSuccessRate = agents.length > 0
        ? (agents.reduce((acc, a) => acc + (a.success_rate || 0), 0) / agents.length).toFixed(1)
        : "0";

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header Section */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 border border-cyan-500/30 bg-cyan-500/10 flex items-center justify-center">
                                <LayoutGrid className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div>
                                <h1 className="font-mono text-lg font-bold text-white tracking-tight">MISSION CONTROL</h1>
                                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                    COMMAND CENTER // REAL-TIME OVERVIEW
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={triggerPulse}
                            disabled={pulseLoading}
                            className="px-4 py-2 border border-emerald-500/50 bg-emerald-500/10 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                        >
                            <Play className={cn("w-3 h-3 inline mr-2", pulseLoading && "animate-pulse")} />
                            EXECUTE PULSE
                        </button>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-4 gap-3">
                        {[
                            { label: "TOTAL BALANCE", value: totals.totalBalance?.toLocaleString() || "0", icon: Wallet, color: "text-emerald-400" },
                            { label: "TOTAL EARNED", value: totals.totalEarned?.toLocaleString() || "0", icon: DollarSign, color: "text-amber-400" },
                            { label: "SUCCESS RATE", value: `${avgSuccessRate}%`, icon: TrendingUp, color: "text-cyan-400" },
                            { label: "ACTIVE GOALS", value: goals.filter(g => g.status === "active").length, icon: Target, color: "text-blue-400" },
                        ].map((stat) => (
                            <div key={stat.label} className="p-3 border border-zinc-800 bg-zinc-900/50">
                                <div className="flex items-center gap-2 mb-1">
                                    <stat.icon className={cn("w-3 h-3", stat.color)} />
                                    <span className="font-mono text-[9px] text-zinc-600 uppercase">{stat.label}</span>
                                </div>
                                <div className={cn("font-mono text-xl font-bold", stat.color)}>{stat.value}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-3 gap-4">
                    {/* Left: Agent Fleet */}
                    <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                        <div className="flex items-center gap-2 mb-4">
                            <Users className="w-4 h-4 text-amber-400" />
                            <span className="font-mono text-xs text-white uppercase tracking-wider">Agent Fleet</span>
                            <span className="ml-auto font-mono text-[10px] text-zinc-500">{agents.length} UNITS</span>
                        </div>
                        {loading ? (
                            <div className="text-center py-8">
                                <div className="w-6 h-6 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto" />
                            </div>
                        ) : agents.length === 0 ? (
                            <div className="text-center py-8 text-zinc-600 font-mono text-xs">
                                No agents deployed
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {agents.map((agent, i) => (
                                    <motion.div
                                        key={agent.id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className={cn("border p-2", typeColors[agent.agent_type] || typeColors.general)}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="font-mono text-xs font-bold text-white">{agent.name}</div>
                                                <div className="font-mono text-[9px] text-zinc-500 uppercase">{agent.agent_type}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-mono text-xs text-emerald-400">{agent.success_rate}%</div>
                                                <div className="font-mono text-[9px] text-zinc-500">{agent.wallet_balance?.toFixed(0) || 0} tokens</div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Center: Goals & Marketplace */}
                    <div className="space-y-4">
                        {/* Pulse Timer */}
                        <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Clock className="w-4 h-4 text-cyan-400" />
                                <span className="font-mono text-xs text-white uppercase tracking-wider">Next Autonomous Run</span>
                            </div>
                            <div className="font-mono text-3xl font-bold text-cyan-400 text-center py-2">
                                {nextPulse}
                            </div>
                        </div>

                        {/* Goals */}
                        <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Target className="w-4 h-4 text-blue-400" />
                                <span className="font-mono text-xs text-white uppercase tracking-wider">Active Goals</span>
                            </div>
                            {goals.length === 0 ? (
                                <div className="text-center py-4 text-zinc-600 font-mono text-xs">
                                    No goals defined
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {goals.slice(0, 5).map((goal) => (
                                        <div key={goal.id} className="flex items-center gap-2 p-2 border border-zinc-800 bg-zinc-900/50">
                                            <div className={cn(
                                                "w-2 h-2 rounded-full",
                                                goal.status === "active" ? "bg-emerald-400" : "bg-zinc-600"
                                            )} />
                                            <div className="flex-1">
                                                <div className="font-mono text-[10px] text-white">{goal.description}</div>
                                                <div className="font-mono text-[9px] text-zinc-500">{goal.frequency} • {goal.agent_type}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Marketplace Preview */}
                        <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Package className="w-4 h-4 text-pink-400" />
                                <span className="font-mono text-xs text-white uppercase tracking-wider">Marketplace</span>
                                <span className="ml-auto font-mono text-[10px] text-zinc-500">{listings.length} LISTINGS</span>
                            </div>
                            {listings.length === 0 ? (
                                <div className="text-center py-4 text-zinc-600 font-mono text-xs">
                                    No active listings
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {listings.slice(0, 3).map((listing) => (
                                        <div key={listing.id} className="p-2 border border-zinc-800 bg-zinc-900/50">
                                            <div className="flex items-center justify-between">
                                                <div className="font-mono text-[10px] text-white">{listing.title}</div>
                                                <div className="font-mono text-[10px] text-emerald-400">{listing.price_per_task} tokens</div>
                                            </div>
                                            <div className="flex items-center gap-3 mt-1">
                                                <span className="font-mono text-[9px] text-amber-400">
                                                    <Star className="w-2.5 h-2.5 inline mr-0.5" />
                                                    {listing.avg_rating?.toFixed(1) || "New"}
                                                </span>
                                                <span className="font-mono text-[9px] text-zinc-500">
                                                    {listing.total_hires} hires
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Activity Feed */}
                    <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                        <div className="flex items-center gap-2 mb-4">
                            <Activity className="w-4 h-4 text-emerald-400" />
                            <span className="font-mono text-xs text-white uppercase tracking-wider">Live Activity</span>
                        </div>
                        {transactions.length === 0 ? (
                            <div className="text-center py-8 text-zinc-600 font-mono text-xs">
                                No recent activity
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {transactions.map((tx, i) => (
                                    <motion.div
                                        key={tx.id}
                                        initial={{ opacity: 0, y: 5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.03 }}
                                        className="p-2 border border-zinc-800 bg-zinc-900/50"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-mono text-[10px] text-white flex-1 truncate">
                                                {tx.description || tx.transaction_type}
                                            </span>
                                            <span className={cn(
                                                "font-mono text-[10px] font-bold",
                                                tx.amount > 0 ? "text-emerald-400" : "text-red-400"
                                            )}>
                                                {tx.amount > 0 ? "+" : ""}{tx.amount}
                                            </span>
                                        </div>
                                        <div className="font-mono text-[9px] text-zinc-600 mt-0.5">
                                            {new Date(tx.created_at).toLocaleTimeString()}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Shell>
    );
}
