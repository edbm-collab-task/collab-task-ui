import { ChevronLeft, MoreVertical, Search, UserPlus, Users } from "lucide-react";
import type { Conversation, ChatUser } from "@/types/message";
import { getInitialsFromChatUser } from "@/utils/avatar";
import { getInitialsFromName } from "@/utils/avatar";
import { getUserImageUrl } from "@/utils/image";

interface Props {
    conversation: Conversation;
    users: ChatUser[];
    currentUserId: number;
    onSearch: () => void;
    onMembers: () => void;
    onMenu: () => void;
    onBack: () => void;
}

const ChatHeader = ({ conversation, users, currentUserId, onSearch, onMembers, onMenu, onBack }: Props) => {
    const user = conversation.type === "private" ? users.find((item) => conversation.memberIds.includes(item.id) && item.id !== currentUserId) : undefined;

    const name = conversation.type === "group" ? conversation.name || "Groupe" : user ? `${user.firstname} ${user.lastname}` : "Conversation";

    const initials = user ? getInitialsFromChatUser(user) : getInitialsFromName(name);

    const imageUrl = conversation.type === "private" && user ? getUserImageUrl(user.id, user.avatar) : null;

    const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
        event.currentTarget.style.display = "none";
        const fallback = event.currentTarget.nextElementSibling;
        if (fallback instanceof HTMLElement) fallback.style.display = "flex";
    };

    const isOnline = conversation.type === "private" && user?.online === true;

    return (
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-secondary/60 bg-white px-4 dark:border-slate-700 dark:bg-slate-900 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
                {/* Retour à la liste des discussions : visible uniquement en dessous de md */}
                <button type="button" onClick={onBack} title="Retour aux discussions" className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-primary/60 transition-colors hover:bg-secondary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white md:hidden">
                    <ChevronLeft size={20} />
                </button>

                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
                    {imageUrl ? <img src={imageUrl} alt={name} className="h-full w-full object-cover" onError={handleImageError} /> : null}
                    <div className={`h-full w-full items-center justify-center bg-secondary/70 text-sm font-semibold text-primary dark:bg-slate-700 dark:text-slate-100 ${imageUrl ? "hidden" : "flex"}`}>{initials || "U"}</div>
                </div>

                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-primary dark:text-slate-100">{name}</p>

                    {conversation.type === "group" ? (
                        <button type="button" onClick={onMembers} className="flex items-center gap-1 text-xs text-primary/60 transition-colors hover:text-primary dark:text-slate-300 dark:hover:text-white">
                            <Users size={13} />
                            {conversation.memberIds.length} membres
                        </button>
                    ) : (
                        <div className="flex items-center gap-1.5 text-xs text-primary/60 dark:text-slate-300">
                            <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-green-500" : "bg-primary/20 dark:bg-slate-500"}`} />
                            {isOnline ? "En ligne" : "Hors ligne"}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-1">
                {conversation.type === "group" && (
                    <button type="button" onClick={onMembers} title="Membres" className="flex h-9 w-9 items-center justify-center rounded-xl text-primary/60 transition-colors hover:bg-secondary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white">
                        <UserPlus size={18} />
                    </button>
                )}

                <button type="button" onClick={onSearch} title="Rechercher" className="flex h-9 w-9 items-center justify-center rounded-xl text-primary/60 transition-colors hover:bg-secondary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white">
                    <Search size={18} />
                </button>

                <button type="button" onClick={onMenu} title="Plus" className="flex h-9 w-9 items-center justify-center rounded-xl text-primary/60 transition-colors hover:bg-secondary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white">
                    <MoreVertical size={18} />
                </button>
            </div>
        </header>
    );
};

export default ChatHeader;