import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { supabase, BUCKET_NAME } from "@/lib/supabase";

const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// Guess MIME type from file name
function getMimeType(fileName: string): string {
    const ext = fileName.split(".").pop()?.toLowerCase() || "";
    const mimeMap: Record<string, string> = {
        pdf: "application/pdf",
        csv: "text/csv",
        txt: "text/plain",
        json: "application/json",
        xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        xls: "application/vnd.ms-excel",
        doc: "application/msword",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        html: "text/html",
        md: "text/markdown",
        xml: "application/xml",
    };
    return mimeMap[ext] || "application/octet-stream";
}

// POST /api/chat/init — Upload files to Gemini on page load
export async function POST(request: NextRequest) {
    try {
        const { id } = (await request.json()) as { id: string };

        if (!id) {
            return NextResponse.json({ error: "Missing folder id" }, { status: 400 });
        }

        // List files in Supabase folder
        const { data: fileList, error: listError } = await supabase.storage
            .from(BUCKET_NAME)
            .list(id);

        if (listError) {
            throw new Error(`Failed to list files: ${listError.message}`);
        }

        if (!fileList || fileList.length === 0) {
            return NextResponse.json({ files: [], agents: [] });
        }

        const filtered = fileList.filter((f) => f.name !== ".emptyFolderPlaceholder");

        // Download from Supabase and upload to Gemini in parallel
        const results = await Promise.all(
            filtered.map(async (file) => {
                const { data, error: downloadError } = await supabase.storage
                    .from(BUCKET_NAME)
                    .download(`${id}/${file.name}`);

                if (downloadError || !data) {
                    console.error(`Error downloading ${file.name}:`, downloadError);
                    return null;
                }

                try {
                    const uploaded = await genai.files.upload({
                        file: data,
                        config: {
                            mimeType: getMimeType(file.name),
                            displayName: file.name,
                        },
                    });
                    console.log(`Uploaded to Gemini: ${file.name} -> ${uploaded.name}`);
                    return {
                        name: file.name,
                        uri: uploaded.uri!,
                        mimeType: uploaded.mimeType!,
                    };
                } catch (uploadErr) {
                    console.error(`Error uploading ${file.name} to Gemini:`, uploadErr);
                    return null;
                }
            })
        );

        const uploadedFiles = results.filter((f) => f !== null);

        // Detect agents
        const agentNames = new Set<string>();
        for (const f of uploadedFiles) {
            const dataMatch = f.name.match(/^Data \(([^)]+)\)/);
            const reportMatch = f.name.match(/^Report - (.+?)(?:\.[^.]+)?$/);
            if (dataMatch) agentNames.add(dataMatch[1]);
            if (reportMatch) agentNames.add(reportMatch[1]);
        }

        return NextResponse.json({
            files: uploadedFiles,
            agents: Array.from(agentNames),
        });
    } catch (error) {
        console.error("Init error:", error);
        return NextResponse.json({ error: "Failed to initialize files" }, { status: 500 });
    }
}
