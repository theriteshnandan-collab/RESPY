import { createSystemClient } from "../supabase/system";
import { MarketService } from "./MarketService";

export interface TransactionResult {
    success: boolean;
    message: string;
    txId?: string;
    newBalance?: number;
}

export class InvestmentService {
    static async getPrice(symbol: string): Promise<number> {
        if (typeof window === 'undefined') {
            // We are likely in a Node script or Next.js server context, but to be safe for scripts:
            // Let's use getSystemStockPrice if we can detect we aren't in a request? 
            // Actually, MarketService.getSystemStockPrice is safer for background tasks.
            return MarketService.getSystemStockPrice(symbol);
        }
        return MarketService.getStockPrice(symbol);
    }

    /**
     * Execute a Buy Order for an Agent
     */
    static async buyStock(agentId: string, symbol: string, amount: number): Promise<TransactionResult> {
        if (amount <= 0) return { success: false, message: "Invalid amount" };

        const supabase = createSystemClient();
        const price = await this.getPrice(symbol);

        if (price <= 0) return { success: false, message: "Market closed or invalid symbol" };

        const totalCost = price * amount;

        // 1. Check Balance
        const { data: agent } = await supabase.from('agents').select('credits').eq('id', agentId).single();
        if (!agent || (agent.credits || 0) < totalCost) {
            return { success: false, message: `Insufficient funds. Cost: ${totalCost.toFixed(2)}, Balance: ${agent?.credits || 0}` };
        }

        // 2. Deduct Credits
        const { error: deductError } = await supabase.rpc('deduct_credits', {
            agent_id: agentId,
            amount: totalCost
        });

        if (deductError) return { success: false, message: "Transaction failed during deduction" };

        // 3. Record Transaction
        await supabase.from('transactions').insert({
            agent_id: agentId,
            symbol,
            type: 'buy',
            quantity: amount,
            price_per_share: price,
            total_amount: totalCost
        });

        // 4. Update Portfolio
        // Complex logic: need to update avg_cost
        const { data: existing } = await supabase
            .from('portfolios')
            .select('*')
            .eq('agent_id', agentId)
            .eq('symbol', symbol)
            .single();

        if (existing) {
            const currentQty = existing.quantity || 0;
            const currentAvg = existing.average_buy_price || 0;
            const newQty = currentQty + amount;
            const newAvg = ((currentQty * currentAvg) + (amount * price)) / newQty;

            await supabase.from('portfolios').update({
                quantity: newQty,
                average_buy_price: newAvg,
                curr_value: newQty * price,
                updated_at: new Date().toISOString()
            }).eq('id', existing.id);
        } else {
            await supabase.from('portfolios').insert({
                agent_id: agentId,
                symbol,
                quantity: amount,
                average_buy_price: price,
                curr_value: totalCost
            });
        }

        return { success: true, message: `Bought ${amount} ${symbol} @ ${price}`, newBalance: (agent.credits || 0) - totalCost };
    }

    /**
     * Execute a Sell Order
     */
    static async sellStock(agentId: string, symbol: string, amount: number): Promise<TransactionResult> {
        if (amount <= 0) return { success: false, message: "Invalid amount" };

        const supabase = createSystemClient();
        const price = await this.getPrice(symbol);

        // 1. Check Holdings
        const { data: portfolio } = await supabase
            .from('portfolios')
            .select('*')
            .eq('agent_id', agentId)
            .eq('symbol', symbol)
            .single();

        if (!portfolio || (portfolio.quantity || 0) < amount) {
            return { success: false, message: "Insufficient shares" };
        }

        const totalValue = price * amount;

        // 2. Add Credits
        await supabase.rpc('add_credits', {
            agent_id: agentId,
            amount: totalValue
        });

        // 3. Record Transaction
        await supabase.from('transactions').insert({
            agent_id: agentId,
            symbol,
            type: 'sell',
            quantity: amount,
            price_per_share: price,
            total_amount: totalValue
        });

        // 4. Update Portfolio
        const newQty = (portfolio.quantity || 0) - amount;
        if (newQty === 0) {
            await supabase.from('portfolios').delete().eq('id', portfolio.id);
        } else {
            await supabase.from('portfolios').update({
                quantity: newQty,
                curr_value: newQty * price,
                updated_at: new Date().toISOString()
            }).eq('id', portfolio.id);
        }

        return { success: true, message: `Sold ${amount} ${symbol} @ ${price}`, newBalance: totalValue };
    }

    /**
     * Get Agent Portfolio Summary
     */
    static async getPortfolio(agentId: string) {
        const supabase = createSystemClient();
        const { data } = await supabase.from('portfolios').select('*').eq('agent_id', agentId);

        // Enrich with current prices
        // Since we are inside an async function, we need to map via Promise.all
        // But getPortfolio was missing 'async' in my original code? No it is async.

        const results = await Promise.all((data || []).map(async p => {
            const currentPrice = await MarketService.getStockPrice(p.symbol);
            const value = (p.quantity || 0) * currentPrice;
            const cost = (p.quantity || 0) * (p.average_buy_price || 0);
            const pl = value - cost;
            const plPercent = cost > 0 ? (pl / cost) * 100 : 0;

            return {
                ...p,
                currentPrice,
                currentValue: value,
                pl,
                plPercent
            };
        }));

        return results;
    }

    /**
     * Analyze Market for a Ticker (Agent Brain)
     */
    static async analyzeMarket(ticker: string, riskProfile: string): Promise<'buy' | 'sell' | 'hold'> {
        const price = await this.getPrice(ticker);
        // Simple heuristic for Phase 32. 
        // In reality, this would use technical analysis or news sentiment.

        const random = Math.random();

        // Aggressive agents trade more frequently
        const threshold = riskProfile === 'aggressive' ? 0.3 : 0.1;

        if (random < threshold) return 'buy';
        if (random > (1 - threshold)) return 'sell';
        return 'hold';
    }
}
