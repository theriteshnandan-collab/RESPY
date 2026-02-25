import { createClient } from "../supabase/server";
import type { Agent, AgentLog, Mission } from "../../types/agent";

// ============================================================================
// AGENTS
// ============================================================================

export async function getAgents(): Promise<Agent[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("agents")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error fetching agents:", error);
        return [];
    }

    return data.map((agent) => ({
        id: agent.id,
        name: agent.name,
        type: agent.type as Agent["type"],
        status: agent.status as Agent["status"],
        currentTask: agent.current_task,
        progress: agent.progress || 0,
        logs: [],
        metrics: {
            tasksCompleted: agent.tasks_completed || 0,
            successRate: agent.success_rate || 0,
            avgDuration: agent.avg_duration || "0m",
        },
        createdAt: new Date(agent.created_at),
        lastActiveAt: agent.last_active_at ? new Date(agent.last_active_at) : undefined,
    }));
}

export async function createAgent(agent: Partial<Agent>): Promise<Agent | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("agents")
        .insert({
            name: agent.name,
            type: agent.type,
            status: "idle",
            current_task: null,
            progress: 0,
        })
        .select()
        .single();

    if (error) {
        console.error("Error creating agent:", error);
        return null;
    }

    return {
        id: data.id,
        name: data.name,
        type: data.type as Agent["type"],
        status: data.status as Agent["status"],
        currentTask: data.current_task,
        progress: data.progress || 0,
        logs: [],
        metrics: { tasksCompleted: 0, successRate: 0, avgDuration: "0m" },
        createdAt: new Date(data.created_at),
    };
}

export async function updateAgentStatus(
    agentId: string,
    status: Agent["status"],
    currentTask?: string | null,
    progress?: number
): Promise<void> {
    const supabase = await createClient();

    await supabase
        .from("agents")
        .update({
            status,
            current_task: currentTask,
            progress,
            last_active_at: new Date().toISOString(),
        })
        .eq("id", agentId);
}

// ============================================================================
// AGENT LOGS
// ============================================================================

export async function addAgentLog(
    agentId: string,
    log: Pick<AgentLog, "type" | "content">
): Promise<void> {
    const supabase = await createClient();

    // Safety: Truncate logs to prevent database bloat (Supabase free tier protection)
    // 5000 chars is roughly 1KB of text. 100MB = ~100,000 logs.
    const cleanContent = log.content.length > 5000
        ? log.content.slice(0, 5000) + "...[TRUNCATED]"
        : log.content;

    await supabase.from("agent_logs").insert({
        agent_id: agentId,
        type: log.type,
        content: cleanContent,
    });
}

export async function getAgentLogs(agentId: string, limit = 100): Promise<AgentLog[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("agent_logs")
        .select("*")
        .eq("agent_id", agentId)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("Error fetching logs:", error);
        return [];
    }

    return data.map((log) => ({
        id: log.id,
        timestamp: new Date(log.created_at),
        type: log.type as AgentLog["type"],
        content: log.content,
    }));
}

// ============================================================================
// MISSIONS
// ============================================================================

export async function getMissions(): Promise<Mission[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("missions")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error fetching missions:", error);
        return [];
    }

    return data.map((mission) => ({
        id: mission.id,
        name: mission.name,
        description: mission.description,
        status: mission.status as Mission["status"],
        assignedAgents: mission.assigned_agents || [],
        progress: mission.progress || 0,
        createdAt: new Date(mission.created_at),
    }));
}

export async function createMission(mission: Partial<Mission>): Promise<Mission | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("missions")
        .insert({
            name: mission.name,
            description: mission.description,
            status: "pending",
            assigned_agents: mission.assignedAgents || [],
            progress: 0,
        })
        .select()
        .single();

    if (error) {
        console.error("Error creating mission:", error);
        return null;
    }

    return {
        id: data.id,
        name: data.name,
        description: data.description,
        status: data.status as Mission["status"],
        assignedAgents: data.assigned_agents || [],
        progress: data.progress || 0,
        createdAt: new Date(data.created_at),
    };
}

export async function updateMissionProgress(
    missionId: string,
    progress: number,
    status?: Mission["status"]
): Promise<void> {
    const supabase = await createClient();

    const update: Record<string, unknown> = { progress };
    if (status) update.status = status;

    await supabase.from("missions").update(update).eq("id", missionId);
}
