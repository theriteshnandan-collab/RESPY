
import fs from 'fs';
import path from 'path';

export interface SimulationMetrics {
    startTime: number;
    endTime?: number;
    totalTicks: number;
    agentsActive: number;
    wealthGenerated: number;
    memoriesCreated: number;
    proposalsSubmitted: number;
    errors: number;
    eventsTriggered: number;
}

export class MetricsCollector {
    private metrics: SimulationMetrics;
    private logPath: string;

    constructor(simulationId: string) {
        this.metrics = {
            startTime: Date.now(),
            totalTicks: 0,
            agentsActive: 0,
            wealthGenerated: 0,
            memoriesCreated: 0,
            proposalsSubmitted: 0,
            errors: 0,
            eventsTriggered: 0
        };

        // Ensure artifacts dir exists
        const artifactsDir = path.resolve("artifacts");
        if (!fs.existsSync(artifactsDir)) {
            fs.mkdirSync(artifactsDir);
        }

        this.logPath = path.join(artifactsDir, `simulation_metrics_${simulationId}.json`);
    }

    trackTick() {
        this.metrics.totalTicks++;
        if (this.metrics.totalTicks % 10 === 0) this.save();
    }

    trackWealth(amount: number) {
        this.metrics.wealthGenerated += amount;
    }

    trackMemory() {
        this.metrics.memoriesCreated++;
    }

    trackProposal() {
        this.metrics.proposalsSubmitted++;
    }

    trackError() {
        this.metrics.errors++;
    }

    trackEvent() {
        this.metrics.eventsTriggered++;
    }

    setAgentCount(count: number) {
        this.metrics.agentsActive = count;
    }

    save() {
        this.metrics.endTime = Date.now();
        fs.writeFileSync(this.logPath, JSON.stringify(this.metrics, null, 2));
    }

    getReport(): string {
        const durationSec = ((Date.now() - this.metrics.startTime) / 1000).toFixed(1);
        return `
# Simulation Report
**Duration**: ${durationSec}s
**Ticks**: ${this.metrics.totalTicks}
**Agents**: ${this.metrics.agentsActive}

## Stats
- 💰 **Wealth Generated**: ${this.metrics.wealthGenerated.toFixed(2)} credits
- 🧠 **Lore Entries**: ${this.metrics.memoriesCreated}
- 🏗️ **Code Proposals**: ${this.metrics.proposalsSubmitted}
- ⚠️ **Errors**: ${this.metrics.errors}
- ⚡ **Events**: ${this.metrics.eventsTriggered}
`;
    }
}
