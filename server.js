const express = require("express");
const path = require("path");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to Gemini using the API key from .env
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Allow JSON data from the frontend
app.use(express.json());

// Serve our frontend files
app.use(express.static(path.join(__dirname, "public")));

// Generate recipe using Gemini
app.post("/api/generate-recipe", async (req, res) => {

    try {

        const { ingredients } = req.body;

        if (!ingredients || ingredients.length === 0) {
            return res.status(400).json({
                error: "Please add at least one ingredient."
            });
        }

        const prompt = `
You are a helpful cooking assistant.

Create one simple, realistic recipe using these ingredients:

${ingredients.join(", ")}

Return ONLY valid JSON in exactly this structure:

{
  "title": "Recipe name",
  "tag": "Short category",
  "time": "Cooking time",
  "servings": "Number of servings",
  "ingredients": [
    {
      "name": "Ingredient",
      "amount": "Amount"
    }
  ],
  "steps": [
    "Step 1",
    "Step 2",
    "Step 3"
  ],
  "note": "One useful cooking tip"
}

Do not include markdown.
Do not include code fences.
Return only the JSON.
`;

        const response = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: prompt,
        });

        const text = response.text;

        console.log("Gemini response:");
        console.log(text);

        // Remove accidental markdown code fences if Gemini adds them
        const cleanedText = text
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        const recipe = JSON.parse(cleanedText);

        res.json(recipe);

    } catch (error) {

        console.error("Gemini error:", error);

        res.status(500).json({
            error: "Failed to generate recipe."
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Fridge Receipt running on port ${PORT}`);
});