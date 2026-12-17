import { generateNewPersona as newPersona } from "@/lib/server/services/persona/generateNewPersona";
import { NextRequest, NextResponse } from "next/server";
import { getTenantFromRequest } from "@/lib/tenant";
import { z } from "zod";
import { supabaseService as supabase } from "../../service-init";

const personaSchema = z.object({
  id: z.string(),
  name: z.string(),
  segment: z.string(),
  age: z.number(),
  gender: z.string(),
  family_status: z.string(),
  uk_party_affiliation: z.string(),
  workplace: z.string(),
  location: z.string(),
  issue: z.string(),
  job: z.string(),
  busyness_level: z.string(),
  major_issues_in_workplace: z.string(),
  personality_traits: z.string(),
  emotional_conditions: z.string(),
});

export async function GET(request: NextRequest) {
  try {
    const organizationId = getTenantFromRequest(request);

    // Organisation set-up (union name, values) shapes the persona where it has been recorded.
    const { data: org, error: orgError } = await supabase
      .from("organisations")
      .select("setup")
      .eq("id", organizationId)
      .maybeSingle();

    if (orgError) {
      console.error("Error loading organisation set-up for persona:", orgError);
    }

    const requestedDifficulty = request.nextUrl.searchParams.get("difficulty");
    const difficulty =
      requestedDifficulty === "tough" || requestedDifficulty === "confident"
        ? requestedDifficulty
        : undefined;

    const requestedIssue = request.nextUrl.searchParams.get("issue")?.trim().slice(0, 200) || undefined;
    const requestedSeverity = request.nextUrl.searchParams.get("severity");
    const severity =
      requestedSeverity === "Early worry" || requestedSeverity === "Repeated problem" || requestedSeverity === "Formal"
        ? requestedSeverity
        : undefined;

    const persona = await newPersona(request.headers, {
      orgName: org?.setup?.orgName,
      unionValues: org?.setup?.unionValues,
      difficulty,
      issue: requestedIssue,
      severity,
    });
    
    // Add organisation_id to the generated persona
    const personaWithOrg = { ...persona, organisation_id: organizationId };

    personaSchema.parse(persona); // will throw an error if the persona does not match the schema

    return NextResponse.json(personaWithOrg, { status: 200 });
  } catch (error) {
    console.error("Error generating persona:", error);

    return NextResponse.json({ error: "Failed to generate persona" }, { status: 500 });
  }
}
