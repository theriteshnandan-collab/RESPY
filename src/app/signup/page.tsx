"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion } from "framer-motion";
import { Cpu, Mail, Lock, User, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import Link from "next/link";

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);
    const supabase = createClient();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name,
                },
            },
        });

        if (error) {
            setError(error.message);
            setLoading(false);
            return;
        }

        setSuccess(true);
        setLoading(false);
    };

    if (success) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />

                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full max-w-md text-center relative z-10"
                >
                    <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/30">
                        <CheckCircle className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Access Requested</h2>
                    <p className="text-zinc-400 mb-6">
                        Check your email for a confirmation link to activate your account.
                    </p>
                    <Link
                        href="/login"
                        className="inline-block px-6 py-3 bg-primary text-black font-medium text-sm hover:bg-primary/90 transition-colors"
                    >
                        Return to Login
                    </Link>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md relative z-10"
            >
                {/* Logo */}
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-12 h-12 bg-primary/20 rounded-sm flex items-center justify-center border border-primary/30">
                        <Cpu className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">AUTOCORP</h1>
                        <p className="text-[10px] text-primary uppercase tracking-[0.3em]">Systems Online</p>
                    </div>
                </div>

                {/* Card */}
                <div className="bg-zinc-900/50 border border-white/5 rounded-sm backdrop-blur-sm">
                    <div className="px-6 py-4 border-b border-white/5">
                        <h2 className="text-lg font-medium text-white">Request Access</h2>
                        <p className="text-xs text-zinc-500 mt-1">Create your operator credentials</p>
                    </div>

                    <form onSubmit={handleSignup} className="p-6 space-y-4">
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-sm text-red-400 text-sm"
                            >
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {error}
                            </motion.div>
                        )}

                        <div>
                            <label className="block text-xs text-zinc-400 uppercase tracking-wider mb-2">
                                Full Name
                            </label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="John Operator"
                                    className="w-full pl-10 pr-4 py-3 bg-black/40 border border-white/10 rounded-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 text-sm"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs text-zinc-400 uppercase tracking-wider mb-2">
                                Email Address
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="operator@autocorp.io"
                                    className="w-full pl-10 pr-4 py-3 bg-black/40 border border-white/10 rounded-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 text-sm font-mono"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs text-zinc-400 uppercase tracking-wider mb-2">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••••••"
                                    className="w-full pl-10 pr-4 py-3 bg-black/40 border border-white/10 rounded-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 text-sm font-mono"
                                    minLength={8}
                                    required
                                />
                            </div>
                            <p className="text-[10px] text-zinc-600 mt-2">Minimum 8 characters</p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-primary text-black font-medium text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                "Request Access"
                            )}
                        </button>
                    </form>

                    <div className="px-6 py-4 border-t border-white/5 text-center">
                        <p className="text-sm text-zinc-500">
                            Already have access?{" "}
                            <Link href="/login" className="text-primary hover:underline">
                                Login
                            </Link>
                        </p>
                    </div>
                </div>

                <p className="text-center text-xs text-zinc-600 mt-6">
                    By signing up, you agree to the AUTOCORP Terms of Service
                </p>
            </motion.div>
        </div>
    );
}
