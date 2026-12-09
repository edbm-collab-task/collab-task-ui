import { Copy, Download, File, FileImage, FileText, MoreHorizontal, Reply, Trash2 } from "lucide-react";
import DOMPurify from "dompurify";
import type { Message, ChatUser } from "@/types/message";
import { API_CONFIG } from "@/api/constants";
import useAuth from "@/hooks/useAuth";
import { formatFileSizeEn } from "@/utils/format";
import { getInitialsFromParts } from "@/utils/avatar";
import { getUserImageUrl } from "@/utils/image";

interface Props {
    message: Message;
    sender: ChatUser;
    replyMessage?: Message;
    onReply: (message: Message) => void;
    onDelete: (messageId: number) => void;
    onCopy: (content: string) => void;
}

const getAttachmentUrl = (url: string): string => {
    if (!url) {
        return "";
    }

    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:") || url.startsWith("data:")) {
        return url;
    }

    const baseUrl = API_CONFIG.BASE_URL?.replace(/\/$/, "");
    const cleanUrl = url.startsWith("/") ? url : `/${url}`;

    return `${baseUrl}${cleanUrl}`;
};


const isImageAttachment = (attachment: Message["attachments"][number]): boolean => {
    return attachment.type?.startsWith("image/") ?? false;
};

const getFileIcon = (type: string) => {
    if (type?.startsWith("image/")) {
        return <FileImage size={22} className="text-accent" />;
    }

    if (type === "application/pdf") {
        return <FileText size={22} className="text-accent" />;
    }

    if (type?.includes("word") || type?.includes("document")) {
        return <FileText size={22} className="text-primary" />;
    }

    return <File size={22} className="text-gray-500" />;
};

const MessageItem = ({ message, sender, replyMessage, onReply, onDelete, onCopy }: Props) => {
    const { user } = useAuth();

    const isMine =
        Boolean(user?.email) &&
        Boolean(sender?.email) &&
        user?.email?.trim().toLowerCase() === sender.email.trim().toLowerCase();

    const fullName = `${sender.firstname ?? ""} ${sender.lastname ?? ""}`.trim();

    const initials = getInitialsFromParts(sender.firstname, sender.lastname);

    const imageUrl = getUserImageUrl(sender.id, sender.avatar);

    const messageTime = new Date(message.createdAt).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    const handleCopy = () => {
        if (message.content) {
            onCopy(message.content);
        }
    };

    const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
        event.currentTarget.style.display = "none";

        const fallback = event.currentTarget.nextElementSibling;

        if (fallback instanceof HTMLElement) {
            fallback.style.display = "flex";
        }
    };

    const handleDownload = (attachment: Message["attachments"][number]) => {
        const url = getAttachmentUrl(attachment.url);

        if (!url) {
            return;
        }

        const link = document.createElement("a");

        link.href = url;
        link.download = attachment.name;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const avatar = (
        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full">
            {imageUrl ? (
                <>
                    <img src={imageUrl} alt={fullName || "Utilisateur"} className="h-full w-full object-cover" onError={handleImageError} />

                    <div className="hidden h-full w-full items-center justify-center bg-secondary/70 text-xs font-semibold text-primary">
                        {initials || "U"}
                    </div>
                </>
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-secondary/70 text-xs font-semibold text-primary">
                    {initials || "U"}
                </div>
            )}
        </div>
    );

    const attachments = message.attachments ?? [];

    const renderAttachments = (mine: boolean) => {
        if (message.deleted || attachments.length === 0) {
            return null;
        }

        return (
            <div className={`mt-2 flex max-w-full flex-col gap-2 ${mine ? "items-end" : "items-start"}`}>
                {attachments.map((attachment) => {
                    const url = getAttachmentUrl(attachment.url);

                    if (isImageAttachment(attachment)) {
                        return (
                            <div key={attachment.id ?? `${attachment.name}-${attachment.url}`} className="overflow-hidden max-w-full rounded-xl border border-black/10 bg-bg dark:border-slate-600 dark:bg-slate-800">
                                <a href={url} target="_blank" rel="noopener noreferrer" title={attachment.name} className="flex">
                                    <img
                                        src={url}
                                        alt={attachment.name}
                                        className="max-h-80 max-w-[260px] cursor-pointer object-contain transition hover:opacity-90 sm:max-w-[320px]"
                                        onError={(event) => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />
                                </a>

                                <div className="flex items-center justify-between gap-3 border-t border-secondary/40 px-3 py-2 dark:border-slate-700">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-medium text-gray-700 dark:text-slate-200">
                                            {attachment.name}
                                        </p>

                                        <p className="text-[10px] text-gray-400 dark:text-slate-400">
                                            {formatFileSizeEn(attachment.size)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleDownload(attachment)}
className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-secondary/60 hover:text-primary"
                        title="Télécharger"
                    >
                        <Download size={15} />
                                    </button>
                                </div>
                            </div>
                        );
                    }

                    return (
                        <div
                            key={attachment.id ?? `${attachment.name}-${attachment.url}`}
                            className={`flex w-[280px] max-w-full items-center gap-3 rounded-xl border px-3 py-3 ${mine ? "border-white/25 bg-primary/30" : "border-gray-200 bg-white dark:border-slate-600 dark:bg-slate-800"}`}
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                                {getFileIcon(attachment.type)}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className={`truncate text-sm font-medium ${mine ? "text-white" : "text-gray-800 dark:text-slate-100"}`} title={attachment.name}>
                                    {attachment.name}
                                </p>

                                <p className={`mt-0.5 text-[11px] ${mine ? "text-secondary" : "text-gray-400 dark:text-slate-400"}`}>
                                    {formatFileSizeEn(attachment.size)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => handleDownload(attachment)}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${mine ? "text-white hover:bg-white/10" : "text-gray-500 hover:bg-secondary/60 hover:text-primary"}`}
                                title="Télécharger"
                            >
                                <Download size={17} />
                            </button>
                        </div>
                    );
                })}
            </div>
        );
    };

    const renderMessageContent = (mine: boolean) => {
        if (message.deleted) {
            return (
                <p className="whitespace-pre-wrap break-words text-sm italic opacity-70">
                    Ce message a été supprimé.
                </p>
            );
        }

        const sanitizedContent = DOMPurify.sanitize(message.content || "", {
            ALLOWED_TAGS: ["b", "strong", "i", "em", "u", "ul", "ol", "li", "a", "br"],
            ALLOWED_ATTR: ["href", "target", "rel"],
        });

        return (
            <>
                {message.content && (
                    <div
                        className="break-words text-sm [&_a]:text-accent [&_a]:underline [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc"
                        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                    />
                )}

                {renderAttachments(mine)}
            </>
        );
    };

    return (
        <div className={`group mb-4 flex w-full ${isMine ? "justify-end" : "justify-start"}`}>
            {!isMine && (
                <div className="flex max-w-[85%] items-end gap-2 sm:max-w-[75%]">
                    {avatar}

                    <div className="flex min-w-0 flex-col items-start">
                        <p className="mb-1.5 px-2 text-xs font-medium text-primary/60 dark:text-slate-400">
                            {fullName || "Utilisateur"}
                        </p>

                        {replyMessage && (
                            <div className="mb-1 max-w-[220px] rounded-lg border-l-2 border-accent bg-secondary/40 px-3 py-2 text-left text-xs text-primary/60 dark:bg-slate-800 dark:text-slate-300 sm:max-w-[300px]">
                                <p className="font-medium text-primary dark:text-slate-100">
                                    Réponse
                                </p>

                                <p className="mt-0.5 truncate">
                                    {replyMessage.deleted ? (
                                        <span className="italic text-gray-400">
                                            Message supprimé
                                        </span>
                                    ) : (
                                        replyMessage.content ||
                                        "Pièce jointe"
                                    )}
                                </p>
                            </div>
                        )}

                        <div className="w-fit max-w-full rounded-2xl rounded-bl-md bg-bg px-4 py-2.5 text-gray-800 ring-1 ring-black/5 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
                            {renderMessageContent(false)}

                            <div className="mt-1 text-left text-[10px] text-primary/40 dark:text-slate-400">
                                {messageTime}
                            </div>
                        </div>

                        {!message.deleted && (
                            <MessageActions
                                message={message}
                                isMine={false}
                                onReply={onReply}
                                onDelete={onDelete}
                                onCopy={handleCopy}
                            />
                        )}
                    </div>
                </div>
            )}

            {isMine && (
                <div className="flex max-w-[85%] flex-col items-end sm:max-w-[75%]">
                    {replyMessage && (
                        <div className="mb-1 max-w-[220px] rounded-lg border-r-2 border-accent bg-secondary/40 px-3 py-2 text-right text-xs text-primary/60 dark:bg-slate-800 dark:text-slate-300 sm:max-w-[300px]">
                            <p className="font-medium text-primary dark:text-slate-100">
                                Réponse
                            </p>

                            <p className="mt-0.5 truncate">
                                {replyMessage.content || "Pièce jointe"}
                            </p>
                        </div>
                    )}

                    <div className="w-fit max-w-full rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-white shadow-sm">
                        {renderMessageContent(true)}

                        <div className="mt-1 text-right text-[10px] text-secondary">
                            {messageTime}
                        </div>
                    </div>

                    {!message.deleted && (
                        <MessageActions
                            message={message}
                            isMine={true}
                            onReply={onReply}
                            onDelete={onDelete}
                            onCopy={handleCopy}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

interface MessageActionsProps {
    message: Message;
    isMine: boolean;
    onReply: (message: Message) => void;
    onDelete: (messageId: number) => void;
    onCopy: () => void;
}

const MessageActions = ({ message, isMine, onReply, onDelete, onCopy }: MessageActionsProps) => {
    return (
        <div className={`mt-1 flex items-center gap-1 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 ${isMine ? "justify-end" : "justify-start"}`}>
            <button
                type="button"
                onClick={() => onReply(message)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-secondary/60 hover:text-primary"
                title="Répondre"
            >
                <Reply size={14} />
            </button>

            {message.content && (
                <button
                    type="button"
                    onClick={onCopy}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-secondary/60 hover:text-primary"
                    title="Copier"
                >
                    <Copy size={14} />
                </button>
            )}

            {isMine && (
                <button
                    type="button"
                    onClick={() => onDelete(message.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-accent/10 hover:text-accent"
                    title="Supprimer"
                >
                    <Trash2 size={14} />
                </button>
            )}

            <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-secondary/60 hover:text-primary"
                title="Plus"
            >
                <MoreHorizontal size={14} />
            </button>
        </div>
    );
};

export default MessageItem;