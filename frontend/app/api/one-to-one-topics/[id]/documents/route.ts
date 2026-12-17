import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/lib/tenant";
import { supabaseService as supabase } from "../../../service-init";

const DocumentInput = z.object({
  document_type: z.enum(["legislation", "union_policy"]),
  label: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(2000).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const organisationId = getTenantFromRequest(request);
    const { id } = await params;
    const parsed = DocumentInput.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid document" }, { status: 400 });
    }

    // Confirm the topic belongs to this organisation before attaching a document to it.
    const { data: topic, error: topicError } = await supabase
      .from("one_to_one_topics")
      .select("id")
      .eq("id", id)
      .eq("organisation_id", organisationId)
      .maybeSingle();

    if (topicError) {
      console.error("Error checking one-to-one topic:", topicError);
      return NextResponse.json({ error: "Failed to add document" }, { status: 500 });
    }
    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("one_to_one_topic_documents")
      .insert({ ...parsed.data, topic_id: id })
      .select("id, document_type, label, url")
      .single();

    if (error) {
      console.error("Error adding topic document:", error);
      return NextResponse.json({ error: "Failed to add document" }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/one-to-one-topics/[id]/documents:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
