'use client';

import { useState, useEffect, useRef } from "react";
import { 
  Terminal, 
  Search, 
  AlertTriangle, 
  Cpu, 
  Clock, 
  Volume2, 
  VolumeX, 
  Flame, 
  RefreshCw, 
  FileText, 
  ExternalLink,
  CheckCircle,
  Clock3,
  Trash2,
  Copy,
  Check
} from "lucide-react";
import { playClick, startHum, stopHum, playChime } from "@/lib/audio";

interface Source {
  title: string;
  uri: string;
}

export default function TvaTerminalPage() {
  // Constant Amber Theme colors matching the Geometric Balance design
  const colors = {
    text: "text-[#ffb000]",
    glowText: "shadow-[#ffb000]/50 drop-shadow-[0_0_6px_#ffb000]",
    bg: "bg-[#160f0d]",
    borderOuter: "border-[#251814]",
    bgMedium: "bg-[#201511]",
    bgSidebar: "bg-[#18100e]",
    bgFooter: "bg-[#251814]",
    border: "border-[#ffb000]",
    borderOp30: "border-[#ffb000]/30",
    borderOp20: "border-[#ffb000]/20",
    borderOp40: "border-[#ffb000]/40",
    accent: "text-[#ff9f1c]",
    accentBg: "bg-[#ffb000]/10",
    buttonActive: "bg-[#ffb000] text-[#160f0d]",
    ring: "focus:ring-[#ffb000]",
    cursor: "bg-[#ffb000]",
    glowRgba: "rgba(255, 176, 0, 0.08)"
  };

  // Sound enabled state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  // Terminal inputs and query results
  const [query, setQuery] = useState<string>("");
  const [lastQuery, setLastQuery] = useState<string>("");
  const [lastResult, setLastResult] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<string>("");
  const [usedAttempt, setUsedAttempt] = useState<"A" | "B" | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [errorText, setErrorText] = useState<string>("");
  const [fallbackReason, setFallbackReason] = useState<string>("");
  const [dossierId, setDossierId] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  // Switch to force the 429 error and test Intento B
  const [force429, setForce429] = useState<boolean>(false);

  // Dynamic Line Stability & Signal Status State
  const [stability, setStability] = useState<string>("99.82%");
  const [signalStatus, setSignalStatus] = useState<string>("ESTABLE");

  // Dynamic clock times
  const [localTime, setLocalTime] = useState<string>("");
  const [tvaTime, setTvaTime] = useState<string>("");

  // Typewriter effect for terminal loading
  const [displayText, setDisplayText] = useState<string>("");
  const typewriterTimer = useRef<NodeJS.Timeout | null>(null);

  // Fluctuating Signal Effect
  useEffect(() => {
    const stabilityInterval = setInterval(() => {
      const roll = Math.random();
      if (roll < 0.85) {
        // 85% chance: Stable, high precision numbers
        const value = (98.60 + Math.random() * 1.40).toFixed(2);
        setStability(`${value}%`);
        setSignalStatus("ESTABLE");
      } else if (roll < 0.96) {
        // 11% chance: Mild fluctuation
        const value = (92.30 + Math.random() * 5.50).toFixed(2);
        setStability(`${value}%`);
        setSignalStatus("DEBIL");
      } else {
        // 4% chance: Critical saturate
        const value = (68.10 + Math.random() * 12.00).toFixed(2);
        setStability(`${value}%`);
        setSignalStatus("CRÍTICA");
      }
    }, 4500); // Changes every 4.5 seconds

    return () => clearInterval(stabilityInterval);
  }, []);

  // Set up dynamic clocks
  useEffect(() => {
    const updateClocks = () => {
      const now = new Date();
      // Local time
      setLocalTime(now.toLocaleTimeString("es-ES", { hour12: false }));
      // UTC (TVA standard time)
      setTvaTime(now.toUTCString().replace("GMT", "UTC"));
    };
    updateClocks();
    const interval = setInterval(updateClocks, 1000);
    return () => clearInterval(interval);
  }, []);

  // Keyboard input audio feedback
  const handleKeyDown = () => {
    if (soundEnabled) {
      playClick();
    }
  };

  // Clear Terminal and state completely (Reset)
  const handleReset = () => {
    if (soundEnabled) playClick();
    setQuery("");
    setLastQuery("");
    setLastResult("");
    setResult("");
    setDisplayText("");
    setUsedAttempt(null);
    setSources([]);
    setErrorText("");
    setFallbackReason("");
    setDossierId("");
    setCopied(false);
  };

  // Clear just the current query input
  const handleClearQuery = () => {
    if (soundEnabled) playClick();
    setQuery("");
  };

  // Save current result as a .txt file
  const handleSaveTxt = () => {
    if (soundEnabled) playClick();
    if (!result) return;
    
    const textContent = `CONSULTA: ${lastQuery || query}\nRESULTADO:\n${result}\n\nEXPEDIENTE: ${dossierId || "STANDBY"}`;
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    const safeQuery = (lastQuery || query).replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
    link.download = `${safeQuery || "TVA"}.consulta.txt`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Copy result to clipboard
  const handleCopy = async () => {
    if (soundEnabled) playClick();
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn("Fallo al copiar al portapapeles:", err);
    }
  };

  // Run the API query
  const executeTemporalQuery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim() || loading) return;

    const currentQuery = query.trim();

    setLoading(true);
    setResult("");
    setUsedAttempt(null);
    setSources([]);
    setErrorText("");
    setFallbackReason("");
    setDisplayText("");
    setCopied(false);

    // Generate a beautiful, authentic dossier folder ID
    const randomHex = () => Math.floor(100000 + Math.random() * 900000).toString(16).toUpperCase();
    setDossierId(`TVA-DCR-${randomHex()}-${Math.floor(10 + Math.random() * 89)}`);

    if (soundEnabled) {
      startHum();
    }

    try {
      let fullPrompt = currentQuery;
      if (lastResult) {
        fullPrompt = `[Contexto de consulta previa]\nPregunta anterior: ${lastQuery}\nRespuesta anterior: ${lastResult}\n\n[Consulta actual]\n${currentQuery}`;
      }

      const response = await fetch("/api/temporal-query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          forceFallback: force429, // Send testing flag to force 429
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult(data.text);
        setLastQuery(currentQuery);
        setLastResult(data.text);
        setUsedAttempt(data.attempt);
        setSources(data.sources || []);
        if (data.attempt === "B") {
          setFallbackReason(data.fallbackReason || "Error 429 o saturación temporal.");
        }
      } else {
        setErrorText(data.error || "No se pudo recuperar la información del flujo temporal.");
      }
    } catch (err: any) {
      setErrorText("FALLO GENERAL DE LA LÍNEA: La señal temporal es inestable.");
    } finally {
      setLoading(false);
      if (soundEnabled) {
        stopHum();
        playChime();
      }
    }
  };

  // Typewriter effect for response text to mimic 80s monitor printing
  useEffect(() => {
    if (!result) return;

    if (typewriterTimer.current) {
      clearInterval(typewriterTimer.current);
    }

    let currentIdx = 0;
    
    // Typewriter speed - slightly faster for longer texts to avoid waiting too long
    const speed = result.length > 500 ? 5 : 10;

    typewriterTimer.current = setInterval(() => {
      if (currentIdx < result.length) {
        const char = result.charAt(currentIdx);
        const isFirst = currentIdx === 0;
        setDisplayText((prev) => (isFirst ? "" : prev) + char);
        currentIdx++;
        // Play keyboard click sound occasionally for typewriter immersion (e.g. every 6th char)
        if (soundEnabled && currentIdx % 6 === 0) {
          playClick();
        }
      } else {
        if (typewriterTimer.current) {
          clearInterval(typewriterTimer.current);
        }
      }
    }, speed);

    return () => {
      if (typewriterTimer.current) {
        clearInterval(typewriterTimer.current);
      }
    };
  }, [result, soundEnabled]);

  return (
    <div className={`min-h-screen ${colors.bg} ${colors.text} font-mono flex flex-col items-center justify-start p-3 sm:p-6 transition-colors duration-500 relative overflow-x-hidden selection:bg-[#ffb000] selection:text-[#160f0d]`}>
      
      {/* SCANLINES OVERLAY (Retro CRT Screen Effect) */}
      <div 
        className="pointer-events-none absolute inset-0 z-50 opacity-10" 
        style={{
          background: `repeating-linear-gradient(rgba(18, 16, 16, 0) 0%, rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%, rgba(0, 0, 0, 0.25) 100%)`,
          backgroundSize: "100% 4px"
        }}
      />

      {/* SCREEN FLICKER EFFECT */}
      <div className="absolute inset-0 z-40 bg-transparent pointer-events-none animate-[pulse_10s_infinite_alternate] opacity-[0.98]" />

      {/* CRT SCREEN GLOW */}
      <div 
        className="absolute inset-0 pointer-events-none z-30" 
        style={{
          boxShadow: `inset 0 0 80px ${colors.glowRgba}`
        }}
      />

      {/* DEVICE WRAPPER: Simulated Handheld TVA TemPad Console */}
      <div className={`w-full max-w-[460px] border-4 ${colors.border} rounded-3xl ${colors.bgSidebar} shadow-2xl flex flex-col overflow-hidden relative my-auto min-h-[92vh] sm:min-h-[85vh]`}>
        
        {/* TOP BEZEL DECAL / CAMERA BAR */}
        <div className={`h-7 ${colors.bgMedium} border-b-2 ${colors.borderOp30} flex items-center justify-between px-3 relative`}>
          <div className="flex items-center gap-1 text-[7px] opacity-45">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
            <span>REC</span>
          </div>
          
          <div className="w-14 h-1 bg-black/40 rounded-full" />
          
          {/* MICRO CONTROLS */}
          <div className="flex items-center gap-2">
            {/* Tiny 429 switch */}
            <button
              type="button"
              onClick={() => { setForce429(!force429); if(soundEnabled) playClick(); }}
              className={`text-[7px] font-bold px-1 py-0.5 rounded border transition-all ${
                force429 
                  ? "bg-red-950/40 border-red-800 text-red-400 font-extrabold shadow-[0_0_4px_rgba(239,68,68,0.2)]" 
                  : "border-neutral-800 text-neutral-500 hover:text-neutral-300"
              }`}
              title="Simular error de cuota 429"
            >
              429: {force429 ? "SÍ" : "NO"}
            </button>

            {/* Tiny sound button */}
            <button
              type="button"
              onClick={() => {
                const updated = !soundEnabled;
                setSoundEnabled(updated);
                if (updated) {
                  setTimeout(playClick, 50);
                } else {
                  stopHum();
                }
              }}
              className={`p-0.5 hover:scale-105 transition-all ${
                soundEnabled ? "text-[#ffb000] opacity-90" : "text-neutral-500 opacity-40"
              }`}
              title={soundEnabled ? "Silenciar" : "Activar sonido"}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* HEADER: HANDHELD PORTABLE SPEC */}
        <header className={`p-4 border-b-2 ${colors.borderOp30} ${colors.bgMedium} flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 border-2 ${colors.border} rounded-full flex items-center justify-center font-extrabold text-sm shadow-[0_0_8px_rgba(255,176,0,0.15)]`}>
              TVA
            </div>
            <div>
              <h1 className="text-sm font-black tracking-widest uppercase">
                TEMPAD-85
              </h1>
              <p className="text-[9px] opacity-70 italic">&quot;For All Time. Always.&quot;</p>
            </div>
          </div>
          
          <div className="text-right text-[9px] leading-tight">
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="w-3 h-3" />
              <span className="font-bold">{localTime || "SYNC"}</span>
            </div>
            <p className="opacity-50 mt-0.5 text-[8px]">UNIT: MOBIUS-M</p>
          </div>
        </header>

        {/* DEVICE MAIN TERMINAL VIEWPORT */}
        <main className="flex-1 p-4 flex flex-col justify-between space-y-4">
          
          {/* TOP SUMMARY BAR */}
          <div className="flex justify-between items-center text-[10px] bg-black/20 p-2 border border-dashed border-[#ffb000]/10 rounded">
            <span className="opacity-60">ESTABILIDAD: {stability}</span>
            <span className={`font-bold flex items-center gap-1 transition-colors duration-300 ${
              signalStatus === "ESTABLE" 
                ? "text-[#39ff14]" 
                : signalStatus === "DEBIL"
                  ? "text-yellow-500"
                  : "text-red-500 animate-pulse"
            }`}>
              <span className={`w-1 h-1 rounded-full ${
                signalStatus === "ESTABLE" 
                  ? "bg-[#39ff14] animate-pulse" 
                  : signalStatus === "DEBIL"
                    ? "bg-yellow-500"
                    : "bg-red-500 animate-ping"
              }`} />
              ● {signalStatus}
            </span>
          </div>

          {/* INPUT FORM */}
          <form onSubmit={executeTemporalQuery} className="relative w-full">
            <span className={`absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-bold ${colors.text}`}>&gt;</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Orden temporal..."
              className="w-full bg-black/60 pl-6 pr-10 py-2.5 rounded-lg border border-[#ffb000] border-opacity-40 text-xs focus:border-opacity-100 outline-none transition-all text-[#ffb000]"
              disabled={loading}
              required
            />
            {loading && (
              <RefreshCw className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin opacity-80 text-[#ffb000]" />
            )}
          </form>

          {/* CONTROL BUTTONS (SEARCH, CLEAR, RESET) */}
          <div className="grid grid-cols-3 gap-2">
            {/* Buscar Button */}
            <button
              type="button"
              onClick={() => executeTemporalQuery()}
              disabled={loading || !query.trim()}
              className={`py-2 px-3 rounded-lg border text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5 ${
                !query.trim() || loading
                  ? "border-neutral-800 text-neutral-600 opacity-40 cursor-not-allowed"
                  : "border-[#ffb000] bg-[#ffb000]/15 hover:bg-[#ffb000]/30 active:scale-95 text-[#ffb000]"
              }`}
            >
              {loading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Buscar
            </button>

            {/* Borrar Input Button */}
            <button
              type="button"
              onClick={handleClearQuery}
              className="py-2 px-3 rounded-lg border border-neutral-800 bg-black/30 hover:bg-neutral-800/60 active:scale-95 text-xs text-neutral-300 uppercase flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Borrar
            </button>

            {/* Reset Everything Button */}
            <button
              type="button"
              onClick={handleReset}
              className="py-2 px-3 rounded-lg border border-red-900/40 bg-red-950/20 hover:bg-red-900/60 active:scale-95 text-xs text-red-400/80 uppercase flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* SECONDARY CONTROL BUTTONS (COPIAR, GUARDAR) */}
          <div className="grid grid-cols-2 gap-2">
            {/* Copiar Button */}
            <button
              type="button"
              onClick={handleCopy}
              disabled={!result}
              className={`py-2 px-3 rounded-lg border text-xs uppercase transition-all flex items-center justify-center gap-1.5 ${
                !result
                  ? "border-neutral-800 text-neutral-600 opacity-40 cursor-not-allowed"
                  : copied
                    ? "border-green-600 bg-green-950/20 text-green-400 font-bold"
                    : "border-[#ffb000]/40 hover:border-[#ffb000] bg-black/30 text-neutral-200 active:scale-95"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Listo
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar
                </>
              )}
            </button>

            {/* Guardar TXT Button */}
            <button
              type="button"
              onClick={handleSaveTxt}
              disabled={!result}
              className={`py-2 px-3 rounded-lg border text-xs uppercase transition-all flex items-center justify-center gap-1.5 ${
                !result
                  ? "border-neutral-800 text-neutral-600 opacity-40 cursor-not-allowed"
                  : "border-[#ffb000]/40 hover:border-[#ffb000] bg-black/30 text-neutral-200 active:scale-95"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Guardar TXT
            </button>
          </div>

          {/* MAIN OUTPUT SCREEN */}
          <div className={`flex-1 border border-[#ffb000] border-opacity-30 rounded-xl p-4 bg-black/50 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] flex flex-col justify-between relative min-h-[220px]`}>
            
            <div className="flex justify-between items-center border-b border-neutral-900/80 pb-2 mb-2 text-[8px] opacity-60">
              <span>EXPEDIENTE: {dossierId || "STANDBY"}</span>
              <span>
                {loading ? (
                  <span className="text-yellow-500 animate-pulse">ANALIZANDO...</span>
                ) : usedAttempt === "A" ? (
                  <span className="text-green-500 font-bold">INTENTO A</span>
                ) : usedAttempt === "B" ? (
                  <span className="text-amber-500 font-bold">INTENTO B (FALLBACK)</span>
                ) : (
                  "CONSOLA INACTIVA"
                )}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[280px] text-[10.5px] leading-relaxed pr-1 font-mono">
              
              {/* Idle Screen */}
              {!loading && !displayText && !errorText && (
                <div className="h-full flex flex-col items-center justify-center text-center py-6 opacity-65">
                  <Terminal className={`w-8 h-8 mb-2 ${colors.text}`} />
                  <p className="font-bold uppercase text-[9px] tracking-wider">Terminal Lista</p>
                  <p className="text-[8px] max-w-[240px] uppercase leading-normal mt-0.5">
                    Envía una orden para escanear eventos Nexus y ramificaciones de la Línea Sagrada.
                  </p>
                </div>
              )}

              {/* Loading Screen */}
              {loading && (
                <div className="space-y-2 py-2">
                  <div className="flex items-center gap-1 text-yellow-500 animate-pulse">
                    <Cpu className="w-3.5 h-3.5 animate-spin" />
                    <span className="font-bold uppercase text-[8px]">Sincronizando flujos...</span>
                  </div>
                  <div className="text-[8px] space-y-1 opacity-50">
                    <p>&gt; Consultando Telar Temporal...</p>
                    <p>&gt; Monitoreando límites 429...</p>
                  </div>
                </div>
              )}

              {/* Error Block */}
              {errorText && (
                <div className="border border-red-900/50 bg-red-950/20 rounded p-2.5 space-y-1.5">
                  <p className="text-[9px] text-red-500 font-bold uppercase flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Error temporal sistémico:
                  </p>
                  <p className="text-[8px] text-red-400 bg-black/40 p-1 rounded font-mono">
                    {errorText}
                  </p>
                </div>
              )}

              {/* Main Response Output */}
              {displayText && (
                <div className="space-y-2">
                  {/* Intento B Fallback warnings */}
                  {usedAttempt === "B" && (
                    <div className="border border-amber-600/40 bg-amber-950/15 rounded p-2 animate-pulse">
                      <p className="text-amber-500 font-bold text-[8.5px] uppercase leading-tight">
                        ADVERTENCIA: Conexión cronológica saturada. Accediendo a archivos históricos analógicos (Datos de fábrica)...
                      </p>
                      <p className="text-[7.5px] opacity-60 mt-0.5 leading-tight">
                        Motivo: {fallbackReason}
                      </p>
                    </div>
                  )}

                  <div className="leading-relaxed tracking-wide text-neutral-100 font-mono">
                    {displayText}
                    {displayText.length < result.length && (
                      <span className={`inline-block w-1.5 h-3 ml-0.5 ${colors.cursor} animate-pulse`} />
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Screen footer bar */}
            <div className="border-t border-neutral-900 pt-1.5 mt-2 flex justify-between items-center text-[7.5px] opacity-40">
              <span>ESTADO BUFFER: SANO</span>
              <span>TEMPAD-OS V85</span>
            </div>

          </div>

        </main>

        {/* BOTTOM BEZEL / EMBOSS DECAL STATUS */}
        <footer className={`h-10 ${colors.bgFooter} flex items-center px-4 justify-between text-[8px] font-bold border-t border-[#ffb000]/10 transition-colors duration-500`}>
          <div className="flex gap-3">
            <span>KEY: QUANTUM-88</span>
            <span>AUTH: MOBIUS</span>
          </div>
          <span className="text-[#39ff14] flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-[#39ff14] animate-ping" />
            INTENTO_B_ACTIVO
          </span>
        </footer>

      </div>

      {/* OUTSIDE EXTRA INFO FOR COAXIAL DESKTOP CONTROLS */}
      <div className="mt-4 text-[9px] text-neutral-500 uppercase tracking-widest text-center max-w-[340px] leading-normal px-4 opacity-50">
        Time Variance Authority • For All Time. Always.
        <br />
        SISTEMA DE RESPALDO AUTOMÁTICO EN CASO DE CUOTA AGOTADA (429)
      </div>

    </div>
  );
}
