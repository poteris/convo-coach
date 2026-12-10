"use client";

import Welcome from '@/components/screens/Welcome/WelcomePage';
import OrganisationDashboard from '@/components/screens/Dashboard/OrganisationDashboard';
import { useTenant } from '@/context/TenantContext';

export default function WelcomePage() {
  const { organisationId } = useTenant();

  // The PCS instance opens on the national dashboard; other instances keep the scenario list.
  return organisationId === 'pcs' ? <OrganisationDashboard /> : <Welcome />;
}
