import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load .env.local manually since dotenv doesn't default to it
const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
    const envConfig = dotenv.parse(fs.readFileSync(envPath));
    for (const k in envConfig) {
        process.env[k] = envConfig[k];
    }
}

async function listModels() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error("❌ No GOOGLE_API_KEY found in .env.local");
        return;
    }

    console.log(`🔑 Using Key: ${apiKey.substring(0, 8)}...`);

    const genAI = new GoogleGenerativeAI(apiKey);

    const candidates = [
        "gemini-2.0-flash",
        "gemini-1.5-pro",
        "gemini-1.5-flash",
        "gemini-1.0-pro",
        "gemini-pro"
    ];

    console.log("\n🧪 Testing Model Access for your API Key:");
    console.log("-----------------------------------------");

    for (const modelName of candidates) {
        process.stdout.write(`Testing ${modelName.padEnd(20)} ... `);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Say 'OK' if you can hear me.");
            const response = await result.response;
            const text = response.text().trim();
            console.log(`✅ AVAILABLE (Replied: "${text}")`);
        } catch (e) {
            let errorMsg = e.message || "Unknown Error";
            if (errorMsg.includes("404")) errorMsg = "NOT FOUND / NO ACCESS";
            console.log(`❌ ${errorMsg}`);
        }
    }
}

listModels();
