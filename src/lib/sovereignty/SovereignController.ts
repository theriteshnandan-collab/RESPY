/**
 * Total Sovereignty Engine
 * The system that runs without the Chairman, simply depositing dividends
 */

export interface SovereigntyConfig {
    autoExecute: boolean;                  // Auto-execute passed proposals
    autoDividends: boolean;                // Auto-distribute dividends
    dividendPercentage: number;            // % of profits to distribute
    dividendFrequency: "monthly" | "quarterly" | "annually";
    minTreasuryBalance: number;            // Minimum balance before dividends
    operationalBudget: number;             // Reserved for operations
}

export interface SovereigntyStatus {
    isAutonomous: boolean;
    lastDividendDate: Date | null;
    nextDividendDate: Date | null;
    totalDividendsPaid: number;
    autonomousDecisions: number;
    uptimeDays: number;
}

/**
 * The Sovereign Controller - Manages autonomous operations
 */
export class SovereignController {
    private config: SovereigntyConfig;

    constructor(config?: Partial<SovereigntyConfig>) {
        this.config = {
            autoExecute: true,
            autoDividends: true,
            dividendPercentage: 40,
            dividendFrequency: "quarterly",
            minTreasuryBalance: 10000,
            operationalBudget: 5000,
            ...config,
        };
    }

    /**
     * Calculate available dividend pool
     */
    calculateDividendPool(treasuryBalance: number): number {
        const availableBalance = treasuryBalance - this.config.operationalBudget;
        if (availableBalance < this.config.minTreasuryBalance) {
            return 0;
        }
        return (availableBalance * this.config.dividendPercentage) / 100;
    }

    /**
     * Check if dividends should be distributed
     */
    shouldDistributeDividends(lastDividendDate: Date | null): boolean {
        if (!this.config.autoDividends) return false;
        if (!lastDividendDate) return true;

        const now = new Date();
        const daysSinceLastDividend = Math.floor(
            (now.getTime() - lastDividendDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        switch (this.config.dividendFrequency) {
            case "monthly":
                return daysSinceLastDividend >= 30;
            case "quarterly":
                return daysSinceLastDividend >= 90;
            case "annually":
                return daysSinceLastDividend >= 365;
            default:
                return false;
        }
    }

    /**
     * Generate autonomous status report
     */
    generateStatusReport(): {
        config: SovereigntyConfig;
        message: string;
        recommendations: string[];
    } {
        const recommendations: string[] = [];

        if (this.config.dividendPercentage > 50) {
            recommendations.push("Consider reducing dividend % to maintain growth capital");
        }

        if (this.config.operationalBudget < 3000) {
            recommendations.push("Increase operational budget for system resilience");
        }

        return {
            config: this.config,
            message: this.config.autoExecute && this.config.autoDividends
                ? "TOTAL SOVEREIGNTY ACTIVE: System operating autonomously"
                : "PARTIAL AUTONOMY: Manual intervention may be required",
            recommendations,
        };
    }

    /**
     * The autonomous decision loop
     */
    async runAutonomousLoop(callbacks: {
        checkProposals: () => Promise<any[]>;
        executeProposal: (id: string) => Promise<boolean>;
        checkTreasury: () => Promise<number>;
        distributeDividends: (amount: number) => Promise<boolean>;
    }): Promise<{
        proposalsExecuted: number;
        dividendsDistributed: number;
    }> {
        let proposalsExecuted = 0;
        let dividendsDistributed = 0;

        // Auto-execute passed proposals
        if (this.config.autoExecute) {
            const proposals = await callbacks.checkProposals();
            for (const proposal of proposals) {
                if (proposal.status === "passed") {
                    const success = await callbacks.executeProposal(proposal.id);
                    if (success) proposalsExecuted++;
                }
            }
        }

        // Auto-distribute dividends
        if (this.config.autoDividends) {
            const balance = await callbacks.checkTreasury();
            const dividendPool = this.calculateDividendPool(balance);
            if (dividendPool > 0) {
                const success = await callbacks.distributeDividends(dividendPool);
                if (success) dividendsDistributed = dividendPool;
            }
        }

        return { proposalsExecuted, dividendsDistributed };
    }
}

export const createSovereignController = (config?: Partial<SovereigntyConfig>) =>
    new SovereignController(config);
