const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env.local' });

async function listModels() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error("❌ No GOOGLE_API_KEY found in .env.local");
        return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    try {
        console.log("🔍 Fetching available Gemini models...");
        const modelResponse = await genAI.getGenerativeModel({ model: "gemini-pro" }); // Dummy init to get client
        // Note: The JS SDK doesn't have a direct listModels method exposed easily in all versions, 
        // but we can try a direct fetch or just test specific ones.

        // Actually, let's just TEST the candidates we care about.
        const candidates = [
            "gemini-1.5-pro",
            "gemini-1.5-flash",
            "gemini-1.0-pro",
            "gemini-pro"
        ];

        console.log("\n🧪 Testing Model Access:");

        for (const modelName of candidates) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent("Hello?");
                const response = await result.response;
                console.log(`✅ ${modelName}: AVAILABLE (Responded: "${response.text()}")`);
            } catch (e) {
                console.log(`❌ ${modelName}: FAILED (${e.message.split(' ')[0]}...)`);
            }
        }

    } catch (error) {
        console.error("Error:", error.message);
    }
}

listModels();
