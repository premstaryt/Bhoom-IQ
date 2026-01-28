// Simple multi-language AI model implementation
export type SupportedLanguage =
  | 'en' | 'hi' | 'bn' | 'te' | 'ta' | 'mr' | 'kn' | 'gu' | 'pa' | 'ml' | 'or' | 'ur';

export interface TrainingData {
  input: string;
  output: string;
  category: 'crop' | 'weather' | 'market' | 'disease';
  language: SupportedLanguage;
}

export interface AIModel {
  train: (data: TrainingData[]) => void;
  predict: (input: string, language: SupportedLanguage) => string;
  addExample: (example: TrainingData) => void;
  getAllData: () => TrainingData[];
  clearData: () => void;
}

export class SimpleAIModel implements AIModel {
  private trainingData: TrainingData[] = [];

  train(data: TrainingData[]): void {
    this.trainingData.push(...data);
  }

  predict(input: string, language: SupportedLanguage): string {
    // simple best-match by inclusion and length-based ranking
    const candidates = this.trainingData.filter(d => d.language === language);
    let best: TrainingData | null = null;
    let bestScore = -1;
    const normalizedInput = input.toLowerCase();

    for (const c of candidates) {
      const key = c.input.toLowerCase();
      if (normalizedInput.includes(key)) {
        // score longer matches higher
        const score = key.length;
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }
    }

    if (best) return best.output;

    // fallback: try relaxed matching (any word overlap)
    const inputWords = new Set(normalizedInput.split(/\W+/).filter(Boolean));
    let fallbackBest: TrainingData | null = null;
    let maxOverlap = 0;
    for (const c of candidates) {
      const words = c.input.toLowerCase().split(/\W+/).filter(Boolean);
      let overlap = 0;
      for (const w of words) if (inputWords.has(w)) overlap++;
      if (overlap > maxOverlap) {
        maxOverlap = overlap;
        fallbackBest = c;
      }
    }
    if (fallbackBest && maxOverlap > 0) return fallbackBest.output;

    return this.getDefaultResponse(language);
  }

  addExample(example: TrainingData): void {
    this.trainingData.push(example);
  }

  getAllData(): TrainingData[] {
    return [...this.trainingData];
  }

  clearData(): void {
    this.trainingData = [];
  }

  private getDefaultResponse(language: SupportedLanguage): string {
    const defaults: Record<SupportedLanguage, string> = {
      en: "I'll learn more about this topic soon.",
      hi: "मैं जल्द ही इस विषय के बारे में और जानूंगा।",
      bn: "আমি শীঘ্রই এই বিষয়ে আরও শিখব।",
      te: "నేను ఈ విషయంపై త్వరలో మరింత నేర్చుకుంటాను.",
      ta: "இந்த தலைப்பைப் பற்றி விரைவில் மேலும் கற்பேன்.",
      mr: "मी लवकरच या विषयाबद्दल अधिक जाणून घेईन.",
      kn: "ನಾನು ಶೀಘ್ರದಲ್ಲೇ ಈ ವಿಷಯದ ಬಗ್ಗೆ ಹೆಚ್ಚು ತಿಳಿಯುತ್ತೇನೆ.",
      gu: "હું ટૂંક સમયમાં આ વિષય વિશે વધુ શીખીશ.",
      pa: "ਮੈਂ ਜਲਦੀ ਹੀ ਇਸ ਵਿਸ਼ੇ ਬਾਰੇ ਹੋਰ ਸਿੱਖਾਂਗਾ।",
      ml: "ഞാൻ ഉടൻ ഈ വിഷയത്തെക്കുറിച്ച് കൂടുതൽ പഠിക്കും.",
      or: "ମୁଁ ଶୀଘ୍ର ଏହି ବିଷୟ ସମ୍ପର୍କରେ ଅଧିକ ଶିଖିବି।",
      ur: "میں جلد ہی اس موضوع کے بارے میں مزید سیکھوں گا۔"
    };
    return defaults[language] || defaults.en;
  }
}
