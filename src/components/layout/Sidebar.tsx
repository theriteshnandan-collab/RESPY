"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";
import {
    LayoutGrid,
    Users,
    Cpu,
    Database,
    Settings,
    Activity,
    LogOut,
    Hexagon,
    Zap,
    Briefcase // Added Briefcase icon
} from "lucide-react";

const navigation = [
    { name: "MISSION CONTROL", href: "/mission-control", icon: LayoutGrid, desc: "Command Center" },
    { name: "THE HIVE", href: "/agents", icon: Users, desc: "Agent Fleet" },
    { name: "MISSIONS", href: "/missions", icon: Activity, desc: "Active Ops" },
    { name: "MEMORY", href: "/memory", icon: Database, desc: "Vector Store" },
    { name: "MARKETPLACE", href: "/marketplace", icon: Briefcase, desc: "Skill Store" }, // Modified and icon changed to Briefcase
    { name: "THE NEXUS", href: "/god-mode", icon: Activity, special: true, desc: "System Core" }, // Added Nexus item
    { name: "DAO", href: "/governance", icon: Settings, desc: "Governance" },
];

export function Sidebar() {
    const pathname = usePathname();
    const { user, signOut } = useAuth();

    return (
        <div className="hidden md:flex flex-col w-56 h-full border-r border-zinc-800 bg-zinc-950 relative">
            {/* Scanline Overlay */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.02]">
                <div className="w-full h-full" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)' }} />
            </div>

            {/* Logo Section */}
            <Link href="/" className="block p-4 border-b border-zinc-800 relative hover:bg-zinc-900/50 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center relative">
                        <Hexagon className="w-5 h-5 text-black" />
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 animate-pulse" />
                    </div>
                    <div>
                        <h1 className="font-mono text-sm font-bold tracking-widest text-white">AUTOCORP</h1>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="font-mono text-[8px] text-emerald-400 uppercase tracking-widest">ONLINE</span>
                        </div>
                    </div>
                </div>
            </Link>

            {/* Navigation */}
            <nav className="flex-1 px-2 py-4 space-y-0.5 relative">
                {navigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                "group flex items-center gap-3 px-3 py-2 text-xs font-mono transition-all duration-200 border-l-2",
                                isActive
                                    ? "border-emerald-400 bg-emerald-500/10 text-emerald-400"
                                    : "border-transparent text-zinc-500 hover:text-white hover:bg-zinc-900 hover:border-zinc-700"
                            )}
                        >
                            <item.icon
                                className={cn(
                                    "w-4 h-4 transition-colors",
                                    isActive ? "text-emerald-400" : "text-zinc-600 group-hover:text-zinc-400"
                                )}
                            />
                            <div>
                                <div className="font-bold tracking-wider">{item.name}</div>
                                <div className="text-[9px] text-zinc-600">{item.desc}</div>
                            </div>
                        </Link>
                    );
                })}
            </nav>

            {/* User Panel */}
            <div className="p-3 border-t border-zinc-800 relative">
                <div className="bg-zinc-900 p-2 border border-zinc-800">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-zinc-800 flex items-center justify-center border border-zinc-700">
                            <Cpu className="w-3.5 h-3.5 text-zinc-500" />
                        </div>
                        <div className="overflow-hidden flex-1 min-w-0">
                            <p className="font-mono text-[10px] font-bold text-white truncate uppercase">
                                {user?.user_metadata?.full_name || user?.email?.split("@")[0] || "OPERATOR"}
                            </p>
                            <p className="font-mono text-[8px] text-zinc-600 truncate">
                                CLEARANCE: ADMIN
                            </p>
                        </div>
                        <button
                            onClick={signOut}
                            className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors"
                            title="Sign Out"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
