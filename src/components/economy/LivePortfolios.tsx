"use client";
import { useEffect, useState } from "react";
import { PortfolioCard } from "./PortfolioCard";

interface PortfolioData {
    agentName: string;
    agentType: string;
    totalValue: number;
    totalPL: number;
    stocks: any[];
}

export function LivePortfolios() {
    const [portfolios, setPortfolios] = useState<PortfolioData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPortfolios();
        const interval = setInterval(fetchPortfolios, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, []);

    const fetchPortfolios = async () => {
        try {
            const res = await fetch('/api/economy/portfolios');
            if (res.ok) {
                const data = await res.json();
                setPortfolios(data);
            }
        } catch (error) {
            console.error("Failed to fetch portfolios", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="text-zinc-500 text-sm animate-pulse">Loading active traders...</div>;
    }

    if (portfolios.length === 0) {
        return (
            <div className="p-8 border border-zinc-800 rounded-xl bg-zinc-900/50 text-center">
                <div className="text-zinc-400 font-medium">No Active Traders</div>
                <div className="text-zinc-600 text-sm mt-1">
                    Agents are currently analyzing the market. Trades will appear here.
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                Active Funds
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {portfolios.map((p, i) => (
                    <PortfolioCard
                        key={i}
                        agentName={p.agentName}
                        agentType={p.agentType}
                        totalValue={p.totalValue}
                        totalPL={p.totalPL}
                        stocks={p.stocks}
                    />
                ))}
            </div>
        </div>
    );
}
