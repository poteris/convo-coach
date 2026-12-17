import { useAtom } from "jotai";
import { scenarioAtom, selectedPersonaAtom } from "@/store";
import axios from "axios";
import { useEffect, useState } from "react";
import PersonaDetailsComponent from "./PersonaDetails";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { TrainingScenario } from "@/types/scenarios";
import { Persona } from "@/types/persona";
import ScenarioObjectives from "./ScenarioObjectives";
import ScenarioDescription from "./ScenarioDescription";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonBlock } from "./SkeletonBlock";
import ScenarioSetupLayout from "./Layout";
import OneToOneChoicesPanel, { OneToOneChoices } from "./OneToOneChoices";

export const ONE_TO_ONE_SCENARIO_ID = "one-to-one-conversation";

interface ScenarioSetupComponentProps {
    readonly scenarioId: string;
}

const ScenarioSetupSkeleton = () => {
    return (
        <>
            {/* Skeleton Header */}
            <div className="flex flex-row items-center gap-2 mt-4 md:mt-8 mx-4 md:ml-14 ">
                <ChevronLeft
                    className="w-4 h-4 text-gray-900  hover:cursor-pointer"
                />
                <Skeleton className="h-8 w-48" />
            </div>

            <div className="flex flex-col gap-3 md:gap-4 mx-4 md:m-14 min-h-screen relative pb-28 md:pb-24">
                {/* Description Card Skeleton */}
                <SkeletonBlock />

                {/* Objectives Card Skeleton */}
                <SkeletonBlock />

                {/* Persona Card Skeleton */}
                <SkeletonBlock />

                {/* Fixed Bottom Button Skeleton */}
                <div className="fixed bottom-0 left-0 right-0 p-4 bg-card-alt border-t">
                    <div className="max-w-full md:max-w-[calc(100%-7rem)] mx-auto flex justify-end">
                        <Skeleton className="h-10 w-24" />
                    </div>
                </div>
            </div>
        </>
    );
};

async function getSelectedScenario(scenarioId: string) {
    try {
        const response = await axios.get<TrainingScenario>(`/api/scenarios/${scenarioId}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching scenario:", error);
        return null;
    }
}

interface PersonaOptions {
    topic?: string;
    severity?: string;
    mood?: "confident" | "tough";
}

async function generatePersona(options: PersonaOptions = {}) {
    try {
        const params = new URLSearchParams();
        if (options.topic) params.set("issue", options.topic);
        if (options.severity) params.set("severity", options.severity);
        if (options.mood) params.set("difficulty", options.mood);
        const query = params.toString();
        const url = query ? `/api/persona/generate-new-persona?${query}` : "/api/persona/generate-new-persona";
        const response = await axios.get<Persona>(url);
        return response.data;
    } catch (error) {
        console.error("Error generating persona:", error);
        return null;
    }
}

export default function ScenarioSetup({ scenarioId }: ScenarioSetupComponentProps) {
    const router = useRouter();
    const [, setScenario] = useAtom(scenarioAtom);
    const [persona, setPersona] = useAtom(selectedPersonaAtom);
    const [selectedScenario, setSelectedScenario] = useState<TrainingScenario | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRegeneratingPersona, setIsRegeneratingPersona] = useState(false);
    const isOneToOne = scenarioId === ONE_TO_ONE_SCENARIO_ID;
    const [choices, setChoices] = useState<OneToOneChoices>({
        topic: "",
        severity: "Early worry",
        mood: "confident",
        experience: "New",
    });

    useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            try {
                // The one-to-one member is generated once the rep has chosen a conversation.
                const scenarioData = await getSelectedScenario(scenarioId);
                if (scenarioData) {
                    setScenario(scenarioData);
                    setSelectedScenario(scenarioData);
                }

                if (!isOneToOne) {
                    const personaData = await generatePersona();
                    if (personaData) {
                        setPersona(personaData);
                    }
                } else {
                    setPersona(null);
                }
            } catch (error) {
                console.error("Error fetching initial data:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchData();
    }, [scenarioId, isOneToOne, setScenario, setPersona]);

    const regeneratePersonaWith = async (next: OneToOneChoices) => {
        setIsRegeneratingPersona(true);
        try {
            const newPersona = await generatePersona({ topic: next.topic, severity: next.severity, mood: next.mood });
            if (newPersona) {
                setPersona(newPersona);
            }
        } catch (error) {
            console.error("Error regenerating persona:", error);
        } finally {
            setIsRegeneratingPersona(false);
        }
    };

    const handleChoicesChange = (next: OneToOneChoices) => {
        const topicChanged = next.topic !== choices.topic;
        const severityChanged = next.severity !== choices.severity;
        const moodChanged = next.mood !== choices.mood;
        setChoices(next);
        // Experience only changes the coaching, so it does not regenerate the member.
        if (next.topic && (topicChanged || severityChanged || moodChanged)) {
            regeneratePersonaWith(next);
        }
    };

    const handleRegeneratePersona = async () => {
        if (isOneToOne) {
            await regeneratePersonaWith(choices);
            return;
        }
        setIsRegeneratingPersona(true);
        try {
            const newPersona = await generatePersona();
            if (newPersona) {
                setPersona(newPersona);
            }
        } catch (error) {
            console.error("Error regenerating persona:", error);
        } finally {
            setIsRegeneratingPersona(false);
        }
    };

    function handleStartChat() {
        if (!selectedScenario || !persona) return;
        if (isOneToOne) {
            if (!choices.topic) return;
            const params = new URLSearchParams({
                scenarioId: selectedScenario.id,
                personaId: persona.id,
                topic: choices.topic,
                severity: choices.severity,
                mood: choices.mood,
                experience: choices.experience,
            });
            router.push(`/initiate-chat?${params.toString()}`);
            return;
        }
        router.push(`/initiate-chat?scenarioId=${selectedScenario.id}&personaId=${persona.id}`);
    }

    if (isLoading) {
        return (
            <ScenarioSetupLayout onStartChat={handleStartChat} isLoading={isLoading}>
                <ScenarioSetupSkeleton />
            </ScenarioSetupLayout>
        );
    }


    return (
        <ScenarioSetupLayout onStartChat={handleStartChat} isLoading={isLoading}>
            <div className="flex flex-col">
                {/* Scenario Header */}
                <div className="p-14 ">
                    <div className="flex flex-row items-center gap-2">
                        <ChevronLeft
                            data-testid="backButton"
                            className="w-4 h-4 text-gray-900 hover:cursor-pointer"
                            onClick={() => router.back()}
                        />
                        <h1 className="text-xl md:text-2xl font-regular text-gray-900 ">
                            {selectedScenario?.title}
                        </h1>
                    </div>

                    <div className="flex flex-col gap-3">
                        {selectedScenario && (
                            <>
                                {isOneToOne && (
                                    <OneToOneChoicesPanel value={choices} onChange={handleChoicesChange} />
                                )}
                                <ScenarioDescription selectedScenario={selectedScenario} />
                                <ScenarioObjectives selectedScenario={selectedScenario} />
                                <PersonaDetailsComponent
                                    persona={persona}
                                    onRegeneratePersona={handleRegeneratePersona}
                                    isRegenerating={isRegeneratingPersona}
                                />
                            </>
                        )}
                    </div>
                </div>
            </div>
        </ScenarioSetupLayout>
    );
}
