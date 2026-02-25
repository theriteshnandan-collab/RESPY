
import { EventEmitter } from 'events';

export interface NexusState {
    tickSpeed: number;        // 1.0 = Normal, 10.0 = Fast
    totalWealth: number;      // Global ecosystem wealth
    activeAgents: number;     // Count of living agents
    worldMood: 'utopia' | 'dystopia' | 'neutral';
    inflationRate: number;    // 0.0 - 1.0 (affects BankService)
    mutationChance: number;   // 0.0 - 1.0 (affects Evolution)
    isPaused: boolean;
}

class NexusService extends EventEmitter {
    private static instance: NexusService;
    private state: NexusState;
    private tickInterval: NodeJS.Timeout | null = null;
    private subscribers: ((data: NexusState) => void)[] = [];

    private constructor() {
        super();
        this.state = {
            tickSpeed: 1.0,
            activeAgents: 0,
            totalWealth: 0,
            worldMood: 'neutral',
            inflationRate: 0.02,
            mutationChance: 0.1,
            isPaused: true
        };
        // Start heartbeat
        this.startHeartbeat();
    }

    public static getInstance(): NexusService {
        if (!NexusService.instance) {
            NexusService.instance = new NexusService();
        }
        return NexusService.instance;
    }

    private startHeartbeat() {
        if (this.tickInterval) clearInterval(this.tickInterval);

        // Dynamic tick speed
        const ms = 1000 / this.state.tickSpeed;

        this.tickInterval = setInterval(() => {
            if (!this.state.isPaused) {
                this.tick();
            }
            // Always broadcast state even if paused (heartbeat for UI)
            this.broadcast();
        }, Math.max(100, ms)); // Cap at 100ms (10fps equivalent)
    }

    private tick() {
        // Here we would trigger the global simulation logic if running "Eternal Engine"
        // For now, we simulate data changes for the UI
        if (Math.random() > 0.5) {
            // Flux
            this.state.totalWealth += (Math.random() - 0.4) * 10 * this.state.tickSpeed;
        }

        // Persist state to DB every 50 ticks (approx 5s)
        if (Math.random() < 0.05) {
            this.persistState();
        }
    }

    private async persistState() {
        try {
            // Lazy load client to avoid circular deps during initialization
            const { createSystemClient } = await import("../supabase/system");
            const supabase = createSystemClient();

            await supabase.from('nexus_log').insert({
                total_wealth: this.state.totalWealth,
                active_agents: this.state.activeAgents,
                world_mood: this.state.worldMood,
                inflation_rate: this.state.inflationRate,
                tick_speed: this.state.tickSpeed,
                metadata: { timestamp: new Date().toISOString() }
            });
        } catch (error) {
            console.error("[Nexus] Failed to persist state:", error);
        }
    }

    public registerAgent(agent: { id: string, name: string, type: string }) {
        // In a real app, this would be a Map or DB call
        this.updateState({ activeAgents: this.state.activeAgents + 1 });
    }

    public updateTaskCount(count: number) {
        // Just for metrics
    }

    // --- State Management ---

    public updateState(partial: Partial<NexusState>) {
        this.state = { ...this.state, ...partial };
        if (partial.tickSpeed) {
            this.startHeartbeat(); // Restart loop with new speed
        }
        this.broadcast();
    }

    public getState(): NexusState {
        return this.state;
    }

    // --- Streaming (SSE Pattern) ---

    // Register a client's "push" function
    public subscribe(callback: (data: NexusState) => void) {
        this.subscribers.push(callback);
        // Initial push
        callback(this.state);

        // Return unsubscribe function
        return () => {
            this.subscribers = this.subscribers.filter(s => s !== callback);
        };
    }

    private broadcast() {
        this.subscribers.forEach(cb => cb(this.state));
    }
}

export const nexus = NexusService.getInstance();
