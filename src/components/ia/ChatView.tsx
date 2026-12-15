import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, Check, LoaderCircle, Sparkles, Square, TriangleAlert, Volume2, VolumeX, X } from "lucide-react";
import { speechSupported, toSpeakable, useSpeech } from "@/hooks/useSpeech";
import { cancelAction, confirmAction, errorMessage, sendMessage } from "@/services/ia/agentService";
import type { ChatMessage, PendingAction } from "@/services/ia/agentService";

type ActionStatus = "waiting" | "busy" | "confirmed" | "cancelled";

interface UiAction extends PendingAction {
    status: ActionStatus;
}

interface UiMessage extends ChatMessage {
    id: string;
    error?: boolean;
    actions?: UiAction[];
}

const SUGGESTIONS = [
    "Liste mes projets",
    "Donne-moi mes statistiques générales",
    "Quelles sont les priorités disponibles ?",
    "Crée un projet",
];

/** Mise en forme des réponses de l'agent (gras, listes, tableaux...). Le HTML brut est ignoré par défaut. */
const markdown: Components = {
    p: ({ children }) => <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>,
    ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-6">{children}</ul>,
    ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-6">{children}</ol>,
    h1: ({ children }) => <h3 className="mb-2 mt-4 text-lg font-bold">{children}</h3>,
    h2: ({ children }) => <h3 className="mb-2 mt-4 text-lg font-bold">{children}</h3>,
    h3: ({ children }) => <h4 className="mb-2 mt-3 font-bold">{children}</h4>,
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    a: ({ href, children }) => (
        <a href={href} target="_blank" rel="noreferrer" className="text-accent underline">
            {children}
        </a>
    ),
    pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-xl bg-bg p-3 text-sm">{children}</pre>,
    code: ({ children }) => <code className="rounded bg-bg px-1 py-0.5 text-[0.9em]">{children}</code>,
    table: ({ children }) => (
        <div className="my-3 overflow-x-auto rounded-xl border border-primary/15">
            <table className="w-full text-sm">{children}</table>
        </div>
    ),
    th: ({ children }) => (
        <th className="whitespace-nowrap bg-secondary/50 px-3 py-2 text-left font-semibold">{children}</th>
    ),
    td: ({ children }) => <td className="border-t border-primary/10 px-3 py-2">{children}</td>,
};

/** Filet de sécurité : si l'agent renvoie du JSON brut, on l'affiche indenté plutôt qu'en vrac. */
function prettify(reply: string): string {
    const text = reply.trim();
    if (text.startsWith("{") || text.startsWith("[")) {
        try {
            return "```json\n" + JSON.stringify(JSON.parse(text), null, 2) + "\n```";
        } catch {
            /* ce n'est pas du JSON : texte normal */
        }
    }
    return reply;
}

function Avatar() {
    return (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white">
            <Sparkles size={16} />
        </div>
    );
}

function ActionCard({
    action,
    onDecide,
}: {
    action: UiAction;
    onDecide: (accept: boolean) => void;
}) {
    const done = action.status === "confirmed" || action.status === "cancelled";

    return (
        <div
            className={`mt-3 rounded-2xl border p-4 shadow-sm ${
                action.danger ? "border-red-300 bg-red-50" : "border-primary/20 bg-white"
            }`}
        >
            <p
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${
                    action.danger ? "text-red-600" : "text-accent"
                }`}
            >
                {action.danger && <TriangleAlert size={14} />}
                {action.danger ? "Action sensible : à confirmer avec attention" : "Action en attente"}
            </p>
            <p className="mt-1 text-sm">{action.summary}</p>

            {done ? (
                <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-primary">
                    {action.status === "confirmed" ? <Check size={16} /> : <X size={16} />}
                    {action.status === "confirmed" ? "Action exécutée" : "Action annulée"}
                </p>
            ) : (
                <div className="mt-3 flex gap-2">
                    <button
                        type="button"
                        disabled={action.status === "busy"}
                        onClick={() => onDecide(true)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
                            action.danger ? "bg-red-600 hover:bg-red-700" : "bg-primary hover:bg-accent"
                        }`}
                    >
                        {action.status === "busy" ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
                        Confirmer
                    </button>
                    <button
                        type="button"
                        disabled={action.status === "busy"}
                        onClick={() => onDecide(false)}
                        className="rounded-xl border border-primary/30 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-secondary disabled:opacity-60"
                    >
                        Annuler
                    </button>
                </div>
            )}
        </div>
    );
}

function TypingDots() {
    return (
        <div className="flex gap-3">
            <Avatar />
            <div className="flex items-center gap-1.5 pt-3">
                {[0, 150, 300].map((delay) => (
                    <span
                        key={delay}
                        className="h-2 w-2 animate-bounce rounded-full bg-primary/50"
                        style={{ animationDelay: `${delay}ms` }}
                    />
                ))}
            </div>
        </div>
    );
}

export default function ChatView({ firstname }: { firstname: string }) {
    const [messages, setMessages] = useState<UiMessage[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading]);

    const { speakingId, speak, stop } = useSpeech();
    const [voiceOn, setVoiceOn] = useState(() => {
        try {
            return localStorage.getItem("ia-voice") === "1";
        } catch {
            return false;
        }
    });

    function toggleVoice() {
        const next = !voiceOn;
        setVoiceOn(next);
        if (!next) stop();
        try {
            localStorage.setItem("ia-voice", next ? "1" : "0");
        } catch {
            /* stockage indisponible : le réglage ne sera pas mémorisé */
        }
    }

    const addMessage = (message: Omit<UiMessage, "id">) => {
        const id = crypto.randomUUID();
        setMessages((prev) => [...prev, { ...message, id }]);
        return id;
    };

    const setActionStatus = (messageId: string, actionId: string, status: ActionStatus) =>
        setMessages((prev) =>
            prev.map((m) =>
                m.id !== messageId
                    ? m
                    : { ...m, actions: m.actions?.map((a) => (a.id === actionId ? { ...a, status } : a)) }
            )
        );

    async function send(text: string) {
        const content = text.trim();
        if (!content || loading) return;
        stop(); // une nouvelle demande coupe la lecture en cours

        // L'historique ne contient ni les erreurs ni le message en cours d'envoi.
        const history: ChatMessage[] = messages
            .filter((m) => !m.error)
            .map(({ role, content: c }) => ({ role, content: c }));

        addMessage({ role: "user", content });
        setInput("");
        if (textareaRef.current) textareaRef.current.style.height = "auto";
        setLoading(true);

        try {
            const res = await sendMessage(content, history, voiceOn);
            const id = addMessage({
                role: "assistant",
                content: prettify(res.reply),
                actions: res.pending_actions.map((a) => ({ ...a, status: "waiting" as const })),
            });
            if (voiceOn) speak(id, toSpeakable(res.reply));
        } catch (error) {
            addMessage({ role: "assistant", content: errorMessage(error), error: true });
        } finally {
            setLoading(false);
        }
    }

    async function decide(messageId: string, action: UiAction, accept: boolean) {
        setActionStatus(messageId, action.id, "busy");
        try {
            if (accept) {
                await confirmAction(action.id);
                setActionStatus(messageId, action.id, "confirmed");
                addMessage({ role: "assistant", content: `✅ Action exécutée : ${action.summary}` });
            } else {
                await cancelAction(action.id);
                setActionStatus(messageId, action.id, "cancelled");
            }
        } catch (error) {
            setActionStatus(messageId, action.id, "waiting");
            addMessage({ role: "assistant", content: errorMessage(error), error: true });
        }
    }

    function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void send(input);
        }
    }

    return (
        <div className="flex h-full flex-col">
            <div className="flex-1 overflow-y-auto">
                <div className="mx-auto w-full max-w-3xl px-4 py-8">
                    {messages.length === 0 && !loading ? (
                        <div className="flex flex-col items-center pt-[12vh] text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white">
                                <Sparkles size={28} />
                            </div>
                            <h2 className="mt-6 text-3xl font-bold text-primary">Bonjour {firstname}</h2>
                            <p className="mt-2 text-gray-500">Comment puis-je vous aider aujourd'hui ?</p>
                            <div className="mt-8 flex flex-wrap justify-center gap-2">
                                {SUGGESTIONS.map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => void send(s)}
                                        className="rounded-full border border-primary/20 bg-white px-4 py-2 text-sm text-primary transition hover:border-accent hover:bg-secondary"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {messages.map((m) =>
                                m.role === "user" ? (
                                    <div key={m.id} className="flex justify-end">
                                        <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl bg-secondary/70 px-5 py-3">
                                            {m.content}
                                        </div>
                                    </div>
                                ) : (
                                    <div key={m.id} className="flex gap-3">
                                        <Avatar />
                                        <div className={`min-w-0 flex-1 pt-1 ${m.error ? "text-red-600" : ""}`}>
                                            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdown}>
                                                {m.content}
                                            </ReactMarkdown>
                                            {speechSupported && !m.error && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        speakingId === m.id ? stop() : speak(m.id, toSpeakable(m.content))
                                                    }
                                                    className="mt-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-500 transition hover:bg-secondary hover:text-primary"
                                                >
                                                    {speakingId === m.id ? <Square size={13} /> : <Volume2 size={14} />}
                                                    {speakingId === m.id ? "Arrêter" : "Écouter"}
                                                </button>
                                            )}
                                            {m.actions?.map((a) => (
                                                <ActionCard
                                                    key={a.id}
                                                    action={a}
                                                    onDecide={(accept) => void decide(m.id, a, accept)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )
                            )}
                            {loading && <TypingDots />}
                        </div>
                    )}
                    <div ref={bottomRef} />
                </div>
            </div>

            <div className="px-4 pb-4">
                <div className="mx-auto w-full max-w-3xl">
                    <div className="flex items-end gap-2 rounded-3xl border border-primary/20 bg-white p-2 shadow-md focus-within:border-accent">
                        <textarea
                            ref={textareaRef}
                            value={input}
                            rows={1}
                            placeholder="Écrivez votre demande..."
                            onKeyDown={onKeyDown}
                            onChange={(e) => {
                                setInput(e.target.value);
                                e.target.style.height = "auto";
                                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
                            }}
                            className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 outline-none"
                        />
                        {speechSupported && (
                            <button
                                type="button"
                                onClick={toggleVoice}
                                aria-label={voiceOn ? "Désactiver la réponse vocale" : "Activer la réponse vocale"}
                                title={voiceOn ? "Réponse vocale activée" : "Réponse vocale désactivée"}
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
                                    voiceOn ? "bg-secondary text-primary" : "text-gray-400 hover:bg-secondary hover:text-primary"
                                }`}
                            >
                                {voiceOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
                            </button>
                        )}
                        <button
                            type="button"
                            aria-label="Envoyer"
                            disabled={loading || !input.trim()}
                            onClick={() => void send(input)}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ArrowUp size={20} />
                        </button>
                    </div>
                    <p className="mt-2 text-center text-xs text-gray-400">
                        L'assistant peut se tromper. Vérifiez les informations importantes.
                    </p>
                </div>
            </div>
        </div>
    );
}
