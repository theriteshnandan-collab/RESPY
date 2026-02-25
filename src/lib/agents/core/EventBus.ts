/**
 * AUTOCORP EventBus
 * Pub/sub system for real-time agent events
 */

import { AgentEvent, AgentEventType } from "./types";

type EventHandler = (event: AgentEvent) => void;
type UnsubscribeFn = () => void;

/**
 * EventBus - Centralized event system for agent orchestration
 * Supports both specific event subscriptions and wildcard listeners
 */
class EventBus {
    private handlers: Map<AgentEventType | "*", Set<EventHandler>> = new Map();
    private eventHistory: AgentEvent[] = [];
    private maxHistorySize = 1000;

    /**
     * Subscribe to a specific event type or all events (*)
     */
    subscribe(eventType: AgentEventType | "*", handler: EventHandler): UnsubscribeFn {
        if (!this.handlers.has(eventType)) {
            this.handlers.set(eventType, new Set());
        }
        this.handlers.get(eventType)!.add(handler);

        // Return unsubscribe function
        return () => {
            this.handlers.get(eventType)?.delete(handler);
        };
    }

    /**
     * Emit an event to all subscribers
     */
    emit(event: AgentEvent): void {
        // Add timestamp if not present
        const eventWithTimestamp = {
            ...event,
            timestamp: event.timestamp || new Date(),
        };

        // Add to history
        this.eventHistory.push(eventWithTimestamp);
        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory.shift();
        }

        // Notify specific event handlers
        this.handlers.get(event.type)?.forEach((handler) => {
            try {
                handler(eventWithTimestamp);
            } catch (error) {
                console.error(`[EventBus] Handler error for ${event.type}:`, error);
            }
        });

        // Notify wildcard handlers
        this.handlers.get("*")?.forEach((handler) => {
            try {
                handler(eventWithTimestamp);
            } catch (error) {
                console.error(`[EventBus] Wildcard handler error:`, error);
            }
        });
    }

    /**
     * Get recent events, optionally filtered by type
     */
    getHistory(filter?: { type?: AgentEventType; agentId?: string; taskId?: string; limit?: number }): AgentEvent[] {
        let events = [...this.eventHistory];

        if (filter?.type) {
            events = events.filter((e) => e.type === filter.type);
        }
        if (filter?.agentId) {
            events = events.filter((e) => e.agentId === filter.agentId);
        }
        if (filter?.taskId) {
            events = events.filter((e) => e.taskId === filter.taskId);
        }

        if (filter?.limit) {
            events = events.slice(-filter.limit);
        }

        return events;
    }

    /**
     * Clear all handlers (for cleanup)
     */
    clear(): void {
        this.handlers.clear();
    }

    /**
     * Clear event history
     */
    clearHistory(): void {
        this.eventHistory = [];
    }
}

// Singleton instance
export const eventBus = new EventBus();

// Helper to create typed events
export function createEvent(
    type: AgentEventType,
    data: Record<string, unknown>,
    options?: { agentId?: string; taskId?: string }
): AgentEvent {
    return {
        type,
        timestamp: new Date(),
        data,
        agentId: options?.agentId,
        taskId: options?.taskId,
    };
}
