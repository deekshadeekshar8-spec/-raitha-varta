import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface DiagnosisResult {
  diseaseName: string;
  cause: string;
  action: string;
  confidence: number;
  crop: string;
}

export interface ComparisonImage {
  diseaseName: string;
  imageUrl: string;
  confidence: number;
}

const COMMON_DISEASES: Record<string, ComparisonImage[]> = {
  paddy: [
    { diseaseName: 'Paddy Blast (ಹತ್ತು ರೋಗ)', imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=400', confidence: 85 },
    { diseaseName: 'Bacterial Leaf Blight', imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=400', confidence: 60 },
    { diseaseName: 'Brown Spot (ಕಂದು ಮಚ್ಚೆ)', imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=400', confidence: 45 },
    { diseaseName: 'Sheath Rot', imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=400', confidence: 30 },
  ],
  tomato: [
    { diseaseName: 'Early Blight (ಬೇಗ ಸೋಂಕು)', imageUrl: 'https://images.unsplash.com/photo-1590682680695-43b964a3ae17?q=80&w=400', confidence: 92 },
    { diseaseName: 'Late Blight (ತಡವಾದ ಸೋಂಕು)', imageUrl: 'https://images.unsplash.com/photo-1590682680695-43b964a3ae17?q=80&w=400', confidence: 75 },
    { diseaseName: 'Leaf Mold', imageUrl: 'https://images.unsplash.com/photo-1590682680695-43b964a3ae17?q=80&w=400', confidence: 40 },
    { diseaseName: 'Septoria Leaf Spot', imageUrl: 'https://images.unsplash.com/photo-1590682680695-43b964a3ae17?q=80&w=400', confidence: 25 },
  ],
  chili: [
    { diseaseName: 'Leaf Curl (ಮುದುರು ರೋಗ)', imageUrl: 'https://images.unsplash.com/photo-1588253509180-2a5cb81ba9d3?q=80&w=400', confidence: 88 },
    { diseaseName: 'Anthracnose (ಕಜ್ಜಿ ರೋಗ)', imageUrl: 'https://images.unsplash.com/photo-1588253509180-2a5cb81ba9d3?q=80&w=400', confidence: 65 },
    { diseaseName: 'Powdery Mildew', imageUrl: 'https://images.unsplash.com/photo-1588253509180-2a5cb81ba9d3?q=80&w=400', confidence: 40 },
  ],
  coconut: [
    { diseaseName: 'Bud Rot (ಸುಳಿ ಕೊಳೆತ)', imageUrl: 'https://images.unsplash.com/photo-1596700778680-334d70cd4368?q=80&w=400', confidence: 82 },
    { diseaseName: 'Leaf Spot', imageUrl: 'https://images.unsplash.com/photo-1596700778680-334d70cd4368?q=80&w=400', confidence: 55 },
  ],
  arecaNut: [
    { diseaseName: 'Fruit Rot (ಕೊಳೆ ರೋಗ)', imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=400', confidence: 90 },
    { diseaseName: 'Yellow Leaf Disease', imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=400', confidence: 70 },
  ]
};

export function getComparisonImages(crop: string): ComparisonImage[] {
  return COMMON_DISEASES[crop] || [];
}

export async function diagnoseLeaf(base64Image: string, language: 'kn' | 'en'): Promise<DiagnosisResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `You are an expert agricultural scientist. Analyze this leaf image and provide a diagnosis.
  Return the result in ${language === 'kn' ? 'Kannada' : 'English'}.
  Format the response as JSON with keys: diseaseName, cause, action, confidence, crop.
  "crop" should be one of: paddy, tomato, chili, coconut, arecaNut, ragi, etc.
  Confidence should be a number between 0 and 100.
  Be concise: max 2 sentences for action.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diseaseName: { type: Type.STRING },
            cause: { type: Type.STRING },
            action: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            crop: { type: Type.STRING }
          },
          required: ["diseaseName", "cause", "action", "confidence", "crop"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result as DiagnosisResult;
  } catch (error) {
    console.error("Diagnosis error:", error);
    throw new Error("Failed to diagnose leaf");
  }
}

export interface Tip {
  id: string;
  crop: string;
  title: string;
  content: string;
  imageUrl: string;
  isSuccessStory?: boolean;
}

const SAMPLE_TIPS: Tip[] = [
  {
    id: '1',
    crop: 'paddy',
    title: 'Seed Treatment',
    content: 'Treat seeds with Carbendazim (2g/kg) to prevent blast disease in the early stages.',
    imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=1000'
  },
  {
    id: '2',
    crop: 'coconut',
    title: 'Rhinoceros Beetle',
    content: 'Place naphthalene balls (3-4) in the youngest leaf axils to deter beetle attacks.',
    imageUrl: 'https://images.unsplash.com/photo-1596700778680-334d70cd4368?q=80&w=1000'
  },
  {
    id: '3',
    crop: 'arecaNut',
    title: 'Fruit Rot (Koleroga)',
    content: 'Spray 1% Bordeaux mixture before the onset of monsoon and repeat after 45 days.',
    imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=1000' // Placeholder
  },
  {
    id: '4',
    crop: 'ragi',
    title: 'Nursery Management',
    content: 'Mix 1kg of seeds with 2kg of fine sand and sow in small beds for uniform growth.',
    imageUrl: 'https://images.unsplash.com/photo-1594488311394-3a4418223807?q=80&w=1000'
  },
  {
    id: '5',
    crop: 'sugarcane',
    title: 'Sett Treatment',
    content: 'Soak setts in 0.1% Carbendazim for 15 minutes to prevent red rot disease.',
    imageUrl: 'https://images.unsplash.com/photo-1543364195-2c8c688849b2?q=80&w=1000'
  },
  {
    id: '6',
    crop: 'banana',
    title: 'Sucker Treatment',
    content: 'Dip the suckers in cow dung slurry and ash before planting to prevent wilt.',
    imageUrl: 'https://images.unsplash.com/photo-1528825871115-3581a5387919?q=80&w=1000'
  },
  {
    id: '7',
    crop: 'mango',
    title: 'Hopper Control',
    content: 'Spray Neem oil (3%) when flowers start to appear to control mango hoppers.',
    imageUrl: 'https://images.unsplash.com/photo-1553279768-865429fa0078?q=80&w=1000'
  },
  {
    id: '8',
    crop: 'chili',
    title: 'Leaf Curl Protection',
    content: 'Install yellow sticky traps to catch thrips and aphids that cause leaf curl.',
    imageUrl: 'https://images.unsplash.com/photo-1588253509180-2a5cb81ba9d3?q=80&w=1000'
  }
];

const SAMPLE_SUCCESS_STORIES: Tip[] = [
  {
    id: 's1',
    crop: 'tomato',
    title: 'Shivanand’s Story',
    content: 'Shivanand from Mandya reduced pest damage by 30% using pheromone traps recommended by Raitha-Varta.',
    imageUrl: 'https://images.unsplash.com/photo-1590682680695-43b964a3ae17?q=80&w=1000',
    isSuccessStory: true
  }
];

export function getMockTips(crops: string[]): Tip[] {
  const filteredTips = SAMPLE_TIPS.filter(tip => crops.includes(tip.crop));
  const successStories = SAMPLE_SUCCESS_STORIES.filter(tip => crops.includes(tip.crop));
  return [...filteredTips, ...successStories];
}
