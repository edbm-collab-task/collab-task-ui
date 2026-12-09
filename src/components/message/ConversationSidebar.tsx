import { useMemo, useState } from "react";
import {
    Archive,
    Inbox,
    MessageSquarePlus,
    Paperclip,
    Pin,
    Search,
    Users,
} from "lucide-react";
import DOMPurify from "dompurify";

import type { Conversation, ChatUser, Message } from "@/types/message";
import { getInitialsFromName } from "@/utils/avatar";
import { getUserImageUrl } from "@/utils/image";

/**
 * Convertit le contenu HTML d'un message en texte brut pour l'aperçu.
 */
const toPlainText = (html: string): string => {
    const withSpaces = html.replace(/<br\s*\/?>/gi, " ");

    const body = DOMPurify.sanitize(withSpaces, {
        ALLOWED_TAGS: [],
        ALLOWED_ATTR: [],
        RETURN_DOM: true,
    });

    return (body.textContent ?? "").trim();
};


interface Props {
    conversations: Conversation[];
    users: ChatUser[];
    currentUserId: number;
    selectedId: number | null;
    onSelect: (conversation: Conversation) => void;
    onNewConversation: () => void;
    onCreateGroup: () => void;
}

const ConversationSidebar = ({
    conversations,
    users,
    currentUserId,
    selectedId,
    onSelect,
    onNewConversation,
    onCreateGroup,
}: Props) => {
    const [search, setSearch] = useState("");
    const [showArchived, setShowArchived] = useState(false);

    const filtered = useMemo(() => {
        const value = search.trim().toLowerCase();

        return conversations.filter((conversation) => {
            const user =
                conversation.type === "private"
                    ? users.find(
                          (item) =>
                              conversation.memberIds.includes(item.id) &&
                              item.id !== currentUserId
                      )
                    : undefined;

            const displayName =
                conversation.type === "group"
                    ? conversation.name || "Groupe"
                    : user
                      ? `${user.firstname} ${user.lastname}`
                      : conversation.name || "Conversation";

            return (
                conversation.archived === showArchived &&
                (!value || displayName.toLowerCase().includes(value))
            );
        });
    }, [
        conversations,
        users,
        currentUserId,
        search,
        showArchived,
    ]);

    const privateUser = (
        conversation: Conversation
    ): ChatUser | undefined => {
        if (conversation.type !== "private") {
            return undefined;
        }

        return users.find(
            (user) =>
                conversation.memberIds.includes(user.id) &&
                user.id !== currentUserId
        );
    };

    const handleImageError = (
        event: React.SyntheticEvent<HTMLImageElement>
    ) => {
        event.currentTarget.style.display = "none";

        const fallback = event.currentTarget.nextElementSibling;

        if (fallback instanceof HTMLElement) {
            fallback.style.display = "flex";
        }
    };

    /**
         * Aperçu en texte brut : aucun HTML n'est injecté dans le DOM.
     */
        const renderLastMessage = (message: Message | null | undefined) => {
            if (!message) {
                return (
                    <span className="text-xs text-gray-400 dark:text-slate-400">
                        Commencez à discuter...
                    </span>
                );
            }
    
            if (message.deleted) {
                return (
                    <span className="text-xs italic text-gray-400 dark:text-slate-400">
                        Message supprimé
                    </span>
                );
            }
    
            if (
                !message.content &&
                message.attachments &&
                message.attachments.length > 0
            ) {
                return (
                    <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-slate-300">
                        <Paperclip size={12} className="shrink-0" />
                        Pièce jointe
                    </span>
                );
            }
    
            if (!message.content) {
                return null;
            }
    
            return (
                <span className="truncate text-xs text-gray-500 dark:text-slate-300">
                    {toPlainText(message.content)}
                </span>
            );
        };

    return (
        <aside className="flex h-full w-full shrink-0 flex-col border-r border-secondary/60 bg-bg dark:border-slate-700 dark:bg-slate-900 md:w-[300px] lg:w-[320px]">
            {/* Header */}
            <div className="flex h-[72px] items-center justify-between border-b border-secondary/60 px-3 dark:border-slate-700 sm:px-4">
                <div>
                    <h1 className="text-lg font-semibold text-primary dark:text-slate-100">
                        Messages
                    </h1>

                    <p className="text-xs text-primary/50 dark:text-slate-400">
                        {conversations.length} conversations
                    </p>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={onNewConversation}
                        title="Nouvelle conversation"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-primary/60 transition-colors hover:bg-secondary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                        <MessageSquarePlus size={18} />
                    </button>

                    <button
                        type="button"
                        onClick={onCreateGroup}
                        title="Créer un groupe"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-primary/60 transition-colors hover:bg-secondary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                        <Users size={18} />
                    </button>
                </div>
            </div>

            {/* Recherche */}
            <div className="p-3">
                <div className="flex h-10 items-center gap-2 rounded-xl border border-secondary/60 bg-white px-3 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 dark:border-slate-600 dark:bg-slate-800">
                    <Search
                        size={17}
                        className="text-primary/40 dark:text-slate-400"
                    />

                    <input
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Rechercher..."
                        className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-gray-400 dark:text-slate-100 dark:placeholder:text-slate-400"
                    />
                </div>

                <div className="mt-2 flex gap-1">
                    <button
                        type="button"
                        onClick={() => setShowArchived(false)}
                        className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                            !showArchived
                                ? "bg-secondary text-primary dark:bg-sky-800 dark:text-white"
                                : "text-primary/60 hover:bg-secondary/50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        }`}
                    >
                        Discussions
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowArchived(true)}
                        className={`flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                            showArchived
                                ? "bg-secondary text-primary dark:bg-sky-800 dark:text-white"
                                : "text-primary/60 hover:bg-secondary/50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        }`}
                    >
                        <Archive size={13} />
                        Archivées
                    </button>
                </div>
            </div>

            {/* Conversations */}
            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
                {filtered.length === 0 ? (
                    <div className="px-4 py-14 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary dark:bg-slate-800 dark:text-sky-300">
                            <Inbox size={22} />
                        </div>

                        <p className="mt-3 text-sm font-medium text-primary dark:text-slate-200">
                            Aucune conversation
                        </p>

                        <button
                            type="button"
                            onClick={onNewConversation}
                            className="mt-2 text-xs font-medium text-accent transition-colors hover:text-primary hover:underline dark:text-pink-300 dark:hover:text-white"
                        >
                            Commencer une discussion
                        </button>
                    </div>
                ) : (
                    filtered.map((conversation) => {
                        const user = privateUser(conversation);
                        const active =
                            selectedId === conversation.id;

                        const displayName =
                            conversation.type === "group"
                                ? conversation.name || "Groupe"
                                : user
                                  ? `${user.firstname} ${user.lastname}`
                                  : conversation.name ||
                                    "Conversation";

                        const imageUrl =
                            conversation.type === "private" &&
                            user
                                ? getUserImageUrl(
                                      user.id,
                                      user.avatar
                                  )
                                : null;

                        const last = conversation.lastMessage;

                        const lastMessageTime = last
                            ? new Date(
                                  last.createdAt
                              ).toLocaleTimeString("fr-FR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                              })
                            : "";

                        return (
                            <button
                                key={conversation.id}
                                type="button"
                                onClick={() =>
                                    onSelect(conversation)
                                }
                                className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                                    active
                                        ? "bg-secondary dark:bg-slate-700"
                                        : "hover:bg-secondary/50 dark:hover:bg-slate-800"
                                }`}
                            >
                                {/* Avatar */}
                                <div className="relative shrink-0">
                                    <div className="h-11 w-11 overflow-hidden rounded-full">
                                        {imageUrl ? (
                                            <>
                                                <img
                                                    src={imageUrl}
                                                    alt={displayName}
                                                    className="h-full w-full object-cover"
                                                    onError={
                                                        handleImageError
                                                    }
                                                />

                                                <div
                                                    className={`hidden h-full w-full items-center justify-center text-sm font-semibold ${
                                                        active
                                                            ? "bg-primary/15 text-primary dark:bg-sky-900 dark:text-sky-100"
                                                            : "bg-secondary/70 text-primary dark:bg-slate-700 dark:text-slate-100"
                                                    }`}
                                                >
                                                    {conversation.type ===
                                                    "group"
                                                        ? "G"
                                                        : getInitialsFromName(
                                                              displayName
                                                          )}
                                                </div>
                                            </>
                                        ) : (
                                            <div
                                                className={`flex h-full w-full items-center justify-center text-sm font-semibold ${
                                                    active
                                                        ? "bg-primary/15 text-primary dark:bg-sky-900 dark:text-sky-100"
                                                        : "bg-secondary/70 text-primary dark:bg-slate-700 dark:text-slate-100"
                                                }`}
                                            >
                                                {conversation.type ===
                                                "group"
                                                    ? "G"
                                                    : getInitialsFromName(
                                                          displayName
                                                      )}
                                            </div>
                                        )}
                                    </div>

                                    {conversation.type ===
                                        "private" &&
                                        user?.online && (
                                            <span                                             className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-slate-900" />
                                        )}
                                </div>

                                {/* Informations */}
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <p className="truncate text-sm font-semibold text-primary dark:text-slate-100">
                                            {displayName}
                                        </p>

                                        {conversation.pinned && (
                                            <Pin
                                                size={12}
                                                className="shrink-0 text-accent"
                                            />
                                        )}
                                    </div>

                                    <div className="mt-1 flex items-center justify-between gap-2">
                                        {/* DERNIER MESSAGE AVEC FORMATAGE */}
                                        <div className="min-w-0 flex-1 truncate">
                                            {renderLastMessage(last)}
                                        </div>

                                        <span className="shrink-0 text-[10px] text-primary/40 dark:text-slate-400">
                                            {lastMessageTime}
                                        </span>
                                    </div>
                                </div>

                                {/* Messages non lus */}
                                {conversation.unreadCount > 0 && (
                                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                                        {
                                            conversation.unreadCount
                                        }
                                    </span>
                                )}
                            </button>
                        );
                    })
                )}
            </div>
        </aside>
    );
};

export default ConversationSidebar;
