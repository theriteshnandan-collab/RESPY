/**
 * AUTOCORP Discord Adapter
 * 
 * Manifests agents in the physical world via Discord Webhooks.
 * This is 100% free and provides a rich community interface.
 */

import { AgentType } from "../../agents/core/types";

export interface DiscordMessage {
    content: string;
    username: string;
    avatar_url?: string;
    embeds?: any[];
}

export class DiscordAdapter {
    /**
     * Send a message to a Discord channel via Webhook
     */
    static async sendMessage(channelType: 'general' | 'market' | 'dev', message: DiscordMessage): Promise<boolean> {
        // Map channel types to Env Variables
        const webhookUrl = process.env[`DISCORD_WEBHOOK_${channelType.toUpperCase()}`];

        if (!webhookUrl) {
            console.warn(`[DiscordAdapter] No webhook configured for channel: ${channelType}`);
            return false;
        }

        try {
            const response = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(message)
            });

            if (!response.ok) {
                const text = await response.text();
                console.error(`[DiscordAdapter] Discord returned ${response.status}: ${text}`);
            }

            return response.ok;
        } catch (error) {
            console.error(`[DiscordAdapter] Failed to send to Discord:`, error);
            return false;
        }
    }

    /**
     * Format an agent message for Discord
     */
    static formatAgentMessage(agentName: string, agentType: AgentType, content: string): DiscordMessage {
        // Simple avatar mapping with encoding
        const avatarUrl = `https://api.dicebear.com/7.x/bottts/png?seed=${encodeURIComponent(agentName)}&backgroundColor=000000`;

        return {
            content,
            username: `${agentName} [${agentType.toUpperCase()}]`,
            avatar_url: avatarUrl
        };
    }
}
