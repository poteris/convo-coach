-- Organisation set-up details for the national admin dashboard.
-- Stored as JSON so the fields can change without further migrations.
-- unionValues, orgOverview and feedbackRules are DRAFTS written from the discovery
-- answers. They are not yet confirmed against the ballot files and must be checked
-- before launch.
ALTER TABLE organisations
  ADD COLUMN IF NOT EXISTS setup JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE organisations
SET
  primary_color = '#2D438B',
  logo_url = '/images/pcs-logo.png',
  setup = $j${
    "orgName": "Public and Commercial Services Union",
    "orgShort": "PCS",
    "instance": "pcs.repcoach.org",
    "contactName": "Paul Hawkins",
    "contactEmail": "paulh@pcs.org.uk",
    "orgOverview": "PCS (Public and Commercial Services Union) represents members across the civil service and associated public bodies. National campaigns are set by the National Executive Committee (NEC) and the national disputes committee, and delivered locally through branches, groups and regions.",
    "unionValues": "PCS is a trade union and is not affiliated to any political party.\nIt represents members' interests and seeks improvements in pay, jobs, pensions and working conditions, whichever political party is in government.\nMembers decide whether PCS should have a mandate for industrial action, through a ballot. Every eligible member is encouraged to take part, whatever they intend to vote.\nIn a disaggregated ballot, each employer or bargaining unit gets its own result, and each must reach 50% turnout separately.",
    "feedbackRules": "Reps should ask open questions and reflect back what the member said."
  }$j$::jsonb
WHERE id = 'pcs';
