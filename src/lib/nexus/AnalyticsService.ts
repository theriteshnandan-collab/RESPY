
import { nexus, NexusState } from './NexusService';

export interface HistoryPoint {
    timestamp: number;
    wealth: number;
    population: number;
    inflation: number;
    mood_score: number; // 0-100 derived from mood
}

export interface NetworkNode {
    id: string;
    type: string;
    wealth: number;
}

export interface NetworkLink {
    source: string;
    target: string;
    value: number;
}

class AnalyticsService {
    private static instance: AnalyticsService;
    private history: HistoryPoint[] = [];
    private maxHistory = 100; // Keep last 100 points for UI

    // Mock network data for now (would come from DB transactions)
    private nodes: NetworkNode[] = [];
    private links: NetworkLink[] = [];

    private constructor() {
        // Subscribe to Nexus to record history
        nexus.subscribe((state) => this.recordSnapshot(state));
    }

    public static getInstance(): AnalyticsService {
        if (!AnalyticsService.instance) {
            AnalyticsService.instance = new AnalyticsService();
        }
        return AnalyticsService.instance;
    }

    private recordSnapshot(state: NexusState) {
        // Record simulation state
        const point: HistoryPoint = {
            timestamp: Date.now(),
            wealth: state.totalWealth,
            population: state.activeAgents,
            inflation: state.inflationRate,
            mood_score: state.worldMood === 'utopia' ? 100 : state.worldMood === 'dystopia' ? 0 : 50
        };

        this.history.push(point);

        // Prune old data
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
    }

    public getHistory(): HistoryPoint[] {
        return this.history;
    }

    // Mock network graph generation
    public getNetworkGraph() {
        // In a real app, this would query aggregated transactions
        // For now, generate dynamic nodes based on history
        return {
            nodes: [
                { id: "Nexus Core", type: "system", wealth: 10000 },
                ...Array.from({ length: 5 }).map((_, i) => ({
                    id: `Agent-${i}`,
                    type: i % 2 === 0 ? "sales" : "coder",
                    wealth: Math.random() * 1000
                }))
            ],
            links: [
                { source: "Nexus Core", target: "Agent-0", value: 100 },
                { source: "Agent-0", target: "Agent-1", value: 50 },
                { source: "Agent-1", target: "Agent-2", value: 20 },
                { source: "Agent-2", target: "Nexus Core", value: 10 }
            ]
        };
    }
}

export const analytics = AnalyticsService.getInstance();
