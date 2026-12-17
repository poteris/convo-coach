'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isDummySignedIn, dummyLogout } from '@/lib/dummyAuth';
import { useTenant } from '@/context/TenantContext';
import { TrainingScenario } from '@/types/scenarios';
import { Button } from '@/components/ui/button';
import OneToOnePermissions from './OneToOnePermissions';

interface OrganisationSetup {
  orgName?: string;
  orgShort?: string;
  contactName?: string;
  contactEmail?: string;
  instance?: string;
  unionValues?: string;
}

interface OrganisationResponse {
  name: string;
  subdomain: string;
  primaryColor: string;
  setup: OrganisationSetup;
}

const VARIABLES = [
  { name: '{{name}}', what: "The persona's first name.", why: 'Gives the rep someone to address, so practice feels like a real conversation.', influences: "The start screen, the chat header and the feedback heading." },
  { name: '{{age}}', what: "The persona's age.", why: 'Sets a life stage, which shapes what the persona cares about and how they talk about work.', influences: "The persona's background line." },
  { name: '{{role}}', what: "The persona's job.", why: 'Grounds the conversation in a real workplace, so the rep talks about the right things.', influences: "The persona's background and work lines." },
  { name: '{{location}}', what: 'Where the persona works.', why: 'Lets the persona refer to a real place, so the conversation feels local.', influences: "The persona's background line." },
  { name: '{{issue}}', what: 'The workplace issue the persona cares about most.', why: 'Gives the rep something concrete to draw out, listen to and respond to.', influences: 'Major workplace issues on the start screen, and the issue the persona raises in the chat.' },
  { name: '{{difficulty}}', what: 'Confident or tough. Set for each conversation.', why: 'Controls how readily the persona warms up and how hard they push back.', influences: "The persona's replies in the chat." },
  { name: '{{org_name}}', what: 'The organisation name from set-up.', why: 'Keeps the persona and the rep talking about the right union.', influences: "The persona's introduction and the organisation position in its instructions." },
];

const inputClass = 'w-full border border-[#767676] rounded px-3 py-2 text-base bg-white';

export const OrganisationDashboard: React.FC = () => {
  const { organisationId } = useTenant();
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [org, setOrg] = useState<OrganisationResponse | null>(null);
  const [scenarios, setScenarios] = useState<TrainingScenario[]>([]);
  const [form, setForm] = useState<OrganisationSetup>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isDummySignedIn()) {
      router.replace('/login');
      return;
    }
    setAuthChecked(true);
  }, [router]);

  useEffect(() => {
    if (!authChecked) return;
    const load = async () => {
      try {
        const [setupRes, scenariosRes] = await Promise.all([
          axios.get<OrganisationResponse>(`/api/organizations/${organisationId}/setup`),
          axios.get<TrainingScenario[]>('/api/scenarios'),
        ]);
        setOrg(setupRes.data);
        setForm(setupRes.data.setup);
        setScenarios(scenariosRes.data);
      } catch (error) {
        console.error('Failed to load dashboard:', error);
        setLoadError('The dashboard could not be loaded. Try refreshing the page.');
      }
    };
    load();
  }, [organisationId, authChecked]);

  const update = (field: keyof OrganisationSetup, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaveState('idle');
  };

  const save = async () => {
    setSaveState('saving');
    try {
      await axios.put(`/api/organizations/${organisationId}/setup`, {
        orgName: form.orgName ?? '',
        contactName: form.contactName ?? '',
        contactEmail: form.contactEmail ?? '',
        unionValues: form.unionValues ?? '',
      });
      setSaveState('saved');
    } catch (error) {
      console.error('Failed to save set-up:', error);
      setSaveState('error');
    }
  };

  const practiceLink = `${form.instance ?? 'pcs.repcoach.org'}/practice`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(practiceLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
    }
  };

  const signOut = () => {
    dummyLogout();
    router.replace('/login');
  };

  if (!authChecked) {
    return null;
  }

  if (loadError) {
    return <div className="p-8 text-[#9b1c1c]">{loadError}</div>;
  }

  return (
    <div className="bg-white min-h-full">
      <div className="max-w-[1080px] mx-auto px-6 py-10 flex flex-col gap-6 text-[#393939]">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-[#4e4e4e]">National dashboard</p>
          <button type="button" onClick={signOut} className="float-right text-sm text-[#2d438b] underline">Sign out</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/pcs-logo.png" alt="PCS logo" width={56} height={56} className="w-14 h-14 mb-4" />
          <h1 className="font-light text-[#2d327d] text-4xl mt-2">Rep coach for {org?.setup.orgShort ?? 'your union'}</h1>
          <p className="text-lg text-[#4e4e4e] mt-3 max-w-[62ch]">
            Usage since launch, and the details this instance runs on.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Logins', note: 'Shows once live usage is connected.' },
            { label: 'Conversations practised', note: 'Shows once live usage is connected.' },
            { label: 'Average conversation score', note: 'Shows once scoring is connected.' },
          ].map((stat) => (
            <div key={stat.label} className="border border-[#c9c9c9] rounded-xl p-5 bg-white">
              <div className="text-sm font-medium">{stat.label}</div>
              <div className="font-light text-[#2d327d] text-4xl mt-2">&mdash;</div>
              <p className="text-sm text-[#5a5a5a] mt-2">{stat.note}</p>
            </div>
          ))}
        </div>

        <section className="border border-[#c9c9c9] rounded-xl p-6 bg-white">
          <h2 className="font-light text-[#2d327d] text-2xl">Practice space link</h2>
          <div className="flex flex-wrap gap-2 items-center mt-4">
            <input type="text" readOnly value={practiceLink} className={`${inputClass} flex-1 min-w-[240px] bg-[#f4f3f3]`} aria-label="Practice space link" />
            <Button variant="outline" onClick={copyLink}>Copy link</Button>
            {copied && <span className="text-sm text-[#2e6b3f]">Copied</span>}
          </div>
          <p className="text-sm text-[#5a5a5a] mt-3">
            Anyone with this link can practise without signing in. Sign-in has not been added yet.
          </p>
        </section>

        <section className="border border-[#c9c9c9] rounded-xl p-6 bg-white">
          <h2 className="font-light text-[#2d327d] text-2xl">Conversations</h2>
          <table className="w-full mt-4 text-[15px]">
            <tbody>
              {scenarios.map((scenario) => (
                <tr key={scenario.id} className="border-b border-[#c9c9c9]">
                  <td className="py-3 pr-4 font-medium">{scenario.title}</td>
                  <td className="py-3 pr-4 text-[#4e4e4e]">{scenario.description}</td>
                  <td className="py-3 text-right">
                    <Link href={`/scenario-setup?scenarioId=${scenario.id}`} className="text-[#2d438b] underline">
                      Test
                    </Link>
                  </td>
                </tr>
              ))}
              {scenarios.length === 0 && (
                <tr>
                  <td className="py-3 text-[#4e4e4e]">No conversations yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <OneToOnePermissions />

        <section className="border border-[#c9c9c9] rounded-xl p-6 bg-white flex flex-col gap-4">
          <h2 className="font-light text-[#2d327d] text-2xl">Instance details</h2>
          <div>
            <label htmlFor="dOrg" className="block font-medium text-sm mb-1">Organisation name</label>
            <input id="dOrg" type="text" className={inputClass} value={form.orgName ?? ''} onChange={(e) => update('orgName', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dContactName" className="block font-medium text-sm mb-1">National admin contact name</label>
              <input id="dContactName" type="text" className={inputClass} value={form.contactName ?? ''} onChange={(e) => update('contactName', e.target.value)} />
            </div>
            <div>
              <label htmlFor="dContactEmail" className="block font-medium text-sm mb-1">National admin contact email</label>
              <input id="dContactEmail" type="email" className={inputClass} value={form.contactEmail ?? ''} onChange={(e) => update('contactEmail', e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="dInstance" className="block font-medium text-sm mb-1">Instance address (fixed after launch)</label>
            <input id="dInstance" type="text" readOnly className={`${inputClass} bg-[#f4f3f3]`} value={form.instance ?? ''} />
          </div>
          <div>
            <label htmlFor="dValues" className="block font-medium text-sm mb-1">Union values and cultural framework</label>
            <textarea id="dValues" rows={6} className={inputClass} value={form.unionValues ?? ''} onChange={(e) => update('unionValues', e.target.value)} />
            <p className="text-sm text-[#5a5a5a] mt-1">Used to shape evaluation criteria and guardrails.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={save} disabled={saveState === 'saving'}>Save changes</Button>
            {saveState === 'saved' && <span className="text-sm text-[#2e6b3f]">Saved</span>}
            {saveState === 'error' && <span className="text-sm text-[#9b1c1c]">Could not save. Try again.</span>}
          </div>
        </section>

        <section className="border border-[#c9c9c9] rounded-xl p-6 bg-white">
          <h2 className="font-light text-[#2d327d] text-2xl">How the variables work</h2>
          <p className="text-sm text-[#5a5a5a] mt-2 mb-4">
            Variables are the details that change from one practice to the next. Each one fills a gap in the persona or the conversation, so the same conversation can be practised with different people.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="border-b-2 border-[#c9c9c9] text-left text-[#4e4e4e]">
                  <th className="py-2 pr-4">Variable</th>
                  <th className="py-2 pr-4">What it is</th>
                  <th className="py-2 pr-4">Why it is there</th>
                  <th className="py-2">What it influences</th>
                </tr>
              </thead>
              <tbody>
                {VARIABLES.map((v) => (
                  <tr key={v.name} className="border-b border-[#c9c9c9] align-top">
                    <td className="py-3 pr-4"><code className="text-[#2d327d]">{v.name}</code></td>
                    <td className="py-3 pr-4">{v.what}</td>
                    <td className="py-3 pr-4">{v.why}</td>
                    <td className="py-3">{v.influences}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default OrganisationDashboard;
