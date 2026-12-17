"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";

export interface OneToOneChoices {
  topic: string;
  severity: string;
  mood: "confident" | "tough";
  experience: string;
}

interface AllowedTopic {
  id: string;
  name: string;
  reps_can_practise: boolean;
}

export const SEVERITY_OPTIONS = ["Early worry", "Repeated problem", "Formal"];
export const EXPERIENCE_OPTIONS = ["New", "Developing", "Experienced"];

interface OneToOneChoicesProps {
  value: OneToOneChoices;
  onChange: (next: OneToOneChoices) => void;
}

const selectClass = "w-full border border-[#767676] rounded px-3 py-2 text-base bg-white";

const OneToOneChoicesPanel: React.FC<OneToOneChoicesProps> = ({ value, onChange }) => {
  const [topics, setTopics] = useState<string[] | null>(null);

  useEffect(() => {
    axios
      .get<AllowedTopic[]>("/api/one-to-one-topics")
      .then((res) => setTopics(res.data.filter((t) => t.reps_can_practise).map((t) => t.name)))
      .catch((error) => {
        console.error("Failed to load one-to-one topics:", error);
        setTopics([]);
      });
  }, []);

  // Pick the first allowed topic once the list has loaded, so the member can be generated.
  useEffect(() => {
    if (topics && topics.length > 0 && !value.topic) {
      onChange({ ...value, topic: topics[0] });
    }
  }, [topics, value, onChange]);

  return (
    <div className="border-none rounded-[16px] md:rounded-[20px] bg-card p-2 bg-card-alt shadow-md">
      <div className="p-3 md:p-4 flex flex-col gap-4">
        <h2 className="font-normal capitalize text-[20px] md:text-[24px] text-gray-900">Choose your conversation</h2>
        {topics === null && <p className="text-sm text-gray-600">Loading the conversations your union has allowed...</p>}
        {topics !== null && topics.length === 0 && (
          <p className="text-sm text-gray-600">No one-to-one conversations are available yet. Ask your national admin to enable them.</p>
        )}
        {topics !== null && topics.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="o2oTopic" className="block font-medium text-sm mb-1">Conversation</label>
              <select id="o2oTopic" className={selectClass} value={value.topic} onChange={(e) => onChange({ ...value, topic: e.target.value })}>
                {topics.map((topic) => (
                  <option key={topic} value={topic}>{topic}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="o2oSeverity" className="block font-medium text-sm mb-1">How serious is it?</label>
              <select id="o2oSeverity" className={selectClass} value={value.severity} onChange={(e) => onChange({ ...value, severity: e.target.value })}>
                {SEVERITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="o2oMood" className="block font-medium text-sm mb-1">Member mood</label>
              <select id="o2oMood" className={selectClass} value={value.mood} onChange={(e) => onChange({ ...value, mood: e.target.value as "confident" | "tough" })}>
                <option value="confident">Confident</option>
                <option value="tough">Tough</option>
              </select>
            </div>
            <div>
              <label htmlFor="o2oExperience" className="block font-medium text-sm mb-1">Your experience</label>
              <select id="o2oExperience" className={selectClass} value={value.experience} onChange={(e) => onChange({ ...value, experience: e.target.value })}>
                {EXPERIENCE_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OneToOneChoicesPanel;
