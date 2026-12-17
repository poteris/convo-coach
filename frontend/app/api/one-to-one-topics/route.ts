import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/lib/tenant";
import { supabaseService as supabase } from "../service-init";

// Sexual harassment is excluded from the first release, so it cannot be added as a topic.
const EXCLUDED_TOPIC = /sexual harassment/i;

const DocumentInput = z.object({
  document_type: z.enum(["legislation", "union_policy"]),
  label: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(2000).optional(),
});

const CreateTopicInput = z.object({
  name: z.string().trim().min(1).max(120),
  reps_can_practise: z.boolean().default(true),
  documents: z.array(DocumentInput).max(50).default([]),
});

export async function GET(request: NextRequest) {
  try {
    const organisationId = getTenantFromRequest(request);
    const { data, error } = await supabase
      .from("one_to_one_topics")
      .select("id, name, reps_can_practise, one_to_one_topic_documents(id, document_type, label, url)")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error loading one-to-one topics:", error);
      return NextResponse.json({ error: "Failed to load topics" }, { status: 500 });
    }

    return NextResponse.json(data ?? [], { status: 200 });
  } catch (error) {
    console.error("Error in GET /api/one-to-one-topics:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const organisationId = getTenantFromRequest(request);
    const parsed = CreateTopicInput.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid topic" }, { status: 400 });
    }
    const { name, reps_can_practise, documents } = parsed.data;

    if (EXCLUDED_TOPIC.test(name)) {
      return NextResponse.json({ error: "This topic is excluded from the first release" }, { status: 400 });
    }

    const { data: topic, error: topicError } = await supabase
      .from("one_to_one_topics")
      .insert({ organisation_id: organisationId, name, reps_can_practise })
      .select("id, name, reps_can_practise")
      .single();

    if (topicError) {
      console.error("Error creating one-to-one topic:", topicError);
      const status = topicError.code === "23505" ? 409 : 500;
      return NextResponse.json({ error: status === 409 ? "A topic with this name already exists" : "Failed to create topic" }, { status });
    }

    if (documents.length > 0) {
      const { error: docsError } = await supabase
        .from("one_to_one_topic_documents")
        .insert(documents.map((doc) => ({ ...doc, topic_id: topic.id })));

      if (docsError) {
        console.error("Error adding topic documents:", docsError);
        await supabase.from("one_to_one_topics").delete().eq("id", topic.id);
        return NextResponse.json({ error: "Failed to add documents" }, { status: 500 });
      }
    }

    return NextResponse.json({ ...topic, one_to_one_topic_documents: documents }, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/one-to-one-topics:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
