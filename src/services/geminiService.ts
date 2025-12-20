/**
 * Gemini AI Service
 *
 * Provides AI-powered features using the Google Gemini API.
 */

import { useSettingsStore } from '../stores/settingsStore';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message: string;
    code: number;
  };
}

/**
 * Call the Gemini API with a prompt
 */
async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || `API error: ${response.status}`);
  }

  const data: GeminiResponse = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('No response from Gemini');
  }

  return text;
}

/**
 * Generate a device overview/description using AI
 */
export async function generateDeviceOverview(
  deviceName: string,
  manufacturer: string,
  deviceType: string
): Promise<string | null> {
  const { settings } = useSettingsStore.getState();

  if (!settings.geminiApiKey) {
    return null;
  }

  const prompt = `Write a brief 2-3 sentence overview of the "${deviceName}" ${deviceType} by ${manufacturer}.
Focus on its key sonic characteristics, notable features, and what makes it popular for music production.
Keep it concise and informative for someone configuring MIDI controls.
Do not include any markdown formatting.`;

  try {
    const overview = await callGemini(prompt, settings.geminiApiKey);
    return overview.trim();
  } catch (error) {
    console.error('Failed to generate device overview:', error);
    return null;
  }
}

/**
 * Enrich parameter descriptions using AI
 */
export async function enrichParameterDescription(
  parameterName: string,
  deviceName: string,
  category?: string
): Promise<string | null> {
  const { settings } = useSettingsStore.getState();

  if (!settings.geminiApiKey) {
    return null;
  }

  const categoryContext = category ? ` in the ${category} section` : '';
  const prompt = `Write a one sentence description of what the "${parameterName}" parameter${categoryContext} does on a ${deviceName}.
Focus on practical sound design use. Keep it under 100 characters. No markdown.`;

  try {
    const description = await callGemini(prompt, settings.geminiApiKey);
    return description.trim();
  } catch (error) {
    console.error('Failed to enrich parameter description:', error);
    return null;
  }
}

/**
 * Check if AI features are available
 */
export function isAIAvailable(): boolean {
  const { settings } = useSettingsStore.getState();
  return !!settings.geminiApiKey;
}

/**
 * Validate the Gemini API key by making a test call
 */
export async function validateApiKey(apiKey: string): Promise<boolean> {
  try {
    await callGemini('Say "OK" if you can hear me.', apiKey);
    return true;
  } catch {
    return false;
  }
}
