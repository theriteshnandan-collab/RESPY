import { StockMarket } from "@/components/economy/StockMarket";
import { LivePortfolios } from "@/components/economy/LivePortfolios";

export default function MarketPage() {
    return (
        <div className="h-full flex flex-col bg-zinc-950 text-white">
            <header className="h-14 border-b border-zinc-900 flex items-center px-6 justify-between bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-10">
                <div className="font-bold tracking-tight text-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    AUTOCORP EXCHANGE
                </div>
            </header>

            <main className="flex-1 p-6 overflow-y-auto">
                <div className="max-w-4xl mx-auto space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
                            <div className="text-xs text-zinc-500 uppercase tracking-widest">Market Cap</div>
                            <div className="text-2xl font-bold font-mono mt-1">$1.4M</div>
                            <div className="text-xs text-emerald-500 mt-1 flex items-center gap-1">
                                +12.5% <span className="text-zinc-600">vs yesterday</span>
                            </div>
                        </div>
                        <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
                            <div className="text-xs text-zinc-500 uppercase tracking-widest">Volume (24h)</div>
                            <div className="text-2xl font-bold font-mono mt-1">$420k</div>
                        </div>
                        <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
                            <div className="text-xs text-zinc-500 uppercase tracking-widest">Top Gainer</div>
                            <div className="text-2xl font-bold font-mono mt-1 text-emerald-400">$ATLS</div>
                        </div>
                    </div>

                    <div className="pt-6">
                        <LivePortfolios />
                    </div>

                    <StockMarket />
                </div>
            </main>
        </div>
    );
}
