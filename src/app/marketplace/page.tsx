"use client";

import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { redirect } from "next/navigation";
import { motion } from "framer-motion";
import { Package, Star, Download, Zap, Search, Code, MessageSquare, BarChart3, Settings2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Skill {
    id: string;
    name: string;
    description: string;
    category: string;
    author_id?: string;
    price: number;
    downloads: number;
    rating: number;
    icon?: string;
}

// Fallback mock skills (shown when no skills in DB)
const DEFAULT_SKILLS: Skill[] = [
    {
        id: "default-1",
        name: "Twitter Auto-Post",
        description: "Automatically post content to Twitter/X with scheduling",
        category: "communication",
        price: 0,
        downloads: 1420,
        rating: 4.8,
    },
    {
        id: "default-2",
        name: "Lead Scraper Pro",
        description: "Extract leads from LinkedIn and Apollo with AI enrichment",
        category: "automation",
        price: 500,
        downloads: 892,
        rating: 4.6,
    },
    {
        id: "default-3",
        name: "Code Review Bot",
        description: "AI-powered code review with security scanning",
        category: "coding",
        price: 0,
        downloads: 2100,
        rating: 4.9,
    },
];

const categoryIcons: Record<string, typeof Zap> = {
    automation: Zap,
    integration: Settings2,
    analytics: BarChart3,
    communication: MessageSquare,
    coding: Code,
    sales: Zap,
};

const categoryColors: Record<string, string> = {
    automation: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    integration: "text-purple-400 border-purple-500/30 bg-purple-500/10",
    analytics: "text-blue-400 border-blue-500/30 bg-blue-500/10",
    communication: "text-green-400 border-green-500/30 bg-green-500/10",
    coding: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
    sales: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
};

export default function MarketplacePage() {
    const { user, loading: authLoading } = useAuth();
    const [skills, setSkills] = useState<Skill[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);

    const supabase = createClient();

    // Auth guard
    if (!authLoading && !user) {
        redirect("/login");
    }

    // Fetch skills from Supabase
    useEffect(() => {
        const fetchSkills = async () => {
            setLoading(true);
            const { data, error } = await supabase
                .from("skills")
                .select("*")
                .order("downloads", { ascending: false });

            if (error) {
                console.error("Error fetching skills:", error);
                setSkills(DEFAULT_SKILLS); // Use fallback
            } else {
                setSkills(data && data.length > 0 ? data : DEFAULT_SKILLS);
            }
            setLoading(false);
        };

        fetchSkills();
    }, [supabase]);


    const filteredSkills = skills.filter((skill) => {
        const matchesSearch = skill.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            skill.description.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = !selectedCategory || skill.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const installSkill = (skillId: string) => {
        setInstalledIds((prev) => new Set([...prev, skillId]));
    };

    const uninstallSkill = (skillId: string) => {
        setInstalledIds((prev) => {
            const next = new Set(prev);
            next.delete(skillId);
            return next;
        });
    };

    return (
        <Shell>
            <div className="space-y-6">
                {/* Header */}
                <div className="border border-zinc-800 bg-black/60 backdrop-blur-md p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 border border-purple-500/30 bg-purple-500/10 flex items-center justify-center">
                                <Package className="w-5 h-5 text-purple-400" />
                            </div>
                            <div>
                                <h1 className="font-mono text-lg font-bold text-white tracking-tight">SKILL MARKETPLACE</h1>
                                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">
                                    {skills.length} SKILLS AVAILABLE // {installedIds.size} INSTALLED
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                        <input
                            type="text"
                            placeholder="Search skills..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 font-mono text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-purple-500/50"
                        />
                    </div>

                    {/* Category Filter */}
                    <div className="flex gap-2 flex-wrap">
                        <button
                            onClick={() => setSelectedCategory(null)}
                            className={cn(
                                "px-3 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors",
                                !selectedCategory
                                    ? "border-purple-500/50 bg-purple-500/10 text-purple-400"
                                    : "border-zinc-800 text-zinc-500 hover:text-white"
                            )}
                        >
                            ALL
                        </button>
                        {Object.keys(categoryColors).map((cat) => {
                            const Icon = categoryIcons[cat];
                            return (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={cn(
                                        "px-3 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors flex items-center gap-1",
                                        selectedCategory === cat
                                            ? categoryColors[cat]
                                            : "border-zinc-800 text-zinc-500 hover:text-white"
                                    )}
                                >
                                    <Icon className="w-3 h-3" />
                                    {cat}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Skills Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredSkills.map((skill, i) => {
                        const Icon = categoryIcons[skill.category] || Package;
                        const isInstalled = installedIds.has(skill.id);

                        return (
                            <motion.div
                                key={skill.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.03 }}
                                className={cn(
                                    "border p-4 relative",
                                    categoryColors[skill.category] || categoryColors.utility
                                )}
                            >
                                {/* Header */}
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={cn(
                                            "w-10 h-10 border flex items-center justify-center",
                                            categoryColors[skill.category]
                                        )}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-mono text-sm font-bold text-white">{skill.name}</h3>
                                            <div className="font-mono text-[9px] text-zinc-500">v{skill.version} • {skill.author}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Description */}
                                <p className="font-mono text-[10px] text-zinc-400 mb-3 line-clamp-2">
                                    {skill.description}
                                </p>

                                {/* Stats */}
                                <div className="flex items-center gap-4 mb-3">
                                    <div className="flex items-center gap-1">
                                        <Star className="w-3 h-3 text-amber-400" />
                                        <span className="font-mono text-[10px] text-zinc-400">{skill.rating}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Download className="w-3 h-3 text-zinc-500" />
                                        <span className="font-mono text-[10px] text-zinc-400">{skill.install_count}</span>
                                    </div>
                                    <div className="font-mono text-[10px] text-zinc-400">
                                        {skill.price_credits === 0 ? (
                                            <span className="text-emerald-400">FREE</span>
                                        ) : (
                                            <span>{skill.price_credits} CREDITS</span>
                                        )}
                                    </div>
                                </div>

                                {/* Action */}
                                <button
                                    onClick={() => isInstalled ? uninstallSkill(skill.id) : installSkill(skill.id)}
                                    className={cn(
                                        "w-full py-2 font-mono text-[10px] uppercase tracking-wider border transition-colors",
                                        isInstalled
                                            ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                    )}
                                >
                                    {isInstalled ? "UNINSTALL" : "INSTALL"}
                                </button>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </Shell>
    );
}
