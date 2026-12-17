'use server'
import { genericNewPersonaPrompt } from "@/utils/genericNewPersonaPrompt";
import { v4 as uuidv4 } from "uuid";
import { tools as openAifunctions } from "@/utils/openaiTools";
import { getOpenAIClient } from "../openai/OpenAIClientFactory";

function generateRandomPersonaProperties() {
  // Randomly select a segment
  const segments = ['Young Worker', 'Former Member', 'Reluctant Worker', 'Non-member'];
  const segment = segments[Math.floor(Math.random() * segments.length)];
  
  // Generate age based on segment
  let age;
  if (segment === 'Young Worker') {
    // Young workers are between 18-28
    age = Math.floor(Math.random() * (28 - 18 + 1)) + 18;
  } else if (segment === 'Former Member') {
    // Former members are between 45-75
    age = Math.floor(Math.random() * (75 - 45 + 1)) + 45;
  } else {
    // Reluctant Worker and Non-member are between 25-75
    age = Math.floor(Math.random() * (75 - 25 + 1)) + 25;
  }
  
  // Randomly select gender
  const genders = ['male', 'female'];
  const gender = genders[Math.floor(Math.random() * genders.length)];
  console.log("Generating persona with Gender: ", gender, " Age: ", age, " Segment: ", segment);
  return {
    age,
    segment,
    gender
  };
}

export interface PersonaOrganisationContext {
  orgName?: string;
  unionValues?: string;
  difficulty?: 'confident' | 'tough';
  issue?: string;
  severity?: 'Early worry' | 'Repeated problem' | 'Formal';
}

export const generateNewPersona = async (
  headers: Headers = new Headers(),
  context: PersonaOrganisationContext = {}
) => {
  let toolCall = await generatePersona(headers, context);

  if (!toolCall || toolCall.function.name !== "generate_persona") {
    throw new Error("Function call missing or incorrect.");
  }

  // Check for template variables in the raw arguments before parsing
  if (toolCall.function.arguments.includes('{{')) {
    console.log("Template variables found, retrying persona generation");
    toolCall = await retryPersonaGeneration(context);
    if (!toolCall || toolCall.function.name !== "generate_persona") {
      throw new Error("Function call missing or incorrect.");
    }
  } 

  const generatedPersona = JSON.parse(toolCall.function.arguments);
  generatedPersona.id = uuidv4();
  return generatedPersona;
}
  
const retryPersonaGeneration = async (context: PersonaOrganisationContext = {}) => {
  // If template variables found, retry generation
  console.log("Template variables found, retrying persona generation");

  const retryToolCall = await generatePersona(new Headers(), context);

  if (!retryToolCall || retryToolCall.function.name !== "generate_persona") {
    throw new Error("Function call missing or incorrect in retry attempt.");
  }

  if (retryToolCall.function.arguments.includes('{{')) {
    throw new Error("Template variables still present in the retry response.");
  } 
  return retryToolCall;
}

// Builds the organisation-specific instructions appended to the generic prompt.
// Only the union's name, its stated values and the chosen difficulty are added.
function buildOrganisationContext(context: PersonaOrganisationContext): string {
  const lines: string[] = [];
  if (context.orgName) {
    lines.push(`The person is a member, former member or non-member of ${context.orgName}. Refer to the union by this name only.`);
  }
  if (context.unionValues?.trim()) {
    lines.push(`The union's stated values, which the persona may have views on:\n${context.unionValues.trim()}`);
  }
  if (context.issue) {
    lines.push(`The conversation is about this workplace issue, which the persona raises in their own words and which is their main concern: ${context.issue}.`);
  }
  if (context.severity === 'Early worry') {
    lines.push('How serious it is: early worry. The persona is concerned but has not taken any action yet.');
  } else if (context.severity === 'Repeated problem') {
    lines.push('How serious it is: a repeated problem. It has happened several times and the persona is fed up with it.');
  } else if (context.severity === 'Formal') {
    lines.push('How serious it is: formal. The persona has raised it formally, or is about to, and expects a clear answer.');
  }
  if (context.difficulty === 'tough') {
    lines.push('Difficulty: tough. The persona pushes back, is sceptical of the rep, and does not warm up quickly.');
  } else if (context.difficulty === 'confident') {
    lines.push('Difficulty: confident. The persona is open to conversation and warms up once the rep listens.');
  }
  return lines.length ? `\n\nOrganisation context:\n${lines.join('\n')}` : '';
}

const generatePersona = async (
  headers: Headers = new Headers(),
  context: PersonaOrganisationContext = {}
) => {
    // Generate random properties
    const randomProperties = generateRandomPersonaProperties();
      
    // Replace the placeholders in the prompt
    let prompt = genericNewPersonaPrompt;
    prompt = prompt.replace('{{age}}', randomProperties.age.toString());
    prompt = prompt.replace('{{segment}}', randomProperties.segment);
    prompt = prompt.replace('{{gender}}', randomProperties.gender);
    prompt += buildOrganisationContext(context);
      
    const messages = [{ role: "user" as const, content: prompt }];
    const llm = process.env.LLM_MODEL ?? "gpt-4o";
    const openaiClient = getOpenAIClient(headers);
    const completion = await openaiClient.createChatCompletion({
        model: llm,
        messages: messages,
        tools: openAifunctions,
        store: true,
        tool_choice: { type: "function", function: { name: "generate_persona" } },
        temperature: 0.9,
    });
    return completion.choices[0]?.message?.tool_calls?.[0];
}
