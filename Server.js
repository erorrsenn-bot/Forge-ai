
const express = require("express");

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.send("FORGE AI is online!");
});

app.post("/build", async (req, res) => {
  try {
    if (
      !process.env.APP_TOKEN ||
      req.headers["x-app-token"] !== process.env.APP_TOKEN
    ) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const prompt = String(req.body.prompt || "").slice(0, 500);
    if (!prompt) {
      return res.status(400).json({ error: "Missing prompt" });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      encodeURIComponent(process.env.GEMINI_API_KEY),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Create a Roblox building plan for: ${prompt}.
Return ONLY JSON in this format:
{"parts":[{"name":"Part","x":0,"y":5,"z":0,"sizeX":4,"sizeY":4,"sizeZ":4,"color":"Bright violet"}]}
Maximum 30 parts.`
            }]
          }]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(502).json({ error: "AI request failed" });
    }

    const text = data.candidates[0].content.parts[0].text;
    const plan = JSON.parse(text.replace(/```json|```/g, "").trim());

    if (!Array.isArray(plan.parts)) {
      return res.status(502).json({ error: "Invalid plan" });
    }

    res.json({ parts: plan.parts.slice(0, 30) });
  } catch (error) {
    res.status(500).json({ error: "Backend error" });
  }
});

app.listen(process.env.PORT || 3000);
