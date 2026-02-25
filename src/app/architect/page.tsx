"use client";

import { useEffect, useState } from "react";
import { Proposal } from "@/lib/architect/ProposalService";
import { ProposalService } from "@/lib/architect/ProposalService";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, FileCode, GitCommit, AlertTriangle } from "lucide-react";
import clsx from "clsx";

/**
 * Air Gap Dashboard
 * Review autonomous code proposals before they hit the codebase.
 */
export default function ArchitectPage() {
    const [proposals, setProposals] = useState<Proposal[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProposals();
    }, []);

    async function fetchProposals() {
        setLoading(true);
        // In client-side, we should use an API route, but for MVP we can use a server action or direct if strict RLS/keys allowed.
        // But wait, ProposalService uses 'createSystemClient' which uses Service Key (Node only).
        // This component cannot import ProposalService directly if it uses 'fs' or 'process.env.SERVICE_KEY'.
        // We MUST create an API route.
        // For now, I'll fetch from API.
        try {
            const res = await fetch('/api/architect/proposals');
            const data = await res.json();
            setProposals(data.proposals || []);
        } catch (e) {
            console.error("Failed to load proposals", e);
        }
        setLoading(false);
    }

    async function handleApprove(id: string) {
        if (!confirm("This will merge code into the project. Are you sure?")) return;
        await fetch(`/api/architect/proposals/${id}/approve`, { method: 'POST' });
        fetchProposals();
    }

    async function handleReject(id: string) {
        await fetch(`/api/architect/proposals/${id}/reject`, { method: 'POST' });
        fetchProposals();
    }

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-4xl font-black text-zinc-100 flex items-center gap-3">
                        <GitCommit className="w-10 h-10 text-emerald-500" />
                        THE ARCHITECT
                    </h1>
                    <p className="text-zinc-400 mt-2 font-mono uppercase tracking-widest text-sm">
                        Authorization Level: <span className="text-red-500">ROOT</span> | Air Gap Status: <span className="text-emerald-500">ACTIVE</span>
                    </p>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-lg flex gap-4">
                    <div className="text-center">
                        <div className="text-2xl font-bold text-white">{proposals.filter(p => p.status === 'pending').length}</div>
                        <div className="text-xs text-zinc-500 uppercase">Pending</div>
                    </div>
                </div>
            </header>

            {loading ? (
                <div className="text-center py-20 text-zinc-500 animate-pulse">Scanning Neural link...</div>
            ) : proposals.length === 0 ? (
                <Card className="min-h-[300px] flex items-center justify-center border-dashed border-zinc-800 bg-zinc-950/30">
                    <div className="text-center">
                        <Check className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-zinc-300">All Clear</h3>
                        <p className="text-zinc-500">No autonomous changes pending review.</p>
                    </div>
                </Card>
            ) : (
                <div className="grid gap-6">
                    {proposals.map((p) => (
                        <ProposalCard
                            key={p.id}
                            proposal={p}
                            onApprove={handleApprove}
                            onReject={handleReject}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function ProposalCard({ proposal, onApprove, onReject }: { proposal: Proposal, onApprove: (id: string) => void, onReject: (id: string) => void }) {
    return (
        <Card className="bg-zinc-950 border-zinc-800 overflow-hidden">
            <div className="flex border-b border-zinc-900">
                {/* Header */}
                <div className="p-4 flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        <Badge variant="outline" className={clsx(
                            "uppercase text-[10px]",
                            proposal.status === 'pending' ? "text-amber-500 border-amber-500/20 bg-amber-500/10" : "text-zinc-500"
                        )}>
                            {proposal.status}
                        </Badge>
                        <h3 className="text-lg font-bold text-zinc-100">{proposal.title}</h3>
                    </div>
                    <p className="text-sm text-zinc-400 mb-4">{proposal.description}</p>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
                        <FileCode className="w-3 h-3" />
                        {proposal.target_file}
                    </div>
                </div>

                {/* Actions */}
                {proposal.status === 'pending' && (
                    <div className="p-4 flex flex-col gap-2 justify-center border-l border-zinc-900 bg-zinc-900/20 w-48">
                        <Button onClick={() => onApprove(proposal.id)} className="w-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-emerald-500/20">
                            <Check className="w-4 h-4 mr-2" />
                            Approve
                        </Button>
                        <Button onClick={() => onReject(proposal.id)} variant="ghost" className="w-full text-red-500 hover:bg-red-500/10 hover:text-red-400">
                            <X className="w-4 h-4 mr-2" />
                            Reject
                        </Button>
                    </div>
                )}
            </div>

            {/* Diff View */}
            <div className="bg-[#0d1117] p-4 overflow-x-auto text-sm font-mono text-zinc-300">
                <pre>{proposal.diff}</pre>
            </div>
        </Card>
    );
}
