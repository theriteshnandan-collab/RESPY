"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { AgentGrid } from "@/components/agents/AgentGrid";
import { LiveTerminal } from "@/components/agents/LiveTerminal";
import { NewMissionModal } from "@/components/agents/NewMissionModal";
import { createClient } from "@/lib/supabase/client";
import { Agent, AgentLog } from "@/types/agent";
import { Activity, Shield, Users, Cpu, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function Home() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [streamingLogs, setStreamingLogs] = useState<AgentLog[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [missionAgentType, setMissionAgentType] = useState<string | null>(null);

  const [nexusStats, setNexusStats] = useState({
    totalWealth: 0,
    activeAgents: 0,
    tickSpeed: 1.0,
  });

  // Fetch agents from Supabase on mount
  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();

      // 1. Fetch Agents
      const { data: agentData, error: agentError } = await supabase.from("agents").select("*");

      if (agentError) {
        console.error("Failed to fetch agents:", agentError.message);
      } else {
        // Map DB rows to Agent type
        const mappedAgents: Agent[] = (agentData || []).map((row: any) => ({
          id: row.id,
          name: row.name,
          type: row.type,
          status: row.status,
          currentTask: row.current_task || null,
          progress: row.progress || 0,
          logs: [],
          metrics: {
            tasksCompleted: row.tasks_completed || 0,
            successRate: row.success_rate || 0,
            avgDuration: row.avg_duration || "N/A",
            revenue: (row.tasks_completed || 0) * 500, // Derived from tasks * $500 per pack
            leadsFound: (row.tasks_completed || 0) * 50, // Derived from tasks * 50 leads per pack
          },
          createdAt: new Date(row.created_at),
          lastActiveAt: row.last_active_at ? new Date(row.last_active_at) : undefined,
        }));
        setAgents(mappedAgents);
        if (!selectedAgent) {
          setSelectedAgent(mappedAgents.find((a) => a.status === "running") || null);
        }
      }

      // 2. Fetch Nexus Stats (Live Engine Data)
      const { data: nexusData, error: nexusError } = await supabase
        .from("nexus_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (!nexusError && nexusData) {
        setNexusStats({
          totalWealth: Number(nexusData.total_wealth) || 0,
          activeAgents: Number(nexusData.active_agents) || 0,
          tickSpeed: Number(nexusData.tick_speed) || 1.0
        });
      }

      setIsLoading(false);
    };

    fetchData();
    // Poll every 5 seconds for live updates
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const activeAgents = agents.filter((a) => a.status === "running").length;
  const totalTasks = agents.reduce((sum, a) => sum + a.metrics.tasksCompleted, 0);

  const handleNewMission = async ({ type, task }: { type: string; task: string }) => {
    setIsStreaming(true);
    setStreamingLogs([]);
    setSelectedAgent(null); // Clear selection to show streaming logs

    // Map type ID to display name
    const typeNameMap: Record<string, string> = {
      sales: "SalesAgent",
      marketing: "GrowthGenius",
      research: "ResearchBot",
      coder: "DevBot",
      general: "GeneralAgent"
    };
    setMissionAgentType(typeNameMap[type] || "Agent");

    try {
      const response = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, agentType: type }),
      });

      if (!response.ok) {
        const error = await response.json();
        setStreamingLogs([{
          id: "error-1",
          timestamp: new Date(),
          type: "error",
          content: error.error || "Failed to start agent",
        }]);
        setIsStreaming(false);
        return;
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const event = JSON.parse(line.slice(6));
                setStreamingLogs((prev) => [
                  ...prev,
                  {
                    id: `log-${Date.now()}-${Math.random()}`,
                    timestamp: new Date(event.timestamp),
                    type: event.type,
                    content: event.content,
                  },
                ]);
              } catch (e) {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }
      }
    } catch (error) {
      setStreamingLogs((prev) => [
        ...prev,
        {
          id: "error-final",
          timestamp: new Date(),
          type: "error",
          content: error instanceof Error ? error.message : "Unknown error",
        },
      ]);
    } finally {
      setIsStreaming(false);
    }
  };

  // Determine which logs to show
  const displayLogs = isStreaming || streamingLogs.length > 0
    ? streamingLogs
    : selectedAgent?.logs || [];

  const terminalTitle = isStreaming
    ? `🔴 Live Mission: ${missionAgentType}`
    : streamingLogs.length > 0
      ? `Mission Complete: ${missionAgentType}`
      : selectedAgent?.name || "No Agent Selected";

  return (
    <Shell>
      <div className="space-y-6">
        {/* Corporation Status Header */}
        <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center">
                <Cpu className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-mono text-lg font-bold text-white tracking-tight">AUTOCORP COMMAND</h1>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                  SOVEREIGN DIGITAL CORPORATION // STATUS: ONLINE
                </p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 border border-primary/50 bg-primary/10 text-primary font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-primary/20 transition-colors"
            >
              <Zap className="w-3 h-3" />
              Deploy Mission
            </motion.button>
          </div>

          {/* Status Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "FLEET STATUS", value: `${nexusStats.activeAgents} UNITS`, sub: "LIVE SIGNAL", color: "text-emerald-400", border: "border-emerald-500/20" },
              { label: "TOTAL REVENUE", value: `$${nexusStats.totalWealth.toLocaleString()}`, sub: "GLOBAL TREASURY", color: "text-blue-400", border: "border-blue-500/20" },
              { label: "RELATIVITY", value: `${nexusStats.tickSpeed}x`, sub: "TIME DILATION", color: "text-cyan-400", border: "border-cyan-500/20" },
              { label: "UPTIME", value: "99.99%", sub: "LAST 30D", color: "text-amber-400", border: "border-amber-500/20" },
            ].map((stat) => (
              <div
                key={stat.label}
                className={cn(
                  "p-3 border bg-zinc-900/50",
                  stat.border
                )}
              >
                <div className="font-mono text-[9px] text-zinc-600 uppercase tracking-widest mb-1">{stat.label}</div>
                <div className={cn("font-mono text-lg font-bold", stat.color)}>{stat.value}</div>
                <div className="font-mono text-[9px] text-zinc-500">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Agent Grid - Takes 2 columns */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-4 bg-primary" />
              <h2 className="text-sm font-medium text-white uppercase tracking-wider">Deployed Agents</h2>
            </div>
            <AgentGrid
              agents={agents}
              onAgentClick={(agent) => {
                setSelectedAgent(agent);
                setStreamingLogs([]); // Clear streaming logs when selecting an agent
              }}
              onNewAgent={() => setIsModalOpen(true)}
            />
          </div>

          {/* Live Terminal - Takes 1 column */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-4 bg-emerald-500" />
              <h2 className="text-sm font-medium text-white uppercase tracking-wider">
                {terminalTitle}
              </h2>
              {isStreaming && (
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              )}
            </div>
            <LiveTerminal
              logs={displayLogs}
              title={terminalTitle}
            />
          </div>
        </div>
      </div>

      {/* New Mission Modal */}
      <NewMissionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleNewMission}
      />
    </Shell>
  );
}
