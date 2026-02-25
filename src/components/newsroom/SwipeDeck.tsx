"use client";

import { useEffect, useState } from "react";
import { TweetCard } from "./TweetCard";
import { AnimatePresence } from "framer-motion";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { playSound } from "@/lib/sounds";

interface Proposal {
    id: string;
    agent_id: string;
    service_type: "TWITTER" | "EMAIL" | "STRIPE";
    payload: { body: string };
    description: string;
}

export function SwipeDeck() {
    const [proposals, setProposals] = useState<Proposal[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchQueue = async () => {
        try {
            // Using existing API to get queue (we might need a cleaner endpoint or filter client-side)
            const res = await fetch("/api/governance/queue");
            const data = await res.json();

            // Filter for only Pending Twitter proposals
            const tweets = (data.proposals || []).filter((p: any) =>
                p.service_type === "TWITTER" && p.status === "pending"
            );

            setProposals(tweets);
        } catch (error) {
            console.error("Failed to fetch queue", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchQueue();
    }, []);

    const handleSwipe = async (id: string, direction: "approve" | "reject") => {
        // Optimistic update: Remove from UI immediately
        setProposals(prev => prev.filter(p => p.id !== id));

        // Play Sound
        playSound(direction === "approve" ? "success" : "click");

        // API Call
        try {
            await fetch(`/api/governance/${direction}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ proposalId: id })
            });
        } catch (error) {
            console.error("Action failed", error);
            // Revert would happen here in a real app
        }
    };

    if (loading) return <div className="text-zinc-500 animate-pulse">Scanning frequencies...</div>;

    if (proposals.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center p-8 bg-zinc-900/30 rounded-3xl border border-dashed border-zinc-800">
                <div className="text-3xl mb-2">✅</div>
                <h3 className="text-xl font-bold text-zinc-100">All Caught Up</h3>
                <p className="text-zinc-500 max-w-xs mt-2">
                    Mercury has no new drafts clearly. Check back after the next news cycle (09:00 AM).
                </p>
                <Button variant="outline" className="mt-6" onClick={fetchQueue}>
                    Refresh Feed
                </Button>
            </div>
        );
    }

    return (
        <div className="relative w-full max-w-md h-[500px] flex items-center justify-center">
            <AnimatePresence>
                {/* Take the first 3 for stacking context, but only drag the first one */}
                {proposals.slice(0, 3).map((proposal, index) => (
                    <TweetCard
                        key={proposal.id}
                        {...proposal}
                        index={index}
                        onSwipe={handleSwipe}
                    />
                )).reverse()}
                {/* Reverse so the first element is on top (z-index logic matches array order in some impls, but we forced zIndex) */}
            </AnimatePresence>

            {/* Manual Controls for non-mobile */}
            <div className="absolute -bottom-20 flex gap-4">
                <Button
                    variant="outline"
                    size="icon"
                    className="h-14 w-14 rounded-full border-red-500/20 text-red-500 hover:bg-red-950/30 hover:text-red-400"
                    onClick={() => handleSwipe(proposals[0].id, "reject")}
                >
                    <X className="h-6 w-6" />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    className="h-14 w-14 rounded-full border-green-500/20 text-green-500 hover:bg-green-950/30 hover:text-green-400"
                    onClick={() => handleSwipe(proposals[0].id, "approve")}
                >
                    <Check className="h-6 w-6" />
                </Button>
            </div>
        </div>
    );
}
