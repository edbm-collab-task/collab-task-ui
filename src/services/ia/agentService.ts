import axios from "axios";
import type { AxiosRequestConfig } from "axios";
import { API_CONFIG, API_ENDPOINTS } from "@/api/constants";

/** URL du service Python (FastAPI + CrewAI). Surchargeable via VITE_AGENT_URL dans .env. */
const AGENT_URL: string = import.meta.env.VITE_AGENT_URL ?? "http://localhost:8000";

export interface ChatMessage {
    role: "user" | "assistant";
    content: string;
}

export interface PendingAction {
    id: string;
    summary: string;
    /** Suppression, transfert, droits... : l'interface demande une confirmation renforcée. */
    danger?: boolean;
}

interface ChatReply {
    reply: string;
    pending_actions: PendingAction[];
}

/** Instance dédiée : pas d'intercepteurs de l'app, pas de toasts automatiques. */
const agent = axios.create({ baseURL: AGENT_URL, timeout: 120_000 });

/** Même mécanisme que api/axios.ts : renouvelle le token via le cookie refresh. */
async function refreshAccessToken(): Promise<boolean> {
    try {
        const { data } = await axios.post(
            `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
            null,
            { withCredentials: true }
        );
        if (data?.accessToken) {
            localStorage.setItem("accessToken", data.accessToken);
            if (data?.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
            return true;
        }
    } catch {
        /* session expirée : l'utilisateur devra se reconnecter */
    }
    return false;
}

async function post<T>(path: string, body: unknown, config?: AxiosRequestConfig): Promise<T> {
    const send = () =>
        agent.post<T>(path, body, {
            ...config,
            headers: { Authorization: `Bearer ${localStorage.getItem("accessToken") ?? ""}` },
        });

    try {
        return (await send()).data;
    } catch (error) {
        // Token expiré : un seul renouvellement puis nouvel essai.
        if (axios.isAxiosError(error) && error.response?.status === 401 && (await refreshAccessToken())) {
            return (await send()).data;
        }
        throw error;
    }
}

/** voice = true : l'agent répond en phrases courtes, adaptées à une lecture à voix haute. */
export const sendMessage = (message: string, history: ChatMessage[], voice = false) =>
    post<ChatReply>("/chat", { message, history, voice });

/** Audio WAV de la voix française générée par le serveur (Piper). */
export const fetchSpeech = (text: string) => post<Blob>("/voice/speak", { text }, { responseType: "blob" });

export const confirmAction = (actionId: string) =>
    post<{ ok: boolean }>("/chat/confirm", { action_id: actionId });

export const cancelAction = (actionId: string) =>
    post<{ ok: boolean }>("/chat/cancel", { action_id: actionId });

/** Message lisible pour l'utilisateur à partir d'une erreur réseau ou HTTP. */
export function errorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) return "Impossible de joindre l'assistant. Vérifiez que le service IA est démarré.";
        if (error.response.status === 401) return "Votre session a expiré. Veuillez vous reconnecter.";
        const detail = error.response.data?.detail;
        if (typeof detail === "string") return detail;
    }
    return "Une erreur est survenue. Réessayez dans un instant.";
}
