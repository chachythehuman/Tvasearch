import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { prompt, systemInstruction, forceFallback } = await req.json();

    // EXPLICIT REQUIREMENT: Read API key from the public environment variable NEXT_PUBLIC_GEMINI_API_KEY.
    // We also fallback to standard GEMINI_API_KEY so that it works perfectly in any AI Studio host container.
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        success: false,
        error: "ERROR DE AUTENTICACIÓN: No se detectó ninguna clave de API cronológica (GEMINI_API_KEY o NEXT_PUBLIC_GEMINI_API_KEY) en el entorno de la TVA."
      }, { status: 400 });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // TVA Retro-bureaucratic tone system instructions - Simplified to avoid roleplay fluff, make it short & direct
    const defaultTvaInstructions = 
      "Eres la consola de terminal de la TVA. " +
      "Tus respuestas deben ser extremadamente concisas, directas y sin rodeos o divagaciones. " +
      "Reduce al mínimo absoluto el juego de rol de la TVA y la jerga ficticia innecesaria; " +
      "ve directo al grano respondiendo lo que pide el usuario de forma muy breve y resumida. " +
      "Todas tus respuestas DEBEN ser en español.";

    const selectedInstructions = systemInstruction || defaultTvaInstructions;

    // --- INTENTO A ---
    // Uses the model gemini-3.5-flash with Google Search Tool enabled for higher free tier quotas.
    try {
      // Simulate an Error 429 / Forced Fallback if requested from UI for testing
      if (forceFallback === true) {
        console.log("[TVA Console] SIMULANDO ERROR 429: Forzando activación del Intento B de respaldo.");
        throw new Error("Simulated Quota Limit Exceeded (RESOURCE_EXHAUSTED / Code 429)");
      }

      console.log("[TVA API] Iniciando INTENTO A: gemini-3.5-flash + Google Search Tool.");
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: selectedInstructions,
          tools: [{ googleSearch: {} }]
        }
      });

      // Extract search grounding details
      const searchChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = searchChunks
        .map((chunk: any) => ({
          title: chunk.web?.title || "Registro Temporal Extrapolado",
          uri: chunk.web?.uri || "#"
        }))
        .filter((src: any) => src.uri !== "#");

      return NextResponse.json({
        success: true,
        text: response.text,
        attempt: "A",
        sources: sources,
        timestamp: new Date().toISOString()
      });

    } catch (attemptAError: any) {
      console.warn("[TVA API] Falló el INTENTO A con gemini-3.5-flash (Google Search Tool). Guardando reporte y activando plan de contingencia analógica.");
      console.error("[TVA API] Detalles del fallo A:", attemptAError?.message || attemptAError);

      const errorMessageText = attemptAError?.message || "Error desconocido";

      // --- INTENTO B (FALLBACK AUTOMÁTICO) ---
      // Apunta directamente a 'gemini-3.5-flash' sin 'tools' o 'googleSearch'
      try {
        console.log("[TVA API] Iniciando INTENTO B (Respaldo Analógico): gemini-3.5-flash (Sin herramientas externas).");
        
        const fallbackInstructions = 
          selectedInstructions + 
          "\n\n[DIRECTIVA DE EMERGENCIA TVA]: Comienza tu informe con una breve advertencia indicando que estás operando bajo el protocolo de respaldo cronológico analógico debido a saturación temporal de red.";

        const responseFallback = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction: fallbackInstructions
            // Completely stripped of tools or googleSearch to run free without limitations
          }
        });

        return NextResponse.json({
          success: true,
          text: responseFallback.text,
          attempt: "B",
          fallbackReason: errorMessageText,
          sources: [],
          timestamp: new Date().toISOString()
        });

      } catch (attemptBError: any) {
        console.error("[TVA API] Fallo crítico: El INTENTO B también falló:", attemptBError);
        return NextResponse.json({
          success: false,
          error: `FALLA MULTI-NIVEL CRÍTICA: Intento B de respaldo también falló. Motivo: ${attemptBError?.message || attemptBError}`
        }, { status: 500 });
      }
    }

  } catch (globalError: any) {
    console.error("[TVA API] Error en el túnel temporal:", globalError);
    return NextResponse.json({
      success: false,
      error: `Error general en el canal de datos de la TVA: ${globalError?.message || globalError}`
    }, { status: 500 });
  }
}
