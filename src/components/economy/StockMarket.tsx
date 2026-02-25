"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight, TrendingUp, DollarSign } from "lucide-react";
import { motion } from "framer-motion";

interface Stock {
    id: string;
    ticker: string;
    price: number;
    volatility: number;
    agent: { name: string; type: string };
}

export function StockMarket() {
    const [stocks, setStocks] = useState<Stock[]>([]);
    const [loading, setLoading] = useState(true);
    const supabase = createClient();

    useEffect(() => {
        const fetchStocks = async () => {
            const { data } = await supabase
                .from('stocks')
                .select(`
                    id, ticker, price, volatility,
                    agent:agents(name, type)
                `)
                .order('price', { ascending: false });

            if (data) setStocks(data as any);
            setLoading(false);
        };

        fetchStocks();

        // Subscribe to price updates
        const sub = supabase.channel('market-ticker')
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'stocks' }, (payload) => {
                setStocks(prev => prev.map(s => s.id === payload.new.id ? { ...s, price: payload.new.price } : s));
            })
            .subscribe();

        return () => { sub.unsubscribe(); };
    }, []);

    const handleBuy = async (ticker: string) => {
        // In real app, call /api/trade
        alert(`Buying 10 shares of ${ticker} (Simulated)`);
    };

    if (loading) return <div className="text-zinc-500 animate-pulse">Loading Market Data...</div>;

    return (
        <Card className="bg-zinc-950 border-zinc-900">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    NAS-AGENT INDEX
                </CardTitle>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-900">
                    MARKET OPEN
                </Badge>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {stocks.map((stock) => (
                        <motion.div
                            key={stock.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded bg-zinc-950 flex items-center justify-center font-bold text-xs text-zinc-500">
                                    {stock.ticker.replace('$', '')}
                                </div>
                                <div>
                                    <div className="font-bold text-sm text-zinc-200">{stock.ticker}</div>
                                    <div className="text-xs text-zinc-500">{stock.agent.name} • {stock.agent.type}</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="text-right">
                                    <div className="font-mono font-bold text-emerald-400">
                                        ${stock.price.toFixed(2)}
                                    </div>
                                    <div className="text-[10px] text-emerald-600 flex items-center justify-end gap-1">
                                        <ArrowUpRight className="w-3 h-3" />
                                        {(stock.volatility * 10).toFixed(1)}%
                                    </div>
                                </div>
                                <Button size="sm" variant="outline" className="h-8 border-zinc-700 bg-zinc-800 hover:bg-zinc-700 hover:text-white" onClick={() => handleBuy(stock.ticker)}>
                                    Buy
                                </Button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
