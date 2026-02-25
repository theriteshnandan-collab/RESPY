import { createClient } from '../supabase/client';

export type EventChannel = 'global' | 'market-floor' | 'dev-ops' | 'general';

export interface AgentMessage {
    id: string;
    agentId: string;
    agentName: string;
    channel: EventChannel;
    content: string;
    timestamp: number;
    intent?: 'trade' | 'chat' | 'alert';
}


class RealtimeEventBus {
    private _supabase: any = null;

    private get supabase() {
        if (!this._supabase) {
            this._supabase = createClient();
        }
        return this._supabase;
    }

    public subscribe(channelName: EventChannel, callback: (payload: AgentMessage) => void) {
        return this.supabase
            .channel(channelName)
            .on(
                'broadcast',
                { event: 'message' },
                (payload: any) => callback(payload.payload as AgentMessage)
            )
            .subscribe();
    }

    public async publish(channelName: EventChannel, message: Omit<AgentMessage, 'timestamp'>) {
        const fullMessage: AgentMessage = {
            ...message,
            timestamp: Date.now()
        };

        const channel = this.supabase.channel(channelName);

        // We need to subscribe before we can broadcast if not already subscribed
        // In a real app, we'd manage channel subscriptions more robustly
        channel.subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                await channel.send({
                    type: 'broadcast',
                    event: 'message',
                    payload: fullMessage,
                });
            }
        });
    }

    // Server-side publish helper (uses REST to trigger broadcast if possible, or just logs for now since Supabase Realtime broadcast is mostly client-side initiated or requires specific setup for server-side triggering via PG_NOTIFY. 
    // For this MVP, we will assume agents running in "Worker" context use this class.
}

export const eventBus = new RealtimeEventBus();
