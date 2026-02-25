import { Agent, Mission } from "../types/agent";

export const mockAgents: Agent[] = [
    {
        id: "agent-001",
        name: "SalesAgent-001",
        type: "sales",
        status: "running",
        currentTask: "Scraping Twitter for crypto founders...",
        progress: 34,
        logs: [
            { id: "1", timestamp: new Date(), type: "thought", content: "User wants 500 leads. Starting Twitter search." },
            { id: "2", timestamp: new Date(), type: "action", content: "Calling tool: searchTwitter({ query: 'crypto founder' })" },
            { id: "3", timestamp: new Date(), type: "observation", content: "Found 127 profiles matching criteria." },
        ],
        metrics: { tasksCompleted: 47, successRate: 94, avgDuration: "12m" },
        createdAt: new Date("2026-01-28"),
        lastActiveAt: new Date(),
    },
    {
        id: "agent-002",
        name: "ResearchBot-Alpha",
        type: "research",
        status: "idle",
        currentTask: null,
        progress: 0,
        logs: [],
        metrics: { tasksCompleted: 128, successRate: 99, avgDuration: "8m" },
        createdAt: new Date("2026-01-15"),
        lastActiveAt: new Date("2026-01-30"),
    },
    {
        id: "agent-003",
        name: "GrowthGenius-X",
        type: "marketing", // Updated type
        status: "idle",
        currentTask: null,
        progress: 0,
        logs: [],
        metrics: { tasksCompleted: 56, successRate: 88, avgDuration: "4m" },
        createdAt: new Date("2026-01-30"),
        lastActiveAt: new Date("2026-01-30"),
    },
    {
        id: "agent-004",
        name: "DevBot-9000",
        type: "coder", // Updated type
        status: "idle",
        currentTask: null,
        progress: 0,
        logs: [],
        metrics: { tasksCompleted: 215, successRate: 97, avgDuration: "2m" },
        createdAt: new Date("2026-01-30"),
        lastActiveAt: new Date("2026-01-30"),
    },
];

export const mockMissions: Mission[] = [
    {
        id: "mission-001",
        name: "Crypto Lead Generation",
        description: "Find 500 leads for CryptoX startup",
        status: "active",
        assignedAgents: ["agent-001"],
        progress: 34,
        createdAt: new Date(),
    },
];
