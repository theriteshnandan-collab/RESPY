"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Scale, Vote, Mail, Twitter, DollarSign, CheckCircle2, XCircle, Clock, Gavel, Loader2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Proposal } from "@/lib/external/air-gap"; // Use shared type if possible, or redefine

interface UIProposal {
    id: string;
    agentId: string;
    description: string;
    serviceType: string;
    status: string;
    payload: any;
    createdAt: string;
}

export default function GovernancePage() {
    const { user, loading } = useAuth();
    const [proposals, setProposals] = useState<UIProposal[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const supabase = createClient();

    // Auth guard
    if (!loading && !user) {
        redirect("/login");
    }

    const fetchProposals = async () => {
        setIsLoading(true);
        // Fetch Pending External Proposals (Air Gap)
        const { data: externalData, error } = await supabase
            .from("external_proposals")
            .select("*")
            .order("created_at", { ascending: false });

        if (externalData) {
            const mapped: UIProposal[] = externalData.map((p: any) => ({
                id: p.id,
                agentId: p.agent_id,
                description: p.description || "External Action Request",
                serviceType: p.service_type,
                status: p.status,
                payload: p.payload,
                createdAt: p.created_at
            }));
            setProposals(mapped);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchProposals();
        const interval = setInterval(fetchProposals, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    const handleVote = async (id: string, action: "approve" | "reject") => {
        setProcessingId(id);
        try {
            const res = await fetch("/api/governance/approve", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ proposalId: id, action }),
            });

            if (res.ok) {
                // Refresh list
                await fetchProposals();
            } else {
                alert("Failed to process proposal");
            }
        } catch (e) {
            console.error(e);
        } finally {
            setProcessingId(null);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case "EMAIL": return Mail;
            case "TWITTER": return Twitter;
            case "STRIPE": return DollarSign;
            default: return Scale;
        }
    };

    const getColor = (type: string) => {
        switch (type) {
            case "EMAIL": return "text-orange-400 border-orange-500/30 bg-orange-500/10";
            case "TWITTER": return "text-cyan-400 border-cyan-500/30 bg-cyan-500/10";
            case "STRIPE": return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
            default: return "text-zinc-400 border-zinc-500/30 bg-zinc-500/10";
        }
    };

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 border border-purple-500/30 bg-purple-500/10 flex items-center justify-center">
                            <Gavel className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h1 className="font-mono text-2xl font-bold text-white tracking-tight">DAO GOVERNANCE</h1>
                            <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest">
                                HUMAN-IN-THE-LOOP PROTOCOL // AIR GAP SECURE
                            </p>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: Pending Approval Queue */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <ShieldAlert className="w-4 h-4 text-amber-400" />
                            <span className="font-mono text-sm text-white uppercase tracking-wider">Approval Queue</span>
                        </div>

                        {isLoading && proposals.length === 0 ? (
                            <div className="text-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin mx-auto text-zinc-600" />
                            </div>
                        ) : proposals.filter(p => p.status === 'pending').length === 0 ? (
                            <div className="border border-zinc-800 bg-zinc-900/20 p-8 text-center">
                                <CheckCircle2 className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
                                <div className="font-mono text-zinc-500">No pending proposals.</div>
                                <div className="font-mono text-xs text-zinc-600 mt-1">System is autonomous.</div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <AnimatePresence>
                                    {proposals.filter(p => p.status === 'pending').map((p) => {
                                        const Icon = getIcon(p.serviceType);
                                        return (
                                            <motion.div
                                                key={p.id}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, x: -100 }}
                                                className="border border-zinc-800 bg-zinc-900/50 p-4 relative group"
                                            >
                                                <div className="flex items-start gap-4">
                                                    <div className={cn("w-10 h-10 border flex items-center justify-center shrink-0", getColor(p.serviceType))}>
                                                        <Icon className="w-5 h-5" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="font-mono text-xs font-bold text-white uppercase">{p.serviceType} PROPOSAL</span>
                                                            <span className="font-mono text-[10px] text-zinc-500">{new Date(p.createdAt).toLocaleTimeString()}</span>
                                                        </div>
                                                        <p className="font-mono text-sm text-zinc-300 mb-2">{p.description}</p>
                                                        <div className="bg-black/50 p-2 border border-zinc-800 font-mono text-[10px] text-zinc-400 truncate">
                                                            {JSON.stringify(p.payload)}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 mt-4 ml-14">
                                                    <button
                                                        onClick={() => handleVote(p.id, "approve")}
                                                        disabled={processingId === p.id}
                                                        className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 py-2 px-4 font-mono text-xs uppercase font-bold transition-colors flex items-center justify-center gap-2"
                                                    >
                                                        {processingId === p.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                                                        AUTHORIZE
                                                    </button>
                                                    <button
                                                        onClick={() => handleVote(p.id, "reject")}
                                                        disabled={processingId === p.id}
                                                        className="flex-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/50 text-red-400 py-2 px-4 font-mono text-xs uppercase font-bold transition-colors flex items-center justify-center gap-2"
                                                    >
                                                        <XCircle className="w-3 h-3" />
                                                        DENY
                                                    </button>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>

                    {/* Right: History Log */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Clock className="w-4 h-4 text-zinc-400" />
                            <span className="font-mono text-sm text-white uppercase tracking-wider">History Log</span>
                        </div>
                        <div className="border border-zinc-800 bg-black/40 h-[600px] overflow-y-auto p-2 space-y-2">
                            {proposals.filter(p => p.status !== 'pending').map((p) => (
                                <div key={p.id} className="p-3 border border-zinc-800 bg-zinc-900/30">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className={cn("font-mono text-[10px] px-1.5 py-0.5 border",
                                            p.status === 'executed' ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" :
                                                p.status === 'rejected' ? "text-red-400 border-red-500/30 bg-red-500/10" :
                                                    "text-zinc-400 border-zinc-500/30"
                                        )}>
                                            {p.status.toUpperCase()}
                                        </span>
                                        <span className="font-mono text-[9px] text-zinc-600">{new Date(p.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    <div className="font-mono text-xs text-zinc-400 line-clamp-2">{p.description}</div>
                                </div>
                            ))}
                            {proposals.filter(p => p.status !== 'pending').length === 0 && (
                                <div className="text-center py-8 text-zinc-600 font-mono text-xs">No history found.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </Shell>
    );
}
