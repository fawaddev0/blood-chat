"use client";

import { useState } from "react";
import ChatPanel from "./ChatPanel";

export default function ClientApp({ initialChats }: { initialChats: any[] }) {
    const [activeId, setActiveId] = useState<string | null>(null);
    const [openedChats, setOpenedChats] = useState<Set<string>>(new Set());

    const handleSelectChat = (id: string) => {
        setActiveId(id);
        setOpenedChats((prev) => {
            const newSet = new Set(prev);
            newSet.add(id);
            return newSet;
        });
    };

    return (
        <div className="flex flex-row h-full w-full">
            {/* Sidebar */}
            <div className="flex flex-col w-72 h-full bg-zinc-50 dark:bg-[#171717] border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto shrink-0">
                <div className="p-4 flex items-center justify-between sticky top-0 bg-zinc-50 dark:bg-[#171717] z-10 border-b border-zinc-200 dark:border-zinc-800">
                    <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                        Chat History
                    </h2>
                </div>

                <div className="flex-1 p-2 space-y-1">
                    {initialChats?.map((chat) => (
                        <button
                            key={chat.id}
                            onClick={() => handleSelectChat(chat.folder_path)}
                            className={`w-full text-left flex flex-col p-3 cursor-pointer rounded-lg transition-colors group ${activeId === chat.folder_path
                                    ? "bg-zinc-200 dark:bg-[#212121]"
                                    : "hover:bg-zinc-200 dark:hover:bg-[#383838]"
                                }`}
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
                        </button>
                    ))}

                    {(!initialChats || initialChats.length === 0) && (
                        <div className="text-sm text-zinc-500 p-4 text-center">
                            No chats found
                        </div>
                    )}
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 flex flex-col overflow-hidden relative">
                {Array.from(openedChats).map((id) => (
                    <div
                        key={id}
                        className={`w-full h-full ${activeId === id ? "flex" : "hidden"}`}
                    >
                        <ChatPanel id={id} isActive={activeId === id} />
                    </div>
                ))}

                {!activeId && (
                    <div className="flex flex-col flex-1 items-center justify-center p-8 h-full bg-white dark:bg-black">
                        <div className="flex flex-col items-center gap-4 text-center max-w-md">
                            <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center rounded-xl mb-4">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth={1.5}
                                    stroke="currentColor"
                                    className="w-8 h-8 text-zinc-400 dark:text-zinc-500"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
                                    />
                                </svg>
                            </div>
                            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                                Welcome to Blood Chat
                            </h1>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                Select a chat from the sidebar to view its details.
                            </p>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
