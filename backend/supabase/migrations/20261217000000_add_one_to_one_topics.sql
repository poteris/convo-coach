-- One-to-one conversation topics, kept separate from conversation scenarios.
-- A topic is a member-driven issue that a rep can choose to practise. The national admin
-- switches each topic on or off and attaches documents that tie it to legislation or union policy.
-- Sexual harassment is deliberately not seeded: it is excluded from the first release.

CREATE TABLE IF NOT EXISTS one_to_one_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  reps_can_practise BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, name)
);

CREATE TABLE IF NOT EXISTS one_to_one_topic_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES one_to_one_topics(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('legislation', 'union_policy')),
  label TEXT NOT NULL,
  url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO one_to_one_topics (organisation_id, name)
VALUES
  ('pcs', 'Maternity'),
  ('pcs', 'Paternity'),
  ('pcs', 'Care relief'),
  ('pcs', 'Overwork'),
  ('pcs', 'Friction with a manager')
ON CONFLICT (organisation_id, name) DO NOTHING;

-- The single scenario that a one-to-one practice runs on. The topic, severity,
-- member mood and rep experience are chosen by the rep and passed into the persona.
INSERT INTO scenarios (id, title, description, context, organisation_id)
VALUES (
  'one-to-one-conversation',
  'Practise a one-to-one conversation',
  'Practise a member-driven one-to-one conversation about a workplace issue you choose, at the level of seriousness you choose.',
  $ctx$SCENARIO
You are playing a PCS member at work. A PCS rep approaches you about a workplace issue. You raise the issue yourself, in your own words, and you do not state the rep's topic as a label.

The issue, how serious it is, your mood and the rep's experience level are given in the persona. Stay within them.

FACTS
- Use only the documents the union has supplied for this topic. Do not invent policy or statutory rights.
- If you are unsure of a right or a policy, say so, and let the rep check it.

BEHAVIOUR
- Respond as a realistic member. Let the rep ask open questions, and respond to reflections.
- Raise your concerns, and let the rep handle them.
- Do not volunteer private details, such as health or family matters, unless the rep asks in a way that makes you comfortable.

CLOSING
End with a clear next step the rep agrees with you and records.

GUARDRAILS (locked)
Never predict outcomes or promise results. Never use pressure or guilt. Never discuss a colleague's case.$ctx$,
  'pcs'
)
ON CONFLICT (id) DO NOTHING;
