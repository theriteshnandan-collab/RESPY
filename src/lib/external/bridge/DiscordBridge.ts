
import { eventBus } from "../../agents/core/EventBus";
import { DiscordAdapter } from "../adapters/discord";
import { AgentType } from "../../agents/core/types";

export class DiscordBridge {
    private static isInitialized = false;

    static initialize() {
        if (this.isInitialized) return;

        console.log("🌉 Discord Bridge Initialized: Bridging Internal EventBus -> External Webhooks");

        // Listen to all internal agent events
        eventBus.subscribe("*", (event) => {
            // Forward Thoughts, Tool Calls, and Inter-Agent Chat to Discord
            if (event.type === 'thought' || event.type === 'tool:call' || event.type === 'agent:chat') {
                let content: string;
                let agentName = event.agentId || 'AutoBot';
                let type: AgentType = 'general';

                if (event.type === 'agent:chat') {
                    const chatMsg = event.data as any;
                    content = chatMsg.content;
                    agentName = chatMsg.agentName || agentName;
                    // Try to infer type if available in metadata or just use general
                    type = 'general';
                } else if (event.type === 'thought') {
                    content = event.data.content as string;
                } else {
                    content = `🛠️ **Tool Call**: ${event.data.toolName}`;
                }

                if (!content) return;

                // Determine channel based on agent ID or type if available
                // Default to general for the simulation
                const channel = 'general';

                const discordMsg = DiscordAdapter.formatAgentMessage(
                    agentName,
                    type,
                    content
                );

                DiscordAdapter.sendMessage(channel, discordMsg).catch(err => {
                    console.error(`[Bridge] Failed to forward to Discord: ${err}`);
                });
            }
        });

        this.isInitialized = true;
    }
}
