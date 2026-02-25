/**
 * AUTOCORP Agent Core - Main Exports
 */

// Types
export * from "./types";

// Core Components
export { eventBus, createEvent } from "./EventBus";
export { taskQueue, TaskQueue } from "./TaskQueue";
export { agentRegistry, AgentRegistry } from "./AgentRegistry";
export { orchestrator, AgentOrchestrator, runTask, runTasks } from "./AgentOrchestrator";
export { AgentWorker, createExecutionContext } from "./AgentWorker";

// Re-export reliability patterns
export {
    withRetry,
    withTimeout,
    CircuitBreaker,
    RateLimiter,
    getCircuitBreaker,
    getRateLimiter,
    TimeoutError,
} from "../patterns/reliability";
