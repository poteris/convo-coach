'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTenant } from '@/context/TenantContext';
import { Button } from '@/components/ui/button';

type DocumentType = 'legislation' | 'union_policy';
type AlertScope = 'legislation' | 'both';

interface TopicDocument {
  id: string;
  document_type: DocumentType;
  label: string;
  url: string | null;
}

interface Topic {
  id: string;
  name: string;
  reps_can_practise: boolean;
  one_to_one_topic_documents: TopicDocument[];
}

interface DocumentDraft {
  document_type: DocumentType;
  label: string;
  url: string;
}

const inputClass = 'w-full border border-[#767676] rounded px-3 py-2 text-base bg-white';
const EMPTY_DOC: DocumentDraft = { document_type: 'legislation', label: '', url: '' };

const documentSummary = (docs: TopicDocument[]) => {
  if (docs.length === 0) return 'No documents yet';
  const legislation = docs.filter((d) => d.document_type === 'legislation').length;
  const policy = docs.length - legislation;
  const parts = [];
  if (legislation) parts.push(`${legislation} legislation`);
  if (policy) parts.push(`${policy} union policy`);
  return `${docs.length} document${docs.length === 1 ? '' : 's'}: ${parts.join(', ')}`;
};

const DocumentFields: React.FC<{
  value: DocumentDraft;
  onChange: (value: DocumentDraft) => void;
}> = ({ value, onChange }) => (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
    <div>
      <label className="block font-medium text-sm mb-1">Document type</label>
      <select className={inputClass} value={value.document_type} onChange={(e) => onChange({ ...value, document_type: e.target.value as DocumentType })}>
        <option value="legislation">Legislation</option>
        <option value="union_policy">Union policy</option>
      </select>
    </div>
    <div>
      <label className="block font-medium text-sm mb-1">Name</label>
      <input className={inputClass} value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
    </div>
    <div className="md:col-span-2">
      <label className="block font-medium text-sm mb-1">Link</label>
      <input className={inputClass} placeholder="https://" value={value.url} onChange={(e) => onChange({ ...value, url: e.target.value })} />
    </div>
  </div>
);

export const OneToOnePermissions: React.FC = () => {
  const { organisationId } = useTenant();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [alertScope, setAlertScope] = useState<AlertScope>('legislation');
  const [guidance, setGuidance] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newPractise, setNewPractise] = useState(true);
  const [newDocs, setNewDocs] = useState<DocumentDraft[]>([]);
  const [newDocDraft, setNewDocDraft] = useState<DocumentDraft>(EMPTY_DOC);

  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [docDraft, setDocDraft] = useState<DocumentDraft>(EMPTY_DOC);

  useEffect(() => {
    const load = async () => {
      try {
        const [topicsRes, setupRes] = await Promise.all([
          axios.get<Topic[]>('/api/one-to-one-topics'),
          axios.get<{ setup: { alertScope?: AlertScope; feedbackGuidance?: string } }>(`/api/organizations/${organisationId}/setup`),
        ]);
        setTopics(topicsRes.data);
        setAlertScope(setupRes.data.setup.alertScope ?? 'legislation');
        setGuidance(setupRes.data.setup.feedbackGuidance ?? '');
      } catch (error) {
        console.error('Failed to load one-to-one permissions:', error);
        setLoadError('One-to-one permissions could not be loaded.');
      }
    };
    load();
  }, [organisationId]);

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 2500);
  };

  const togglePractise = async (topic: Topic) => {
    try {
      const res = await axios.patch<Topic>(`/api/one-to-one-topics/${topic.id}`, { reps_can_practise: !topic.reps_can_practise });
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? { ...t, reps_can_practise: res.data.reps_can_practise } : t)));
    } catch (error) {
      console.error('Failed to update topic:', error);
      flash('Could not update that topic.');
    }
  };

  const addNewDoc = () => {
    if (!newDocDraft.label.trim()) return;
    setNewDocs((prev) => [...prev, { ...newDocDraft, label: newDocDraft.label.trim(), url: newDocDraft.url.trim() }]);
    setNewDocDraft(EMPTY_DOC);
  };

  const createTopic = async () => {
    if (!newName.trim()) {
      flash('Enter a conversation name first.');
      return;
    }
    try {
      const res = await axios.post<Topic>('/api/one-to-one-topics', {
        name: newName.trim(),
        reps_can_practise: newPractise,
        documents: newDocs.map((d) => ({ document_type: d.document_type, label: d.label, url: d.url || undefined })),
      });
      setTopics((prev) => [...prev, { ...res.data, one_to_one_topic_documents: res.data.one_to_one_topic_documents ?? [] }]);
      setNewName('');
      setNewPractise(true);
      setNewDocs([]);
      flash('Conversation added.');
    } catch (error) {
      console.error('Failed to create topic:', error);
      flash('Could not add that conversation.');
    }
  };

  const addDocToTopic = async (topicId: string) => {
    if (!docDraft.label.trim()) return;
    try {
      const res = await axios.post<TopicDocument>(`/api/one-to-one-topics/${topicId}/documents`, {
        document_type: docDraft.document_type,
        label: docDraft.label.trim(),
        url: docDraft.url.trim() || undefined,
      });
      setTopics((prev) => prev.map((t) => (t.id === topicId ? { ...t, one_to_one_topic_documents: [...t.one_to_one_topic_documents, res.data] } : t)));
      setDocDraft(EMPTY_DOC);
      setAddingTo(null);
    } catch (error) {
      console.error('Failed to add document:', error);
      flash('Could not add that document.');
    }
  };

  const savePermissions = async () => {
    try {
      await axios.put(`/api/organizations/${organisationId}/setup`, { alertScope, feedbackGuidance: guidance });
      flash('Permissions saved.');
    } catch (error) {
      console.error('Failed to save permissions:', error);
      flash('Could not save permissions.');
    }
  };

  if (loadError) {
    return <section className="border border-[#c9c9c9] rounded-xl p-6 bg-white text-[#9b1c1c]">{loadError}</section>;
  }

  return (
    <section className="border border-[#c9c9c9] rounded-xl p-6 bg-white flex flex-col gap-5">
      <div>
        <h2 className="font-light text-[#2d327d] text-2xl">One-to-one conversation permissions</h2>
        <p className="text-sm text-[#5a5a5a] mt-2">
          Choose which one-to-one conversations reps can practise, and add the documents behind each one. Reps choose how serious the issue is, the member&apos;s mood and their own experience when they set up a conversation.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[15px] min-w-[620px]">
          <thead>
            <tr className="border-b-2 border-[#c9c9c9] text-left text-[#4e4e4e]">
              <th className="py-2 pr-4">Conversation</th>
              <th className="py-2 pr-4">Reps can practise</th>
              <th className="py-2">Documents</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((topic) => (
              <React.Fragment key={topic.id}>
                <tr className="border-b border-[#c9c9c9] align-top">
                  <td className="py-3 pr-4 font-medium">{topic.name}</td>
                  <td className="py-3 pr-4">
                    <input
                      type="checkbox"
                      aria-label={topic.name}
                      checked={topic.reps_can_practise}
                      onChange={() => togglePractise(topic)}
                    />
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[#4e4e4e]">{documentSummary(topic.one_to_one_topic_documents)}</span>
                      <Button variant="outline" onClick={() => { setAddingTo(addingTo === topic.id ? null : topic.id); setDocDraft(EMPTY_DOC); }}>
                        Add document
                      </Button>
                    </div>
                  </td>
                </tr>
                {addingTo === topic.id && (
                  <tr className="border-b border-[#c9c9c9]">
                    <td colSpan={3} className="py-4">
                      <DocumentFields value={docDraft} onChange={setDocDraft} />
                      <div className="flex gap-2 mt-3">
                        <Button onClick={() => addDocToTopic(topic.id)}>Save document</Button>
                        <Button variant="outline" onClick={() => setAddingTo(null)}>Cancel</Button>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            <tr className="border-b border-[#c9c9c9] align-top text-[#4e4e4e]">
              <td className="py-3 pr-4">Sexual harassment <span className="text-sm">(excluded from first release)</span></td>
              <td className="py-3 pr-4"><input type="checkbox" disabled aria-label="Sexual harassment, excluded from first release" /></td>
              <td className="py-3">Not available</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="border border-[#c9c9c9] rounded-lg p-4 bg-[#f9f9f9] flex flex-col gap-4">
        <h3 className="font-medium text-base">Add a conversation</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="o2oName" className="block font-medium text-sm mb-1">Conversation name</label>
            <input id="o2oName" className={inputClass} placeholder="For example, workplace adjustments" value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 font-medium text-sm">
              <input type="checkbox" checked={newPractise} onChange={(e) => setNewPractise(e.target.checked)} />
              Reps can practise this conversation
            </label>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-[#4e4e4e]">Documents</p>
          <DocumentFields value={newDocDraft} onChange={setNewDocDraft} />
          <div>
            <Button variant="outline" onClick={addNewDoc}>Add document</Button>
          </div>
          {newDocs.length > 0 && (
            <ul className="list-disc pl-5 text-sm text-[#4e4e4e]">
              {newDocs.map((d, i) => (
                <li key={`${d.label}-${i}`}>{d.label} ({DOC_LABEL_FOR(d.document_type)})</li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <Button onClick={createTopic}>Save conversation</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="o2oAlerts" className="block font-medium text-sm mb-1">Alerts show for</label>
          <select id="o2oAlerts" className={inputClass} value={alertScope} onChange={(e) => setAlertScope(e.target.value as AlertScope)}>
            <option value="legislation">Legislation only</option>
            <option value="both">Legislation and union policy</option>
          </select>
          <p className="text-sm text-[#5a5a5a] mt-1">Reps can turn alerts off during a conversation. Alerts they turn off are still tracked for their feedback.</p>
        </div>
      </div>

      <div>
        <label htmlFor="o2oGuidance" className="block font-medium text-sm mb-1">Feedback guidance</label>
        <textarea id="o2oGuidance" rows={6} className={inputClass} value={guidance} onChange={(e) => setGuidance(e.target.value)} />
        <p className="text-sm text-[#5a5a5a] mt-1">Written by the union&apos;s learning team. Feedback to reps follows this guidance.</p>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={savePermissions}>Save permissions</Button>
        {message && <span className="text-sm text-[#2e6b3f]">{message}</span>}
      </div>
    </section>
  );
};

const DOC_LABEL_FOR = (type: DocumentType) => (type === 'legislation' ? 'Legislation' : 'Union policy');

export default OneToOnePermissions;
