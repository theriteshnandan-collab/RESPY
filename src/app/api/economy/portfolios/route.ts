import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { InvestmentService } from "@/lib/economy/InvestmentService";
import { AgentType } from "@/lib/agents/core/types";

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const supabase = await createClient();

        // 1. Get all active agents (credits > 0) or agents who own stocks
        // For simplicity, just get all agents
        const { data: agents } = await supabase.from('agents').select('id, name, type, risk_profile');

        if (!agents) return NextResponse.json([]);

        // 2. Build portfolios
        const results = [];
        for (const agent of agents) {
            const portfolio = await InvestmentService.getPortfolio(agent.id);
            if (portfolio.length > 0) {
                const totalValue = portfolio.reduce((acc, p) => acc + (p.currentValue || 0), 0);
                const totalCost = portfolio.reduce((acc, p) => acc + ((p.average_buy_price || 0) * (p.quantity || 0)), 0);
                const totalPL = totalValue - totalCost;

                // Transform to UI format
                const stocks = portfolio.map(p => ({
                    symbol: p.symbol,
                    quantity: p.quantity,
                    avgPrice: p.average_buy_price,
                    currentPrice: p.currentPrice,
                    pl: p.pl,
                    plPercent: p.plPercent
                }));

                results.push({
                    agentName: agent.name,
                    agentType: agent.type,
                    totalValue,
                    totalPL,
                    stocks
                });
            }
        }

        // Sort by Total Value
        results.sort((a, b) => b.totalValue - a.totalValue);

        return NextResponse.json(results);
    } catch (error) {
        console.error("[API] Portfolio fetch failed", error);
        return NextResponse.json({ error: "Failed to fetch portfolios" }, { status: 500 });
    }
}
