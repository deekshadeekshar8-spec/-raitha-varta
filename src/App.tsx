/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sprout, 
  Leaf, 
  MapPin, 
  ChevronRight, 
  Camera, 
  Filter, 
  ArrowLeft,
  Check,
  Languages,
  X,
  RefreshCcw,
  BookOpen,
  Volume2,
  Square,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  ShoppingBag
} from 'lucide-react';
import { getTranslation, cn } from './lib/utils';
import { Language, TranslationKey } from './lib/translations';
import { 
  diagnoseLeaf, 
  Tip, 
  getMockTips, 
  DiagnosisResult, 
  getComparisonImages, 
  ComparisonImage 
} from './lib/gemini';

type AppState = 'splash' | 'onboarding' | 'dashboard' | 'diagnosis';

const CROP_CALENDAR = {
  paddy: [
    { type: 'sowing', months: 'Jun - Jul' },
    { type: 'fertilizing', months: 'Aug - Sep' },
    { type: 'harvesting', months: 'Nov - Dec' },
  ],
  arecaNut: [
    { type: 'fertilizing', months: 'May - Jun' },
    { type: 'fertilizing', months: 'Sep - Oct' },
    { type: 'harvesting', months: 'Dec - Mar' },
  ],
  coconut: [
    { type: 'fertilizing', months: 'May - Jun' },
    { type: 'fertilizing', months: 'Sep - Oct' },
    { type: 'harvesting', months: 'Every 60 days' },
  ],
  tomato: [
    { type: 'sowing', months: 'Jun or Oct' },
    { type: 'fertilizing', months: 'Every 20 days' },
    { type: 'harvesting', months: 'Sep or Jan' },
  ],
  ragi: [
    { type: 'sowing', months: 'Jun - Jul' },
    { type: 'fertilizing', months: 'Aug - Sep' },
    { type: 'harvesting', months: 'Oct - Nov' },
  ],
  sugarcane: [
    { type: 'sowing', months: 'Jan - Feb' },
    { type: 'fertilizing', months: 'Apr - May' },
    { type: 'harvesting', months: 'Dec - Jan' },
  ],
  banana: [
    { type: 'sowing', months: 'Jun - Jul' },
    { type: 'fertilizing', months: 'Every 3 months' },
    { type: 'harvesting', months: 'After 12 months' },
  ],
  maize: [
    { type: 'sowing', months: 'Jun - Jul' },
    { type: 'fertilizing', months: 'Aug - Sep' },
    { type: 'harvesting', months: 'Oct - Nov' },
  ],
  mango: [
    { type: 'fertilizing', months: 'Sep - Oct' },
    { type: 'harvesting', months: 'Apr - Jun' },
  ],
  chili: [
    { type: 'sowing', months: 'Jun - Jul' },
    { type: 'fertilizing', months: 'Aug - Oct' },
    { type: 'harvesting', months: 'Dec - Jan' },
  ],
  pigeonPea: [
    { type: 'sowing', months: 'Jun - Jul' },
    { type: 'harvesting', months: 'Dec - Jan' },
  ],
  sunflower: [
    { type: 'sowing', months: 'Jun - Aug' },
    { type: 'harvesting', months: 'Oct - Dec' },
  ],
};

const MARKET_DATA = [
  { market: 'KR Market, Bengaluru', crop: 'tomato', price: '₹1,200 - ₹1,500', trend: 'up' },
  { market: 'Hassan Mandi', crop: 'tomato', price: '₹1,100 - ₹1,350', trend: 'down' },
  { market: 'Shimoga Yard', crop: 'arecaNut', price: '₹42,500 - ₹45,000', trend: 'up' },
  { market: 'Mandya Market', crop: 'paddy', price: '₹2,200 - ₹2,450', trend: 'neutral' },
  { market: 'Mysuru Mandi', crop: 'ragi', price: '₹3,400 - ₹3,600', trend: 'up' },
  { market: 'Tumkur Market', crop: 'coconut', price: '₹1,500 - ₹1,750', trend: 'down' },
  { market: 'Chikmagalur Yard', crop: 'coffee', price: '₹12,400 - ₹13,000', trend: 'up' },
  { market: 'Bellary Market', crop: 'maize', price: '₹1,800 - ₹2,050', trend: 'neutral' },
  { market: 'Belagavi Mandi', crop: 'sugarcane', price: '₹3,000 - ₹3,200', trend: 'up' },
  { market: 'Dharwad Market', crop: 'chili', price: '₹15,000 - ₹18,000', trend: 'up' },
  { market: 'Kolar Mandi', crop: 'mango', price: '₹4,000 - ₹6,000', trend: 'down' },
  { market: 'Raichur Yard', crop: 'cotton', price: '₹7,200 - ₹7,800', trend: 'neutral' },
  { market: 'Gadag Market', crop: 'onion', price: '₹800 - ₹1,200', trend: 'down' },
  { market: 'Haveri Mandi', crop: 'banana', price: '₹2,500 - ₹3,000', trend: 'up' },
];

const ALL_CROPS = [
  'paddy', 'arecaNut', 'coconut', 'tomato', 'ragi', 'sugarcane', 'maize', 
  'coffee', 'groundnut', 'cotton', 'onion', 'banana', 'mango', 'chili', 
  'pigeonPea', 'jowar', 'pepper', 'ginger', 'turmeric', 'sunflower', 
  'soybean', 'tobacco', 'garlic', 'brinjal', 'potato'
];

export default function App() {
  const [appState, setAppState] = useState<AppState>('splash');
  const [language, setLanguage] = useState<Language>('kn');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['paddy', 'ragi', 'tomato']);
  const [activeTab, setActiveTab] = useState<'tips' | 'expert' | 'calendar' | 'mandi'>('tips');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [tips, setTips] = useState<Tip[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Smart Features state
  const [weather] = useState({ temp: 28, condition: 'sunny', recommendation: 'sunnyAdvice' as TranslationKey });
  
  // Diagnosis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisResult | null>(null);
  const [comparisonImages, setComparisonImages] = useState<ComparisonImage[]>([]);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = (key: TranslationKey) => getTranslation(language, key);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppState('onboarding');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setTips(getMockTips(selectedCrops));
    setCurrentIndex(0);
  }, [selectedCrops]);

  const handleCapture = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const cleanBase64 = base64.split(',')[1];
        setPreviewImage(base64);
        setIsAnalyzing(true);
        try {
          const result = await diagnoseLeaf(cleanBase64, language);
          setDiagnosisResult(result);
          if (result && result.diseaseName) {
            const comparisons = getComparisonImages(result.diseaseName, language);
            setComparisonImages(comparisons);
          }
        } catch (error) {
          alert("Error analyzing image. Please try again.");
        } finally {
          setIsAnalyzing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleCrop = (crop: string) => {
    setSelectedCrops(prev => 
      prev.includes(crop) ? prev.filter(c => c !== crop) : [...prev, crop]
    );
  };

  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'kn' ? 'kn-IN' : 'en-US';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    speechRef.current = utterance;
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  if (appState === 'splash') {
    return (
      <div className="fixed inset-0 bg-soil flex flex-col items-center justify-center text-paper overflow-hidden">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="relative">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              className="absolute -inset-16 bg-harvest-gold/20 rounded-full blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute -inset-4 bg-terra/20 rounded-full blur-xl"
            />
            <div className="bg-terra p-6 rounded-[2.5rem] shadow-2xl relative z-10 transform -rotate-6">
              <Sprout className="w-20 h-20 text-harvest-gold" />
            </div>
          </div>
        </motion.div>
        
        <div className="mt-12 flex flex-col items-center">
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-5xl font-black tracking-tight mb-2 font-serif text-harvest-gold"
          >
            {language === 'kn' ? 'ರೈತ-ವಾರ್ತೆ' : 'Raitha-Varta'}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            transition={{ delay: 0.8 }}
            className="text-paper/60 font-black tracking-[0.2em] uppercase text-[10px]"
          >
            {language === 'kn' ? 'ಕೃಷಿ ಜ್ಞಾನದ ಕ್ರಾಂತಿ' : 'Revolutionizing Agriculture'}
          </motion.p>
        </div>

        <motion.div 
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 1, duration: 1.5 }}
          className="absolute bottom-20 left-10 right-10 h-0.5 bg-paper/10 origin-left"
        >
          <motion.div animate={{ x: ['0%', '100%'], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="w-20 h-full bg-harvest-gold shadow-[0_0_10px_#F5C249]" />
        </motion.div>
      </div>
    );
  }

  if (appState === 'onboarding') {
    return (
      <div className="min-h-screen bg-paper p-8 flex flex-col pt-16">
        <div className="flex-1">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 20 }}
            className="mb-12"
          >
            <span className="text-terra font-black uppercase tracking-[0.3em] text-[10px] mb-2 block">
              {t('welcome')}
            </span>
            <h2 className="text-6xl font-black text-soil leading-[0.85] tracking-tighter">
              {t('onboarding')}
            </h2>
          </motion.div>

          <div className="space-y-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <p className="text-[10px] font-black text-soil/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Languages className="w-4 h-4 text-terra" />
                {t('selectLanguage')}
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setLanguage('kn')}
                  className={cn(
                    "p-6 rounded-[2.5rem] border-2 transition-all text-left flex flex-col group",
                    language === 'kn' ? "border-terra bg-terra text-paper shadow-xl transform scale-105" : "border-soil/5 bg-white text-soil/60 hover:border-terra/30"
                  )}
                >
                  <span className="text-3xl font-black font-serif">ಕನ್ನಡ</span>
                  <span className={cn("text-[10px] font-black uppercase tracking-widest mt-1", language === 'kn' ? "text-harvest-gold" : "text-soil/40")}>Kannada</span>
                </button>
                <button
                  onClick={() => setLanguage('en')}
                  className={cn(
                    "p-6 rounded-[2.5rem] border-2 transition-all text-left flex flex-col group",
                    language === 'en' ? "border-terra bg-terra text-paper shadow-xl transform scale-105" : "border-soil/5 bg-white text-soil/60 hover:border-terra/30"
                  )}
                >
                  <span className="text-3xl font-black font-serif">English</span>
                  <span className={cn("text-[10px] font-black uppercase tracking-widest mt-1", language === 'en' ? "text-harvest-gold" : "text-soil/40")}>ಇಂಗ್ಲಿಷ್</span>
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <p className="text-[10px] font-black text-soil/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Sprout className="w-4 h-4 text-terra" />
                {t('selectCrops')}
              </p>
              <div className="grid grid-cols-2 gap-3 max-h-[30vh] overflow-y-auto pr-3 custom-scrollbar">
                {ALL_CROPS.map((crop) => (
                  <button
                    key={crop}
                    onClick={() => toggleCrop(crop)}
                    className={cn(
                      "p-4 rounded-[1.5rem] border-2 transition-all flex items-center justify-between group",
                      selectedCrops.includes(crop) 
                        ? "border-terra bg-terra text-paper shadow-md" 
                        : "border-soil/5 bg-white text-soil hover:border-terra/20"
                    )}
                  >
                    <span className="font-black text-[11px] uppercase tracking-tight">{t(crop as TranslationKey)}</span>
                    {selectedCrops.includes(crop) ? <Check className="w-4 h-4 text-harvest-gold" /> : <div className="w-4 h-4 rounded-full border-2 border-soil/10 group-hover:border-terra/30" />}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        <div className="pt-8 bg-paper">
          <button
            onClick={() => setAppState('dashboard')}
            className="group w-full bg-soil text-paper py-6 rounded-[3rem] font-black text-xl flex items-center justify-center gap-4 shadow-2xl active:scale-[0.98] transition-all overflow-hidden relative"
          >
            <motion.div 
              className="absolute inset-x-0 bottom-0 h-1 bg-harvest-gold origin-left"
              initial={{ scaleX: 0 }}
              whileHover={{ scaleX: 1 }}
            />
            {t('start')}
            <div className="bg-paper/10 p-2 rounded-full group-hover:bg-harvest-gold group-hover:text-soil transition-colors">
              <ChevronRight className="w-6 h-6" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper flex flex-col max-w-md mx-auto relative shadow-[0_0_80px_rgba(61,43,31,0.1)] overflow-hidden font-sans text-soil">
      {/* Dynamic Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[40%] bg-harvest-gold/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-5%] left-[-10%] w-[50%] h-[30%] bg-terra/5 rounded-full blur-[100px]" />
      </div>

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-xl p-6 sticky top-0 z-40 shrink-0 border-b border-soil/5">
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-4">
            <motion.div 
              whileTap={{ rotate: -15, scale: 0.9 }}
              className="bg-terra p-3 rounded-2xl shadow-xl shadow-terra/20 transform -rotate-3"
            >
              <Sprout className="w-6 h-6 text-harvest-gold" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-black leading-none tracking-tight font-serif text-soil italic uppercase">
                {t('appName')}
              </h1>
              <div className="flex items-center text-[10px] text-soil/40 font-black uppercase tracking-[0.2em] gap-1.5 mt-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-terra animate-pulse" />
                Bengaluru, KA
              </div>
            </div>
          </div>
          <motion.button 
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsFilterOpen(true)}
            className="p-3.5 bg-paper rounded-full text-soil shadow-sm border border-soil/5 hover:bg-white transition-all"
          >
            <Filter className="w-5 h-5" />
          </motion.button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden flex flex-col z-10">
        {/* Weather Status Bar */}
        <div className="px-6 pt-6 shrink-0">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-soil text-paper rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-harvest-gold/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-harvest-gold/20 transition-colors" />
            
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-5">
                <div className="bg-paper/10 p-4 rounded-3xl backdrop-blur-md border border-paper/10">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
                  >
                    <RefreshCcw className="w-8 h-8 text-harvest-gold" />
                  </motion.div>
                </div>
                <div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-4xl font-black tracking-tighter font-serif text-harvest-gold italic">{weather.temp}°</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-paper/40 italic">Celcius</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-harvest-gold shadow-[0_0_8px_#F5C249]" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-paper/60">{t('today')}</span>
                  </div>
                </div>
              </div>

              <div className="max-w-[120px] text-right">
                <p className="text-[11px] font-serif italic font-medium leading-relaxed text-paper/90">
                  “{t(weather.recommendation)}”
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'tips' ? (
            <motion.div 
              key="tips"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 p-6 flex flex-col pt-4 overflow-y-auto custom-scrollbar"
            >
              <div className="relative mb-8">
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-terra mb-2 block">{t('dailyTips')}</span>
                <h2 className="text-5xl font-black text-soil leading-none tracking-tighter font-serif italic">{t('tagline')}</h2>
              </div>

              <div className="space-y-10 pb-10">
                {tips.length > 0 ? (
                  tips.map((tip, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="group relative"
                    >
                      {/* Oversized Index Number */}
                      <div className="absolute -top-6 -left-2 text-7xl font-black font-serif text-soil/5 pointer-events-none select-none">
                        {String(idx + 1).padStart(2, '0')}
                      </div>

                      <div className="relative bg-white rounded-[3rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all border border-soil/5 group-hover:scale-[1.02]">
                        <div className="relative h-64 overflow-hidden">
                          <img src={tip.imageUrl} alt={tip.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                          <div className="absolute inset-0 bg-gradient-to-t from-soil/80 via-transparent to-transparent" />
                          <div className="absolute bottom-6 left-6 right-6">
                            <span className="bg-harvest-gold text-soil px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest mb-2 inline-block">
                              {t(tip.crop as TranslationKey)}
                            </span>
                            <h3 className="text-3xl font-black text-paper leading-none tracking-tighter font-serif italic">
                              {tip.title}
                            </h3>
                          </div>
                        </div>

                        <div className="p-8">
                          <p className="text-xl text-soil/70 leading-relaxed font-serif italic mb-8">
                            {tip.content}
                          </p>

                          <div className="flex gap-3">
                            <motion.button 
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleSpeak(`${tip.title}. ${tip.content}`)}
                              className={cn(
                                "flex-1 py-4 rounded-2xl flex items-center justify-center gap-3 transition-all text-[10px] font-black uppercase tracking-widest border-2",
                                isSpeaking 
                                  ? "bg-terra border-terra text-white shadow-lg" 
                                  : "bg-white border-soil/5 text-soil hover:border-terra hover:text-terra"
                              )}
                            >
                              {isSpeaking ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
                              {isSpeaking ? t('stop') : t('listen')}
                            </motion.button>
                            <motion.button 
                              whileTap={{ scale: 0.95 }}
                              className="p-4 bg-soil text-paper rounded-2xl shadow-xl hover:bg-terra transition-colors"
                            >
                              <BookOpen className="w-5 h-5" />
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="py-20 text-center opacity-20 italic font-serif text-2xl">
                    No wisdom available yet...
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'mandi' ? (
            <motion.div 
              key="mandi"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 p-6 flex flex-col overflow-y-auto custom-scrollbar"
            >
              <div className="mb-10">
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-terra mb-2 block">{t('mandiPrice')}</span>
                <h2 className="text-5xl font-black text-soil leading-none tracking-tighter font-serif italic uppercase">Market Pulse</h2>
              </div>

              <div className="grid grid-cols-1 gap-4 pb-10">
                {MARKET_DATA.filter(item => selectedCrops.includes(item.crop)).map((item, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-soil/5 relative overflow-hidden group hover:shadow-xl transition-all"
                  >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-soil/5 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-150" />
                    
                    <div className="relative z-10 flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-[9px] font-black bg-soil text-harvest-gold px-3 py-1 rounded-full uppercase tracking-widest">
                            {t(item.crop as TranslationKey)}
                          </span>
                        </div>
                        <p className="text-xs font-black text-soil/30 uppercase tracking-[0.1em] mb-1">{item.market}</p>
                        <div className="flex items-baseline gap-2">
                          <p className="text-4xl font-black text-soil font-serif italic">{item.price.split(' - ')[0]}</p>
                          <p className="text-[10px] font-black text-soil/20 uppercase tracking-widest">Quintal</p>
                        </div>
                      </div>

                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-lg",
                        item.trend === 'up' ? "bg-green-500 text-white rotate-6" :
                        item.trend === 'down' ? "bg-terra text-white -rotate-6" : "bg-soil/10 text-soil"
                      )}>
                        {item.trend === 'up' && <TrendingUp className="w-6 h-6" />}
                        {item.trend === 'down' && <TrendingDown className="w-6 h-6" />}
                        {item.trend === 'neutral' && <div className="w-5 h-1 bg-current rounded-full" />}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ) : activeTab === 'calendar' ? (
            <motion.div 
              key="calendar"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1 p-6 flex flex-col overflow-y-auto custom-scrollbar"
            >
              <div className="mb-12 relative">
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-terra mb-2 block">{t('cropCalendar')}</span>
                <h2 className="text-6xl font-black text-soil leading-[0.8] tracking-tighter font-serif uppercase">The Cycle</h2>
              </div>

              <div className="space-y-12 pb-10">
                {selectedCrops.map((cropId) => (
                  <div key={cropId} className="relative">
                    {/* Oversized Background Letter */}
                    <div className="absolute -top-10 -right-4 text-[10rem] font-black font-serif text-soil/[0.03] select-none pointer-events-none uppercase">
                      {t(cropId as TranslationKey).charAt(0)}
                    </div>

                    <div className="relative group">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="bg-soil text-harvest-gold p-3 rounded-2xl shadow-xl transform group-hover:rotate-12 transition-transform">
                          <Sprout className="w-6 h-6" />
                        </div>
                        <h3 className="text-3xl font-black text-soil font-serif uppercase tracking-tight italic">{t(cropId as TranslationKey)}</h3>
                      </div>
                      
                      <div className="grid grid-cols-1 gap-3">
                        {CROP_CALENDAR[cropId as keyof typeof CROP_CALENDAR]?.map((event: any, i: number) => (
                          <motion.div 
                            key={i} 
                            whileHover={{ x: 10 }}
                            className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-soil/5 flex items-center justify-between group/event"
                          >
                            <div className="flex items-center gap-4">
                              <div className={cn(
                                "w-2 h-10 rounded-full",
                                event.type === 'sowing' ? "bg-terra" :
                                event.type === 'fertilizing' ? "bg-harvest-gold" : "bg-soil"
                              )} />
                              <div>
                                <p className="text-[9px] font-black uppercase tracking-widest text-soil/30 mb-0.5">{t(event.type as TranslationKey)}</p>
                                <p className="text-lg font-black text-soil font-serif italic">{event.months}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-soil/10 group-hover/event:text-terra transition-colors" />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="expert"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="flex-1 p-6 flex flex-col"
            >
              <div className="bg-white rounded-[3.5rem] p-8 shadow-2xl border-8 border-white flex-1 flex flex-col relative overflow-hidden group">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(212,85,45,0.05),transparent_60%)]" />
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} />

                {!previewImage ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center relative z-10">
                    <motion.div 
                      animate={{ y: [0, -10, 0] }}
                      transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                      className="w-32 h-32 bg-soil text-harvest-gold rounded-[2.5rem] flex items-center justify-center mb-10 shadow-2xl border border-white/10"
                    >
                      <Camera className="w-14 h-14" />
                    </motion.div>
                    
                    <span className="text-terra font-black uppercase tracking-[0.6em] text-[8px] mb-4">{t('diagnosisTitle')}</span>
                    <h2 className="text-6xl font-black text-soil mb-6 leading-[0.8] tracking-tighter font-serif uppercase italic">
                      Scan <br className="hidden" /> Leaf
                    </h2>
                    <p className="text-soil/40 mb-12 max-w-[200px] text-sm font-black uppercase tracking-widest leading-relaxed">
                      AI Powered Disease Detection System v.1.0
                    </p>
                    
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full bg-terra text-white py-6 rounded-[2.5rem] font-black text-xl flex items-center justify-center gap-4 shadow-2xl shadow-terra/30 transition-all border-b-4 border-black/10"
                    >
                      <Camera className="w-7 h-7" />
                      {t('capturePhoto')}
                    </motion.button>
                    <input 
                      type="file" 
                      accept="image/*" 
                      capture="environment"
                      ref={fileInputRef}
                      onChange={handleCapture}
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col relative z-20">
                    <div className="relative w-full aspect-square rounded-[2.5rem] overflow-hidden mb-8 shadow-2xl border-4 border-white">
                      <img src={previewImage} alt="Capture" className="w-full h-full object-cover" />
                      
                      {isAnalyzing && (
                        <div className="absolute inset-0 bg-soil/90 backdrop-blur-xl flex flex-col items-center justify-center text-white p-10">
                          <motion.div 
                            animate={{ rotate: 360 }} 
                            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                            className="w-20 h-20 border-4 border-white/10 border-t-harvest-gold rounded-full mb-8"
                          />
                          <p className="font-black text-2xl tracking-[0.2em] font-serif italic uppercase text-center">{t('analyzing')}</p>
                          <p className="text-[10px] text-white/40 uppercase tracking-[0.4em] mt-4">Consulting Gemini Knowledge Base</p>
                        </div>
                      )}
                    </div>
                    
                    {diagnosisResult && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex-1 text-left overflow-y-auto custom-scrollbar"
                      >
                        <div className="grid grid-cols-2 gap-3 mb-8">
                          <div className="bg-paper p-5 rounded-[2rem] border border-soil/5">
                            <p className="text-[8px] font-black text-soil/20 uppercase tracking-[0.2em] mb-1">Confidence</p>
                            <p className="text-3xl font-black text-soil font-serif italic">{diagnosisResult.confidence}%</p>
                          </div>
                          <div className="bg-soil p-5 rounded-[2rem]">
                            <p className="text-[8px] font-black text-paper/40 uppercase tracking-[0.2em] mb-1">Status</p>
                            <p className="text-xl font-black text-harvest-gold font-serif italic uppercase">{t('accurate')}</p>
                          </div>
                        </div>

                        <div className="space-y-10 pb-10">
                          <div className="relative">
                            <div className="absolute -left-4 top-0 w-1 h-12 bg-terra rounded-full" />
                            <label className="text-soil/20 text-[10px] font-black uppercase tracking-[0.3em] block mb-2">{t('diseaseName')}</label>
                            <p className="text-4xl font-black text-soil leading-none font-serif italic uppercase">{diagnosisResult.diseaseName}</p>
                          </div>
                          
                          <div className="bg-white p-8 rounded-[3rem] border border-soil/5 shadow-sm">
                            <label className="text-soil/20 text-[10px] font-black uppercase tracking-[0.3em] block mb-3">{t('action')}</label>
                            <p className="text-2xl font-black text-soil leading-tight font-serif italic text-terra">{diagnosisResult.action}</p>
                          </div>

                          {/* Verification Carousel */}
                          {comparisonImages.length > 0 && (
                            <div className="mt-8">
                              <label className="text-soil/20 text-[9px] font-black uppercase tracking-[0.3em] block mb-4">Visual Assessment</label>
                              <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
                                {comparisonImages.map((img, i) => (
                                  <motion.div 
                                    key={i}
                                    whileHover={{ y: -5 }}
                                    className="shrink-0 w-48 snap-start"
                                  >
                                    <div className="relative aspect-square rounded-[2rem] overflow-hidden border-2 border-soil/5 mb-3 shadow-md">
                                      <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                                      <div className="absolute bottom-2 left-2 right-2 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full border border-soil/5">
                                        <p className="text-[8px] text-soil font-black uppercase tracking-widest text-center">{img.confidence}% Likelihood</p>
                                      </div>
                                    </div>
                                    <p className="text-[10px] font-black text-soil/60 uppercase tracking-tight text-center italic">{img.label}</p>
                                  </motion.div>
                                ))}
                              </div>
                            </div>
                          )}

                          <button 
                            onClick={() => {
                              setPreviewImage(null);
                              setDiagnosisResult(null);
                            }}
                            className="w-full py-5 rounded-[2rem] border-2 border-soil/5 text-soil/40 font-black uppercase tracking-widest text-xs hover:border-terra hover:text-terra transition-all"
                          >
                            New Scan
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className="shrink-0 z-50 px-6 pb-10 pt-4 bg-white/40 backdrop-blur-2xl border-t border-soil/5">
        <div className="grid grid-cols-4 gap-2 bg-soil p-2 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
          
          <button
            onClick={() => setActiveTab('tips')}
            className={cn(
              "flex flex-col items-center py-4 rounded-[2rem] transition-all gap-1.5 relative group",
              activeTab === 'tips' ? "text-soil" : "text-paper/40 hover:text-paper/60"
            )}
          >
            {activeTab === 'tips' && (
              <motion.div 
                layoutId="nav-pill" 
                className="absolute inset-0 bg-harvest-gold rounded-[2rem] shadow-lg"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <Leaf className={cn("w-5 h-5 z-10 transition-transform group-active:scale-90", activeTab === 'tips' ? "fill-soil/20" : "")} />
            <span className="text-[8px] font-black uppercase tracking-[0.2em] z-10">{t('dailyTips')}</span>
          </button>

          <button
            onClick={() => setActiveTab('calendar')}
            className={cn(
              "flex flex-col items-center py-4 rounded-[2rem] transition-all gap-1.5 relative group",
              activeTab === 'calendar' ? "text-soil" : "text-paper/40 hover:text-paper/60"
            )}
          >
            {activeTab === 'calendar' && (
              <motion.div 
                layoutId="nav-pill" 
                className="absolute inset-0 bg-harvest-gold rounded-[2rem] shadow-lg"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <CalendarDays className={cn("w-5 h-5 z-10 transition-transform group-active:scale-90", activeTab === 'calendar' ? "fill-soil/20" : "")} />
            <span className="text-[8px] font-black uppercase tracking-[0.2em] z-10">{t('cropCalendar')}</span>
          </button>

          <button
            onClick={() => setActiveTab('mandi')}
            className={cn(
              "flex flex-col items-center py-4 rounded-[2rem] transition-all gap-1.5 relative group",
              activeTab === 'mandi' ? "text-soil" : "text-paper/40 hover:text-paper/60"
            )}
          >
            {activeTab === 'mandi' && (
              <motion.div 
                layoutId="nav-pill" 
                className="absolute inset-0 bg-harvest-gold rounded-[2rem] shadow-lg"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <ShoppingBag className={cn("w-5 h-5 z-10 transition-transform group-active:scale-90", activeTab === 'mandi' ? "fill-soil/20" : "")} />
            <span className="text-[8px] font-black uppercase tracking-[0.2em] z-10">{t('mandiPrice')}</span>
          </button>

          <button
            onClick={() => setActiveTab('expert')}
            className={cn(
              "flex flex-col items-center py-4 rounded-[2rem] transition-all gap-1.5 relative group",
              activeTab === 'expert' ? "text-soil" : "text-paper/40 hover:text-paper/60"
            )}
          >
            {activeTab === 'expert' && (
              <motion.div 
                layoutId="nav-pill" 
                className="absolute inset-0 bg-harvest-gold rounded-[2rem] shadow-lg"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <Camera className={cn("w-5 h-5 z-10 transition-transform group-active:scale-90", activeTab === 'expert' ? "fill-soil/20" : "")} />
            <span className="text-[8px] font-black uppercase tracking-[0.2em] z-10">{t('expertAsk')}</span>
          </button>
        </div>
      </nav>

      {/* Filter Modal */}
      {isFilterOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-soil/60 backdrop-blur-sm flex items-end justify-center"
        >
          <motion.div 
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            className="bg-paper w-full max-w-md rounded-t-[3.5rem] p-10 pb-12 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-terra/5 rounded-full -mr-16 -mt-16" />
            
            <div className="flex justify-between items-center mb-10 relative z-10">
              <h3 className="text-4xl font-black text-soil leading-none tracking-tighter font-serif">{t('filter')}</h3>
              <button 
                onClick={() => setIsFilterOpen(false)}
                className="p-4 bg-white rounded-full text-soil shadow-sm border border-soil/5 active:scale-95 transition-all"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-10 relative z-10">
              <div>
                <p className="text-[10px] font-black text-soil/30 uppercase tracking-[0.3em] mb-4">{t('selectLanguage')}</p>
                <div className="grid grid-cols-2 gap-4">
                  {['kn', 'en'].map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setLanguage(lang as Language)}
                      className={cn(
                        "p-5 rounded-[2rem] border-2 font-black transition-all font-serif text-2xl",
                        language === lang ? "border-terra bg-terra text-paper shadow-xl" : "border-soil/5 bg-white text-soil/40"
                      )}
                    >
                      {lang === 'kn' ? 'ಕನ್ನಡ' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-black text-soil/30 uppercase tracking-[0.3em] mb-4">{t('selectCrops')}</p>
                <div className="grid grid-cols-2 gap-3 max-h-[30vh] overflow-y-auto pr-3 custom-scrollbar">
                  {ALL_CROPS.map((crop) => (
                    <button
                      key={crop}
                      onClick={() => toggleCrop(crop)}
                      className={cn(
                        "p-4 rounded-3xl border-2 font-black transition-all text-left flex items-center justify-between uppercase text-[11px] tracking-tight",
                        selectedCrops.includes(crop) 
                          ? "border-terra bg-terra text-paper shadow-md" 
                          : "border-soil/5 bg-white text-soil/60"
                      )}
                    >
                      <span>{t(crop as TranslationKey)}</span>
                      {selectedCrops.includes(crop) ? <Check className="w-4 h-4 text-sun" /> : <div className="w-4 h-4 rounded-full border border-soil/10" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsFilterOpen(false)}
              className="mt-12 w-full bg-soil text-paper py-6 rounded-[2.5rem] font-black text-xl shadow-2xl active:scale-[0.98] transition-transform hover:bg-terra"
            >
              {language === 'kn' ? 'ಸರಿ' : 'Apply Settings'}
            </button>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
