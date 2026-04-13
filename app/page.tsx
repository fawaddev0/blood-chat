import { supabase } from "@/lib/supabase";
import ClientApp from "@/components/ClientApp";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { data: chats, error } = await supabase
    .from("blood-chats")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching chats:", error);
  }

  return <ClientApp initialChats={chats || []} />;
}
