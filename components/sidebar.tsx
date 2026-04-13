import Link from "next/link";
import { supabase } from "@/lib/supabase";

// Prevent caching to always get fresh chats
export const dynamic = "force-dynamic";

export default async function Sidebar() {
    const { data: chats, error } = await supabase
        .from("blood-chats")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error fetching chats:", error);
    }

    return (
        <div className="flex flex-col w-72 h-full bg-zinc-50 dark:bg-[#171717] border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto">
            <div className="p-4 flex items-center justify-between sticky top-0 bg-zinc-50 dark:bg-[#171717] z-10 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    Chat History
                </h2>
                <Link
                    href="/"
                    className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                    title="New Chat"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="w-5 h-5"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16.5 3.75V16.5L12 14.25 7.5 16.5V3.75m9 0H18A2.25 2.25 0 0120.25 6v12A2.25 2.25 0 0118 20.25H6A2.25 2.25 0 013.75 18V6A2.25 2.25 0 016 3.75h1.5m9 0h-9"
                        />
                    </svg>
                </Link>
            </div>

            <div className="flex-1 p-2 space-y-1">
                {chats?.map((chat) => (
                    <Link
                        key={chat.id}
                        href={`/chat/${chat.folder_path}`}
                        className="flex flex-col p-3 rounded-lg hover:bg-zinc-200 dark:hover:bg-[#212121] transition-colors group"
                    >
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {chat.title || "Untitled Chat"}
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                            {new Date(chat.created_at).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                            })}
                        </span>
                    </Link>
                ))}

                {(!chats || chats.length === 0) && (
                    <div className="text-sm text-zinc-500 p-4 text-center">
                        No chats found
                    </div>
                )}
            </div>
        </div>
    );
}
