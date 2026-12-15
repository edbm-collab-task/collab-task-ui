import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSpeech } from "@/services/ia/agentService";

/** La voix est toujours proposée : voix du serveur (Piper) en priorité, voix du navigateur en repli. */
export const speechSupported = typeof window !== "undefined";

const browserSpeech = typeof window !== "undefined" && "speechSynthesis" in window;

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** 08/12/2026 ou 2026-12-08 -> « 8 décembre 2026 » : la voix lit une vraie date, pas des chiffres séparés. */
function speakDates(text: string): string {
    const say = (day: string, month: string, year: string): string => {
        const name = MONTHS[Number(month) - 1];
        if (!name) return `${day}/${month}/${year}`;
        return `${Number(day) === 1 ? "premier" : Number(day)} ${name} ${year}`;
    };
    return text
        .replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, d: string, m: string, y: string) => say(d, m, y))
        .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_, y: string, m: string, d: string) => say(d, m, y));
}

/** Retire le Markdown et les symboles pour que la voix lise un texte naturel. */
export function toSpeakable(markdown: string): string {
    return speakDates(markdown)
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`([^`]*)`/g, "$1")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, " ") // lignes de séparation des tableaux
        .replace(/^\s*\|(.*)\|\s*$/gm, (_, row: string) =>
            row.split("|").map((cell) => cell.trim()).filter(Boolean).join(", ")
        ) // une ligne de tableau devient « colonne un, colonne deux »
        .replace(/\|/g, ", ")
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/^\s*[-*+]\s+/gm, "")
        .replace(/^\s*\d+\.\s+/gm, "")
        .replace(/[*_~>]+/g, "")
        .replace(/\p{Extended_Pictographic}/gu, "")
        .replace(/\s*\n+\s*/g, ". ")
        .replace(/\s{2,}/g, " ")
        .replace(/\s*\(([^)]*)\)/g, ", $1,") // une parenthèse devient une simple pause
        .replace(/\s*,\s*([.!?])/g, "$1")
        .replace(/,(\s*,)+/g, ",")
        .replace(/([.!?]\s*){2,}/g, "$1")
        .replace(/\s{2,}/g, " ")
        .trim();
}

/** Découpe en morceaux courts : Chrome coupe les lectures trop longues. */
function toChunks(text: string, max = 180): string[] {
    const sentences = text.match(/[^.!?…]+[.!?…]*/g) ?? [];
    const chunks: string[] = [];
    let current = "";
    for (const sentence of sentences) {
        if ((current + sentence).length > max && current) {
            chunks.push(current.trim());
            current = "";
        }
        current += sentence;
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
}

/** Choisit la meilleure voix française disponible (les voix « Natural » ou en ligne sont plus naturelles). */
function pickFrenchVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
    const french = voices.filter((v) => v.lang.toLowerCase().startsWith("fr"));
    return (
        french.find((v) => /natural|online/i.test(v.name) && v.lang.toLowerCase() === "fr-fr") ??
        french.find((v) => v.lang.toLowerCase() === "fr-fr") ??
        french[0]
    );
}

export function useSpeech() {
    const [speakingId, setSpeakingId] = useState<string | null>(null);
    const runRef = useRef(0); // identifie la lecture en cours : ignore les événements d'une lecture annulée
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const urlRef = useRef<string | null>(null);

    const releaseAudio = useCallback(() => {
        audioRef.current?.pause();
        audioRef.current = null;
        if (urlRef.current) {
            URL.revokeObjectURL(urlRef.current);
            urlRef.current = null;
        }
    }, []);

    const stop = useCallback(() => {
        runRef.current += 1;
        releaseAudio();
        if (browserSpeech) window.speechSynthesis.cancel();
        setSpeakingId(null);
    }, [releaseAudio]);

    /** Repli : voix du navigateur (dépend des voix installées sur l'ordinateur). */
    const speakInBrowser = useCallback((id: string, text: string, run: number) => {
        const chunks = toChunks(text);
        if (!browserSpeech || chunks.length === 0) {
            setSpeakingId(null);
            return;
        }
        const synth = window.speechSynthesis;
        const voice = pickFrenchVoice(synth.getVoices());
        setSpeakingId(id);
        chunks.forEach((chunk, index) => {
            const utterance = new SpeechSynthesisUtterance(chunk);
            utterance.lang = "fr-FR";
            if (voice) utterance.voice = voice;
            const finish = () => {
                if (runRef.current === run && index === chunks.length - 1) setSpeakingId(null);
            };
            utterance.onend = finish;
            utterance.onerror = finish;
            synth.speak(utterance);
        });
    }, []);

    const play = useCallback(
        async (id: string, text: string) => {
            if (!text.trim()) return;
            if (browserSpeech) window.speechSynthesis.cancel();
            releaseAudio();
            runRef.current += 1;
            const run = runRef.current;
            setSpeakingId(id);

            try {
                const blob = await fetchSpeech(text);
                if (runRef.current !== run) return; // annulé pendant la génération
                const url = URL.createObjectURL(blob);
                const audio = new Audio(url);
                urlRef.current = url;
                audioRef.current = audio;
                const finish = () => {
                    if (runRef.current !== run) return;
                    releaseAudio();
                    setSpeakingId(null);
                };
                audio.onended = finish;
                audio.onerror = finish;
                await audio.play();
            } catch {
                if (runRef.current !== run) return;
                releaseAudio();
                speakInBrowser(id, text, run); // Piper indisponible : voix du navigateur
            }
        },
        [releaseAudio, speakInBrowser]
    );

    const speak = useCallback(
        (id: string, text: string) => {
            void play(id, text);
        },
        [play]
    );

    // Quitter la page coupe la voix.
    useEffect(() => stop, [stop]);

    return { speakingId, speak, stop };
}
