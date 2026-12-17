import { NextRequest, NextResponse } from 'next/server';
import { getTenantFromRequest } from '@/lib/tenant';
import { supabaseService as supabase } from '../../../service-init';

const EDITABLE_FIELDS = ['orgName', 'contactName', 'contactEmail', 'unionValues', 'alertScope', 'feedbackGuidance'] as const;
const ALERT_SCOPES = ['legislation', 'both'] as const;
type EditableField = (typeof EDITABLE_FIELDS)[number];
const MAX_LENGTH = 4000;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const organisationId = getTenantFromRequest(request);
    const { id } = await params;

    if (id !== organisationId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { data, error } = await supabase
      .from('organisations')
      .select('name, subdomain, primary_color, setup')
      .eq('id', organisationId)
      .single();

    if (error) {
      console.error('Error fetching organisation setup:', error);
      return NextResponse.json({ error: 'Failed to fetch set-up' }, { status: 500 });
    }

    return NextResponse.json({
      name: data.name,
      subdomain: data.subdomain,
      primaryColor: data.primary_color,
      setup: data.setup ?? {},
    });
  } catch (error) {
    console.error('Error in GET /api/organizations/[id]/setup:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const organisationId = getTenantFromRequest(request);
    const { id } = await params;

    if (id !== organisationId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = (await request.json()) as Partial<Record<EditableField, unknown>>;
    const updates: Partial<Record<EditableField, string>> = {};

    for (const field of EDITABLE_FIELDS) {
      if (body[field] === undefined) continue;
      if (field === 'alertScope' && !(ALERT_SCOPES as readonly unknown[]).includes(body[field])) {
        return NextResponse.json({ error: 'Invalid value for alertScope' }, { status: 400 });
      }
      if (typeof body[field] !== 'string' || (body[field] as string).length > MAX_LENGTH) {
        return NextResponse.json({ error: `Invalid value for ${field}` }, { status: 400 });
      }
      updates[field] = (body[field] as string).trim();
    }

    const { data: current, error: readError } = await supabase
      .from('organisations')
      .select('name, setup')
      .eq('id', organisationId)
      .single();

    if (readError) {
      console.error('Error reading organisation setup:', readError);
      return NextResponse.json({ error: 'Failed to update set-up' }, { status: 500 });
    }

    const merged = { ...(current.setup ?? {}), ...updates };
    const { error: writeError } = await supabase
      .from('organisations')
      .update({
        setup: merged,
        ...(updates.orgName ? { name: updates.orgName } : {}),
      })
      .eq('id', organisationId);

    if (writeError) {
      console.error('Error updating organisation setup:', writeError);
      return NextResponse.json({ error: 'Failed to update set-up' }, { status: 500 });
    }

    return NextResponse.json({ setup: merged });
  } catch (error) {
    console.error('Error in PUT /api/organizations/[id]/setup:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
