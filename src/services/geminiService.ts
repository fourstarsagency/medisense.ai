import { GoogleGenAI, Type } from "@google/genai";
import mophDatabase from "../data/moph_database.json";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getMedicalAdvice(prompt: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are a professional medical assistant AI. Provide helpful, accurate, and empathetic medical information. Always include a disclaimer that you are an AI and not a substitute for professional medical advice, diagnosis, or treatment. Use clear headings and bullet points for readability.",
      },
    });
    return response.text || "I'm sorry, I couldn't process that request.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error: Unable to connect to the medical knowledge base. Please try again later.";
  }
}

interface Medication {
  primaryBrandName: string;
  otherBrandNames: string[];
  genericName: string;
  price: string;
  currency: string;
  description: string;
  fullDetails: string;
  ingredients: string[];
  usage: string;
  timing: string;
  source?: "official" | "estimated";
}

export async function getMedicationList(category: string = "common") {
  try {
    // 1. Check local MOPH database first for exact matches
    const searchLower = category.toLowerCase();
    const localMatches = mophDatabase.filter(med => 
      med.name.toLowerCase().includes(searchLower) || 
      med.genericName.toLowerCase().includes(searchLower)
    );

    // If we have local matches and it's not a general "common" query, return them
    if (localMatches.length > 0 && category !== "common") {
      return localMatches.map(med => {
        // Find other brands with the same generic name
        const others = mophDatabase
          .filter(m => m.genericName === med.genericName && m.name !== med.name)
          .map(m => m.name);

        return {
          primaryBrandName: med.name,
          otherBrandNames: others,
          genericName: med.genericName,
          price: med.price,
          currency: med.currency,
          description: med.description,
          fullDetails: `Official MOPH Data: ${med.form} - ${med.dosage}. ${med.description}`,
          ingredients: med.ingredients,
          usage: med.usage,
          timing: med.timing,
          source: "official" as const
        };
      });
    }

    // 2. Use Gemini for general queries or when no local match
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate an informational list of 10 ${category} medications. 
      IMPORTANT: Use realistic Lebanese Lira (LBP) prices based on current MOPH (Ministry of Public Health) standards.
      For each, provide the primary commercial brand name, a list of other common brand names, the scientific generic name, a numeric price value, the currency "LBP", a brief description, full medical details, active ingredients, usage, and timing/dosage instructions.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              primaryBrandName: { type: Type.STRING },
              otherBrandNames: { type: Type.ARRAY, items: { type: Type.STRING } },
              genericName: { type: Type.STRING },
              price: { type: Type.STRING },
              currency: { type: Type.STRING },
              description: { type: Type.STRING },
              fullDetails: { type: Type.STRING },
              ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              usage: { type: Type.STRING },
              timing: { type: Type.STRING },
            },
            required: ["primaryBrandName", "otherBrandNames", "genericName", "price", "currency", "description", "fullDetails", "ingredients", "usage", "timing"],
          },
        },
      },
    });
    
    const text = response.text;
    let aiMeds: Medication[] = [];
    
    if (!text) {
      aiMeds = category === "common" ? mophDatabase.map(m => {
        const others = mophDatabase
          .filter(dbM => dbM.genericName === m.genericName && dbM.name !== m.name)
          .map(dbM => dbM.name);
        
        return {
          primaryBrandName: m.name,
          otherBrandNames: others,
          genericName: m.genericName,
          price: m.price,
          currency: m.currency,
          description: m.description,
          fullDetails: m.description,
          ingredients: m.ingredients,
          usage: m.usage,
          timing: m.timing,
          source: "official" as const
        };
      }) : [];
    } else {
      aiMeds = JSON.parse(text);
    }

    // 3. CROSS-REFERENCE: Only return medications that have official database prices
    return aiMeds.reduce((acc: Medication[], med) => {
      const dbMatch = mophDatabase.find(dbMed => 
        dbMed.name.toLowerCase() === med.primaryBrandName.toLowerCase() ||
        med.primaryBrandName.toLowerCase().includes(dbMed.name.toLowerCase()) ||
        dbMed.name.toLowerCase().includes(med.primaryBrandName.toLowerCase())
      );

      if (dbMatch) {
        // Find other brands with the same generic name in DB
        const dbOthers = mophDatabase
          .filter(m => m.genericName === dbMatch.genericName && m.name !== dbMatch.name)
          .map(m => m.name);

        acc.push({
          ...med,
          price: dbMatch.price,
          currency: dbMatch.currency,
          otherBrandNames: Array.from(new Set([...med.otherBrandNames, ...dbOthers])),
          source: "official" as const
        });
      }
      return acc;
    }, []);

  } catch (error) {
    console.error("Gemini API Error (Medication List):", error);
    // Fallback to local database on error
    return mophDatabase.map(m => {
      const others = mophDatabase
        .filter(dbM => dbM.genericName === m.genericName && dbM.name !== m.name)
        .map(dbM => dbM.name);

      return {
        primaryBrandName: m.name,
        otherBrandNames: others,
        genericName: m.genericName,
        price: m.price,
        currency: m.currency,
        description: m.description,
        fullDetails: m.description,
        ingredients: m.ingredients,
        usage: m.usage,
        timing: m.timing,
        source: "official" as const
      };
    });
  }
}

export async function analyzeLabResults(input: { text?: string; image?: string }) {
  try {
    const parts: any[] = [];
    
    if (input.text) {
      parts.push({ text: `Analyze these lab results: ${input.text}` });
    }
    
    if (input.image) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: input.image.split(",")[1], // Remove data:image/jpeg;base64,
        },
      });
      parts.push({ text: "Analyze the lab results in this image." });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts },
      config: {
        systemInstruction: `You are a professional medical lab analyzer AI. 
        Your task is to:
        1. Identify the tests performed.
        2. Extract the values and reference ranges.
        3. Identify any abnormal results (high or low).
        4. Provide a clear, easy-to-understand summary of what these results might indicate.
        5. Suggest potential follow-up questions for a doctor.
        
        IMPORTANT: Always include a prominent disclaimer that you are an AI and this is NOT a medical diagnosis. The user MUST consult a qualified healthcare professional.
        
        Format the output using clear headings, bold text for abnormal values, and bullet points.`,
      },
    });

    return response.text || "I couldn't analyze the results. Please ensure the text or image is clear.";
  } catch (error) {
    console.error("Gemini API Error (Lab Analysis):", error);
    return "Error: Unable to analyze the lab results. Please try again later.";
  }
}
