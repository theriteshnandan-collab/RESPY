"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion } from "framer-motion";
import { Activity, Clock, CheckCircle2, XCircle, Play, AlertCircle, Plus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Mission {
    id: string;
    name: string;
    description: string;
    status: "pending" | "active" | "completed" | "failed";
    progress: number;
    created_at: string;
    user_id?: string;
}

const statusConfig = {
    pending: { color: "text-zinc-400", bg: "bg-zinc-500/10", icon: Clock, label: "PENDING" },
    active: { color: "text-emerald-400", bg: "bg-emerald-500/10", icon: Play, label: "ACTIVE" },
    completed: { color: "text-blue-400", bg: "bg-blue-500/10", icon: CheckCircle2, label: "COMPLETE" },
    failed: { color: "text-red-400", bg: "bg-red-500/10", icon: XCircle, label: "FAILED" },
};

export default function MissionsPage() {
    const { user, loading: authLoading } = useAuth();
    const [missions, setMissions] = useState<Mission[]>([]);
    const [filter, setFilter] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [showNewMission, setShowNewMission] = useState(false);
    const [newMission, setNewMission] = useState({ name: "", description: "" });
    const [creating, setCreating] = useState(false);

    const supabase = createClient();

    // Auth guard
    if (!authLoading && !user) {
        redirect("/login");
    }

    // Fetch missions from Supabase
    useEffect(() => {
        if (!user) return;

        const fetchMissions = async () => {
            setLoading(true);
            const { data, error } = await supabase
                .from("missions")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching missions:", error);
            } else {
                setMissions(data || []);
            }
            setLoading(false);
        };

        fetchMissions();

        // Real-time subscription
        const channel = supabase
            .channel("missions-changes")
            .on("postgres_changes", { event: "*", schema: "public", table: "missions" }, (payload) => {
                if (payload.eventType === "INSERT") {
                    setMissions((prev) => [payload.new as Mission, ...prev]);
                } else if (payload.eventType === "UPDATE") {
                    setMissions((prev) => prev.map((m) => (m.id === payload.new.id ? payload.new as Mission : m)));
                } else if (payload.eventType === "DELETE") {
                    setMissions((prev) => prev.filter((m) => m.id !== payload.old.id));
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user, supabase]);

    // Create new mission
    const handleCreateMission = async () => {
        if (!newMission.name.trim() || !user) return;

        setCreating(true);
        const { error } = await supabase.from("missions").insert({
            name: newMission.name,
            description: newMission.description,
            status: "pending",
            progress: 0,
            user_id: user.id,
        });

        if (error) {
            console.error("Error creating mission:", error);
        } else {
            setNewMission({ name: "", description: "" });
            setShowNewMission(false);
        }
        setCreating(false);
    };

    const filteredMissions = filter
        ? missions.filter((m) => m.status === filter)
        : missions;

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 border border-blue-500/30 bg-blue-500/10 flex items-center justify-center">
                                <Activity className="w-5 h-5 text-blue-400" />
                            </div>
                            <div>
                                <h1 className="font-mono text-lg font-bold text-white tracking-tight">ACTIVE MISSIONS</h1>
                                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                    {loading ? "LOADING..." : `${missions.length} TOTAL // ${missions.filter(m => m.status === "active").length} IN PROGRESS`}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowNewMission(!showNewMission)}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs uppercase hover:bg-emerald-500/20 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            NEW MISSION
                        </button>
                    </div>

                    {/* New Mission Form */}
                    {showNewMission && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="border-t border-zinc-800 pt-4 mt-4 space-y-3"
                        >
                            <input
                                type="text"
                                placeholder="Mission Name..."
                                value={newMission.name}
                                onChange={(e) => setNewMission({ ...newMission, name: e.target.value })}
                                className="w-full bg-black/40 border border-zinc-700 px-4 py-2 font-mono text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50"
                            />
                            <textarea
                                placeholder="Mission Description..."
                                value={newMission.description}
                                onChange={(e) => setNewMission({ ...newMission, description: e.target.value })}
                                className="w-full bg-black/40 border border-zinc-700 px-4 py-2 font-mono text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 resize-none h-20"
                            />
                            <div className="flex gap-2">
                                <button
                                    onClick={handleCreateMission}
                                    disabled={creating || !newMission.name.trim()}
                                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-black font-mono text-xs uppercase hover:bg-emerald-400 transition-colors disabled:opacity-50"
                                >
                                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                    CREATE
                                </button>
                                <button
                                    onClick={() => setShowNewMission(false)}
                                    className="px-4 py-2 border border-zinc-700 text-zinc-400 font-mono text-xs uppercase hover:text-white transition-colors"
                                >
                                    CANCEL
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* Status Filter */}
                    <div className="flex gap-2">
                        <button
                            onClick={() => setFilter(null)}
                            className={cn(
                                "px-3 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors",
                                !filter
                                    ? "border-blue-500/50 bg-blue-500/10 text-blue-400"
                                    : "border-zinc-800 text-zinc-500 hover:text-white"
                            )}
                        >
                            ALL
                        </button>
                        {Object.entries(statusConfig).map(([key, config]) => {
                            const Icon = config.icon;
                            return (
                                <button
                                    key={key}
                                    onClick={() => setFilter(key)}
                                    className={cn(
                                        "px-3 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors flex items-center gap-1",
                                        filter === key
                                            ? `${config.bg} ${config.color} border-current/30`
                                            : "border-zinc-800 text-zinc-500 hover:text-white"
                                    )}
                                >
                                    <Icon className="w-3 h-3" />
                                    {config.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Missions List */}
                <div className="space-y-3">
                    {filteredMissions.map((mission, i) => {
                        const config = statusConfig[mission.status];
                        const Icon = config.icon;

                        return (
                            <motion.div
                                key={mission.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className="border border-zinc-800 bg-zinc-900/50 p-4 hover:bg-zinc-900 transition-colors"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-3">
                                        <div className={cn("p-2 border", config.bg, `border-${config.color.replace('text-', '')}/30`)}>
                                            <Icon className={cn("w-4 h-4", config.color)} />
                                        </div>
                                        <div>
                                            <h3 className="font-mono text-sm font-bold text-white">{mission.name}</h3>
                                            <p className="font-mono text-[10px] text-zinc-500">{mission.description}</p>
                                        </div>
                                    </div>
                                    <span className={cn(
                                        "px-2 py-1 font-mono text-[9px] uppercase border",
                                        config.bg, config.color
                                    )}>
                                        {config.label}
                                    </span>
                                </div>

                                {/* Progress Bar */}
                                {mission.status === "active" && (
                                    <div className="mt-3">
                                        <div className="flex justify-between font-mono text-[9px] text-zinc-500 mb-1">
                                            <span>PROGRESS</span>
                                            <span className="text-emerald-400">{mission.progress}%</span>
                                        </div>
                                        <div className="h-1 bg-zinc-800 overflow-hidden">
                                            <motion.div
                                                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${mission.progress}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center gap-2 mt-3 font-mono text-[9px] text-zinc-600">
                                    <Clock className="w-3 h-3" />
                                    {formatDate(mission.created_at)}
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </Shell>
    );
}
