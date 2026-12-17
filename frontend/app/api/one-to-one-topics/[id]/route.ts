import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/lib/tenant";
import { supabaseService as supabase } from "../../service-init";

const UpdateTopicInput = z
  .object({
    reps_can_practise: z.boolean().optional(),
    name: z.string().trim().min(1).max(120).optional(),
  })
  .refine((value) => value.reps_can_practise !== undefined || value.name !== undefined, {
    message: "Nothing to update",
  });

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const organisationId = getTenantFromRequest(request);
    const { id } = await params;
    const parsed = UpdateTopicInput.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("one_to_one_topics")
      .update(parsed.data)
      .eq("id", id)
      .eq("organisation_id", organisationId)
      .select("id, name, reps_can_practise")
      .maybeSingle();

    if (error) {
      console.error("Error updating one-to-one topic:", error);
      return NextResponse.json({ error: "Failed to update topic" }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("Error in PATCH /api/one-to-one-topics/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
