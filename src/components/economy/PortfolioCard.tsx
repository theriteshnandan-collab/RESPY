"use client";
import { TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";

interface Stock {
    symbol: string;
    quantity: number;
    avgPrice: number;
    currentPrice: number;
    pl: number;
    plPercent: number;
}

interface PortfolioProps {
    agentName: string;
    agentType: string;
    totalValue: number;
    totalPL: number;
    stocks: Stock[];
}

export function PortfolioCard({ agentName, agentType, totalValue, totalPL, stocks }: PortfolioProps) {
    const isProfit = totalPL >= 0;

    return (
        <div className="w-full bg-black/40 border border-white/5 p-4 rounded-xl backdrop-blur-sm">
            {/* Header */}
            <div className="flex justify-between items-start mb-4">
                <div>
                    <div className="text-[10px] uppercase tracking-widest text-zinc-500">{agentType}</div>
                    <div className="text-lg font-bold text-white relative">
                        {agentName}
                        {stocks.length > 0 && (
                            <span className="absolute -top-1 -right-2 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        )}
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-xs text-zinc-500 uppercase tracking-widest">NAV</div>
                    <div className="text-xl font-mono font-bold text-white flex items-center justify-end gap-1">
                        <DollarSign className="w-4 h-4 text-emerald-500" />
                        {totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className={cn("text-xs font-mono flex items-center justify-end gap-1", isProfit ? "text-emerald-500" : "text-red-500")}>
                        {isProfit ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {totalPL > 0 ? "+" : ""}{totalPL.toFixed(2)}
                    </div>
                </div>
            </div>

            {/* Holdings List */}
            <div className="space-y-2">
                {stocks.length === 0 ? (
                    <div className="text-center py-4 text-xs text-zinc-600 italic">No active positions</div>
                ) : (
                    stocks.map(stock => (
                        <div key={stock.symbol} className="flex items-center justify-between p-2 bg-zinc-900/50 rounded border border-white/5 text-xs">
                            <div className="flex items-center gap-3">
                                <div className={cn("p-1.5 rounded font-bold w-12 text-center",
                                    stock.symbol === 'SALES' ? "bg-emerald-500/10 text-emerald-400" :
                                        stock.symbol === 'DEV' ? "bg-blue-500/10 text-blue-400" :
                                            "bg-amber-500/10 text-amber-400"
                                )}>
                                    {stock.symbol}
                                </div>
                                <div className="text-zinc-400">
                                    <span className="text-white font-mono font-bold">{stock.quantity}</span> units
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-zinc-300 font-mono">${stock.currentPrice.toFixed(2)}</div>
                                <div className={cn("font-mono font-bold", stock.pl >= 0 ? "text-emerald-500" : "text-red-500")}>
                                    {stock.pl >= 0 ? "+" : ""}{stock.plPercent.toFixed(1)}%
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
