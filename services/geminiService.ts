import { GoogleGenAI } from "@google/genai";
import { FormData } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateCharacterProfile(formData: FormData): Promise<string> {
  const prompt = `
    Act as a world-class creative writer and scriptwriter.
    Based on the following user request, generate a detailed profile for the main characters, supporting characters, the setting, and the primary emotions or mood of the story.
    This profile will be used as a locked-in reference to maintain consistency when writing the full story.
    The output should be a clear, well-structured description in English.

    User Request:
    - Theme/Title: ${formData.title}
    - Genre: ${formData.genre}
    - Language for final story: ${formData.language}
    - Character Names provided: ${formData.characters || 'None, please generate them.'}
    - Tone: ${formData.tone}
    - Audience: ${formData.audience}

    Generate the profiles now.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating character profile:", error);
    throw new Error("Failed to generate character profile from Gemini API.");
  }
}

export async function generateStoryOutline(formData: FormData, characterProfile: string): Promise<string> {
  const prompt = `
    Act as a world-class creative writer and scriptwriter.
    You are planning a story. You have already established the core characters and setting. Now, you need to create a structured plot outline.
    The outline should have a clear beginning, middle, and end, with key plot points.
    This outline will be a strict guide for writing the final story.
    The output should be a clear, well-structured outline in English.

    Here is the user's initial request:
    - Theme/Title: ${formData.title}
    - Genre: ${formData.genre}
    - Language for final story: ${formData.language}
    - Tone: ${formData.tone}
    - Audience: ${formData.audience}

    Here are the established character and setting profiles. You MUST adhere to these:
    ---
    ${characterProfile}
    ---

    Generate the story outline now.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating story outline:", error);
    throw new Error("Failed to generate story outline from Gemini API.");
  }
}

export async function generateFullStory(formData: FormData, characterProfile: string, storyOutline: string): Promise<string> {
  const prompt = `
    Act as a world-class creative writer and author.
    Your task is to write a complete and compelling story based on a pre-defined plan. You must strictly follow all instructions.

    **TASK:**
    1. First, create a new, attractive, and engaging title for the story. The title must be in ${formData.language}.
    2. Place the new title on the very first line of your response, followed by two newlines.
    3. Then, write the complete story, following all the constraints below.

    **CONSTRAINTS:**
    1.  **Language:** Write the story ONLY in ${formData.language}.
    2.  **Genre:** The story must fit the genre: "${formData.genre}".
    3.  **Length:** The story must be approximately ${formData.length} characters long. A deviation of up to 10% more or less is acceptable to ensure story quality, but try to be as close as possible.
    4.  **Characters & Setting:** You MUST use the exact characters, personalities, and setting described in the 'CHARACTER AND SETTING PROFILE' section below. Do not introduce new main characters or change the established ones.
    5.  **Plot:** You MUST follow the plot described in the 'STORY OUTLINE' section below. Do not deviate from the key plot points.
    6.  **Tone & Audience:** The story's writing style must match the specified tone: "${formData.tone}" and be appropriate for the target audience: "${formData.audience}".

    **USER'S INITIAL REQUEST (for context):**
    - Theme/Title: ${formData.title}

    ---
    **CHARACTER AND SETTING PROFILE (DO NOT CHANGE):**
    ${characterProfile}
    ---

    ---
    **STORY OUTLINE (MUST FOLLOW):**
    ${storyOutline}
    ---

    Now, generate the title and the complete story.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating full story:", error);
    throw new Error("Failed to generate the full story from Gemini API.");
  }
}