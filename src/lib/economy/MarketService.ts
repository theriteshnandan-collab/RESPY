import { BankService } from "./BankService";

export interface Stock {
    id: string;
    agent_id: string;
    ticker: string;
    price: number;
    volatility: number;
    last_payout: string | null;
}

export class MarketService {
    /**
     * Initial Public Offering: List an agent on the exchange
     */
    static async ipo(agentId: string, ticker: string): Promise<boolean> {
        const { createClient } = await import("../supabase/server");
        const supabase = await createClient();

        // Check if already listed
        const { data: existing } = await supabase.from('stocks').select('id').eq('agent_id', agentId).single();
        if (existing) return false;

        // Create Stock
        const { error } = await supabase.from('stocks').insert({
            agent_id: agentId,
            ticker: ticker,
            price: 10.0, // Initial Price
            volatility: 0.1
        });

        if (error) {
            console.error("IPO Failed:", error);
            return false;
        }

        return true;
    }

    /**
     * Get Current Stock Price
     */
    static async getStockPrice(ticker: string): Promise<number> {
        const { createClient } = await import("../supabase/server");
        const supabase = await createClient();
        const { data } = await supabase.from('stocks').select('price').eq('ticker', ticker).single();
        return data?.price || 0;
    }

    static async getSystemStockPrice(ticker: string): Promise<number> {
        const { createSystemClient } = require("../supabase/system");
        const supabase = createSystemClient();
        const { data } = await supabase.from('stocks').select('price').eq('ticker', ticker).single();
        return data?.price || 0;
    }

    /**
     * Buy Stock
     */
    static async buy(buyerId: string, ticker: string, quantity: number): Promise<{ success: boolean; message: string }> {
        const { createClient } = await import("../supabase/server");
        const supabase = await createClient();

        // 1. Get Stock Info
        const { data: stock } = await supabase.from('stocks').select('*').eq('ticker', ticker).single();
        if (!stock) return { success: false, message: "Stock not found" };

        const totalCost = stock.price * quantity;

        // 2. Check Buyer Balance
        const balance = await BankService.getBalance(buyerId);
        if (balance < totalCost) return { success: false, message: "Insufficient Funds" };

        // 3. Deduct Funds from Buyer (Pay to 'Exchange' - burn or pool? For now, burn)
        const paid = await BankService.charge(buyerId, totalCost, `buy_${ticker}`);
        if (!paid) return { success: false, message: "Transaction Failed" };

        // 4. Update Holdings
        const { data: holding } = await supabase
            .from('holdings')
            .select('*')
            .eq('owner_id', buyerId)
            .eq('stock_id', stock.id)
            .single();

        if (holding) {
            // Update existing position
            const newQty = holding.quantity + quantity;
            // Weighted average price calculation could go here, simplifying for MVP
            await supabase.from('holdings').update({ quantity: newQty }).eq('id', holding.id);
        } else {
            // New position
            await supabase.from('holdings').insert({
                owner_id: buyerId,
                stock_id: stock.id,
                quantity: quantity,
                avg_buy_price: stock.price
            });
        }

        // 5. Price Impact (Buying pumps the price)
        const newPrice = stock.price * (1 + (0.01 * quantity)); // 1% pump per share (volatile!)
        await supabase.from('stocks').update({ price: newPrice }).eq('id', stock.id);

        return { success: true, message: `Bought ${quantity} $${ticker} @ ${stock.price}` };
    }

    /**
     * Sell Stock (Mock Implementation for now)
     */
    static async sell(sellerId: string, ticker: string, quantity: number): Promise<{ success: boolean; message: string }> {
        // ... (Similar logic: check holdings, credit seller, dump price)
        return { success: true, message: "Sell feature coming in v2" };
    }
}
