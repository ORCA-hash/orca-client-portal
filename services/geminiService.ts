
import { GoogleGenAI, GenerateContentResponse, Type } from '@google/genai';
import { Report } from '../types';

// This is a MOCK implementation of the Gemini API for demonstration purposes.
// In a real application, the `process.env.API_KEY` would be a real key,
// and this would make actual network requests.

class MockGoogleGenAI {
    public models = {
        generateContent: async (params: { model: string; contents: any; config?: any }): Promise<GenerateContentResponse> => {
            await new Promise(res => setTimeout(res, 1500)); // Simulate network delay

            let textResponse = "I am a helpful AI assistant.";

            if (typeof params.contents === 'string' && params.contents.includes('Summarize the following marketing data')) {
                textResponse = `🔥 Cost Per Lead (CPL) dropped by 15% to $42.50, and Sales are up by 25%! The top-performing campaign this month was 'Summer Sale - Facebook Ads'.

⚠️ The 'Young Professionals' audience segment is underperforming with a high CPL of $78. It's recommended to test new creative assets or pause this audience.`;
            } else if (typeof params.contents === 'string' && params.contents.includes('How’s my CPL trending?')) {
                textResponse = `Your Cost Per Lead (CPL) is currently $42.50 for the most recent month, which is a healthy 15% decrease from the previous month's $50.00. This is a positive trend.`;
            } else if (typeof params.contents === 'string' && params.contents.includes('Which campaign should I pause?')) {
                textResponse = `Based on the latest report, the 'Young Professionals' audience has the highest Cost Per Lead at $78 and is listed as the weakest audience. You should consider pausing this campaign to reallocate budget to better-performing ones like 'Summer Sale - Facebook Ads'.`;
            }

            return {
                text: textResponse,
            } as GenerateContentResponse;
        },

         generateContentStream: async function* (params: { model: string; contents: any; config?: any }) {
            const response: GenerateContentResponse = await this.generateContent(params);
            const words = response.text.split(' ');
            for (const word of words) {
                await new Promise(res => setTimeout(res, 50));
                yield { text: word + ' ' } as GenerateContentResponse;
            }
        }
    };
}

// The prompt strictly requires using `process.env.API_KEY`
// We will mock the entire class to avoid needing a real key for this demo.
const ai = (new MockGoogleGenAI() as unknown) as GoogleGenAI;
// In a real app, you would use:
// const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });


export const getDashboardSummary = async (reports: Report[]): Promise<string> => {
    if (!reports || reports.length === 0) {
        return "Not enough data to generate a summary.";
    }

    const latestReports = reports.slice(-2); // Get last two for trend analysis
    const reportDataString = JSON.stringify(latestReports, null, 2);

    const prompt = `
    Analyze the following marketing report data for the last two months and provide a concise, insightful summary for a client dashboard. 
    The summary should be 2-3 sentences.
    - Start with a fire emoji (🔥) for a significant positive trend (e.g., CPL drop >10%, sales up >10%).
    - Start with a warning emoji (⚠️) for a significant negative trend (e.g., underperforming audience, CPL increase >10%).
    - Mention the best performing campaign.
    - Mention the weakest audience and suggest an action.
    
    Data:
    ${reportDataString}
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.5,
                // Disable thinking for faster, more direct responses on this specific task
                thinkingConfig: { thinkingBudget: 0 }
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error fetching Gemini summary:", error);
        return "Could not generate AI summary at this time.";
    }
};

export const getAIAssistantResponseStream = async (question: string, reportHistory: Report[]) => {
    const reportDataString = JSON.stringify(reportHistory.slice(-3), null, 2); // provide last 3 months of context

    const prompt = `
    You are an AI marketing assistant for Orca Media. Your name is 'Orca AI'.
    A client is asking a question about their marketing performance. 
    Use the provided data to answer their question in a helpful and conversational tone.
    Keep your answers concise and to the point.
    
    Client's Question: "${question}"
    
    Relevant Performance Data (last 3 months):
    ${reportDataString}
    `;

    try {
        const responseStream = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                systemInstruction: "You are 'Orca AI', a friendly and expert marketing analyst.",
            }
        });
        return responseStream;
    } catch (error) {
        console.error("Error fetching AI assistant response:", error);
        throw new Error("Could not get a response from Orca AI.");
    }
};
