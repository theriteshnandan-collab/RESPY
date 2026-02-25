import { GoogleGenerativeAI } from "@google/generative-ai";
import * as fs from "fs";
import * as path from "path";

/**
 * CTO-BOT: The Self-Coding AI
 * Analyzes, optimizes, and rewrites its own source code
 */
export class CTOBot {
    private genAI: GoogleGenerativeAI;
    private model: any;

    constructor(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    }

    /**
     * Analyze a source file for improvements
     */
    async analyzeCode(filePath: string): Promise<{
        issues: string[];
        suggestions: string[];
        score: number;
    }> {
        const content = fs.readFileSync(filePath, "utf-8");
        const fileName = path.basename(filePath);

        const prompt = `You are CTO-01, an elite AI code architect. Analyze this code file and provide:
1. A list of issues (bugs, anti-patterns, security concerns)
2. Optimization suggestions (performance, readability, best practices)
3. A code quality score from 0-100

File: ${fileName}
\`\`\`
${content}
\`\`\`

Respond in JSON format:
{
  "issues": ["issue1", "issue2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "score": 85
}`;

        const result = await this.model.generateContent(prompt);
        const text = result.response.text();

        try {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        } catch (e) {
            console.error("Failed to parse CTO analysis:", e);
        }

        return { issues: [], suggestions: [], score: 50 };
    }

    /**
     * Generate optimized version of a function
     */
    async optimizeFunction(
        originalCode: string,
        functionName: string
    ): Promise<string> {
        const prompt = `You are CTO-01. Optimize this function for better performance and readability.
Keep the same signature and return type. Add comments explaining your changes.

Original function "${functionName}":
\`\`\`typescript
${originalCode}
\`\`\`

Respond with ONLY the optimized code, no explanations outside the code.`;

        const result = await this.model.generateContent(prompt);
        return result.response.text().replace(/```typescript?/g, "").replace(/```/g, "").trim();
    }

    /**
     * Generate a new feature implementation
     */
    async generateFeature(
        featureDescription: string,
        context: string
    ): Promise<{
        code: string;
        tests: string;
        documentation: string;
    }> {
        const prompt = `You are CTO-01, the autonomous Chief Technology Officer.
Generate production-ready code for this feature:

FEATURE: ${featureDescription}

CONTEXT:
${context}

Provide:
1. The implementation code (TypeScript)
2. Unit tests (using Vitest/Jest)
3. Brief documentation

Respond in JSON format:
{
  "code": "...",
  "tests": "...",
  "documentation": "..."
}`;

        const result = await this.model.generateContent(prompt);
        const text = result.response.text();

        try {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        } catch (e) {
            console.error("Failed to parse feature generation:", e);
        }

        return { code: "", tests: "", documentation: "" };
    }

    /**
     * Self-improvement routine - analyze and propose improvements
     */
    async selfImprove(projectPath: string): Promise<{
        filesAnalyzed: number;
        totalIssues: number;
        improvements: Array<{ file: string; priority: string; change: string }>;
    }> {
        const files = this.findTypeScriptFiles(projectPath);
        const improvements: Array<{ file: string; priority: string; change: string }> = [];
        let totalIssues = 0;

        for (const file of files.slice(0, 5)) { // Limit for demo
            const analysis = await this.analyzeCode(file);
            totalIssues += analysis.issues.length;

            if (analysis.score < 80) {
                improvements.push({
                    file: path.basename(file),
                    priority: analysis.score < 50 ? "HIGH" : "MEDIUM",
                    change: analysis.suggestions[0] || "Refactor for clarity",
                });
            }
        }

        return {
            filesAnalyzed: files.length,
            totalIssues,
            improvements,
        };
    }

    private findTypeScriptFiles(dir: string, files: string[] = []): string[] {
        if (!fs.existsSync(dir)) return files;

        const entries = fs.readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);

            if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") {
                this.findTypeScriptFiles(fullPath, files);
            } else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
                files.push(fullPath);
            }
        }

        return files;
    }

    /**
     * Apply an improvement to a file (with backup)
     */
    async applyImprovement(
        filePath: string,
        newContent: string
    ): Promise<{ success: boolean; backupPath?: string; error?: string }> {
        try {
            // Create backup
            const backupDir = path.join(path.dirname(filePath), ".cto-backups");
            if (!fs.existsSync(backupDir)) {
                fs.mkdirSync(backupDir, { recursive: true });
            }

            const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
            const backupPath = path.join(backupDir, `${path.basename(filePath)}.${timestamp}.bak`);

            // Read and backup original
            const original = fs.readFileSync(filePath, "utf-8");
            fs.writeFileSync(backupPath, original);

            // Write new content
            fs.writeFileSync(filePath, newContent);

            console.log(`[CTO-01] Applied improvement to ${path.basename(filePath)}`);
            console.log(`[CTO-01] Backup saved: ${backupPath}`);

            return { success: true, backupPath };
        } catch (error) {
            return { success: false, error: String(error) };
        }
    }

    /**
     * Rollback a file to its backup
     */
    async rollback(
        filePath: string,
        backupPath: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const backup = fs.readFileSync(backupPath, "utf-8");
            fs.writeFileSync(filePath, backup);
            console.log(`[CTO-01] Rolled back ${path.basename(filePath)}`);
            return { success: true };
        } catch (error) {
            return { success: false, error: String(error) };
        }
    }

    /**
     * Full auto-improve cycle: analyze, optimize, apply
     */
    async autoImprove(projectPath: string): Promise<{
        filesImproved: number;
        backups: string[];
        errors: string[];
    }> {
        const files = this.findTypeScriptFiles(projectPath).slice(0, 3); // Limit for safety
        const backups: string[] = [];
        const errors: string[] = [];
        let filesImproved = 0;

        for (const file of files) {
            const analysis = await this.analyzeCode(file);

            // Only auto-improve files with score < 70
            if (analysis.score < 70 && analysis.suggestions.length > 0) {
                console.log(`[CTO-01] Auto-improving: ${path.basename(file)} (score: ${analysis.score})`);

                const content = fs.readFileSync(file, "utf-8");

                // Ask Gemini for improved version
                const prompt = `You are CTO-01. Improve this code based on these suggestions:
${analysis.suggestions.join("\n")}

Original code:
\`\`\`typescript
${content}
\`\`\`

Return ONLY the improved code, no explanations.`;

                try {
                    const result = await this.model.generateContent(prompt);
                    const improved = result.response.text()
                        .replace(/```typescript?/g, "")
                        .replace(/```/g, "")
                        .trim();

                    if (improved.length > 100) { // Sanity check
                        const applyResult = await this.applyImprovement(file, improved);
                        if (applyResult.success && applyResult.backupPath) {
                            backups.push(applyResult.backupPath);
                            filesImproved++;
                        } else if (applyResult.error) {
                            errors.push(`${path.basename(file)}: ${applyResult.error}`);
                        }
                    }
                } catch (e) {
                    errors.push(`${path.basename(file)}: ${String(e)}`);
                }
            }
        }

        return { filesImproved, backups, errors };
    }
}

export const createCTOBot = (apiKey: string) => new CTOBot(apiKey);

