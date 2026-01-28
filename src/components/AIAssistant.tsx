import { motion } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Send, Mic, Camera, Bot, User, Upload } from "lucide-react";
import { ScrollArea } from "../ui/scroll-area";
import { SupportedLanguage, useTranslation } from "../utils/translations";
import { useAIChatTranslation } from "../utils/aiChatTranslations";
import { SimpleAIModel, TrainingData } from "../utils/aiModel";
import { trainingData } from "../data/trainingData";

interface Message {
  id: number;
  text?: string;
  sender: 'user' | 'ai';
  language?: SupportedLanguage;
  timestamp: Date;
  type?: 'text' | 'image' | 'voice';
  mediaUrl?: string;
}

interface AIAssistantProps {
  currentLanguage: SupportedLanguage;
}

const getInitialMessages = (language: SupportedLanguage, getGreeting: (lang: SupportedLanguage) => string): Message[] => [
  {
    id: 1,
    text: getGreeting(language),
    sender: 'ai',
    language: language,
    timestamp: new Date(),
    type: 'text'
  }
];

export function AIAssistant({ currentLanguage }: AIAssistantProps) {
  const { t, getSupportedLanguages } = useTranslation();
  const { act, getGreeting } = useAIChatTranslation();
  const [messages, setMessages] = useState<Message[]>(() => getInitialMessages(currentLanguage, getGreeting));
  const [inputText, setInputText] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>(currentLanguage);
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  // Hidden file inputs
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // AI Model (persistent)
  const aiModelRef = useRef<SimpleAIModel | null>(null);

  useEffect(() => {
    if (!aiModelRef.current) {
      const model = new SimpleAIModel();
      // train with imported trainingData if available
      if (Array.isArray(trainingData) && trainingData.length > 0) {
        model.train(trainingData as TrainingData[]);
      }
      aiModelRef.current = model;
    }
  }, []);

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now(),
      text: inputText,
      sender: 'user',
      language: selectedLanguage,
      timestamp: new Date(),
      type: 'text'
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    const aiModel = aiModelRef.current;
    const response = aiModel ? aiModel.predict(inputText, selectedLanguage) : "AI model not ready.";

    setTimeout(() => {
      const aiResponse: Message = {
        id: Date.now() + 1,
        text: response,
        sender: 'ai',
        language: selectedLanguage,
        timestamp: new Date(),
        type: 'text'
      };
      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1000);
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const newMessage: Message = {
      id: Date.now(),
      sender: 'user',
      timestamp: new Date(),
      type: 'image',
      mediaUrl: url
    };
    setMessages(prev => [...prev, newMessage]);

    e.target.value = "";
  };

  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const newMessage: Message = {
      id: Date.now(),
      sender: 'user',
      timestamp: new Date(),
      type: 'image',
      mediaUrl: url
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleMicClick = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunks.current = [];

      recorder.ondataavailable = e => {
        audioChunks.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: "audio/webm" });
        const audioUrl = URL.createObjectURL(blob);

        const newMessage: Message = {
          id: Date.now(),
          sender: 'user',
          timestamp: new Date(),
          type: 'voice',
          mediaUrl: audioUrl
        };
        setMessages(prev => [...prev, newMessage]);
      };

      recorder.start();
      setIsRecording(true);
    } catch (error) {
      alert("Microphone access denied or not supported.");
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, #f8f9f5 0%, #e8f3e8 100%)' }}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-gradient-to-r from-green-600 to-green-500 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg">{act('aiAssistant', selectedLanguage)}</h2>
              <p className="text-sm text-green-100">{t('appSubtitle', selectedLanguage)}</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Chat Area */}
      <div className="flex-1 p-4">
        <ScrollArea className="h-96">
          <div className="space-y-4">
            {messages.map((message) => (
              <motion.div key={message.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex items-start space-x-2 max-w-xs ${message.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${message.sender === 'user' ? 'bg-blue-500 text-white' : 'bg-gradient-to-r from-green-400 to-green-600 text-white'}`}>
                    {message.sender === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                  </div>
                  <div className={`p-3 rounded-2xl ${message.sender === 'user' ? 'bg-blue-500 text-white' : 'bg-white shadow-lg border border-green-200/50'}`}>
                    {message.type === 'text' && <p className="text-sm">{message.text}</p>}
                    {message.type === 'image' && <img src={message.mediaUrl} alt="upload" className="rounded-lg max-w-[180px]" />}
                    {message.type === 'voice' && <audio controls src={message.mediaUrl} className="mt-2" />}
                    <p className="text-xs mt-1 text-gray-400">{formatTime(message.timestamp)}</p>
                  </div>
                </div>
              </motion.div>
            ))}
            {isTyping && <div className="text-gray-500 italic">AI is typing...</div>}
          </div>
        </ScrollArea>
      </div>

      {/* Input Area */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-4 bg-white/80 backdrop-blur-sm border-t">
        {/* Quick Actions */}
        <div className="flex justify-center space-x-2 mb-4">
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => cameraInputRef.current?.click()}>
            <Camera className="w-4 h-4 mr-1" />
            Camera
          </Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={handleMicClick}>
            <Mic className="w-4 h-4 mr-1" />
            {isRecording ? "Stop" : "Voice"}
          </Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => uploadInputRef.current?.click()}>
            <Upload className="w-4 h-4 mr-1" />
            Upload
          </Button>

          {/* Hidden Inputs */}
          <input ref={uploadInputRef} type="file" accept="image/*" hidden onChange={handleUpload} />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleCameraCapture} />
        </div>

        {/* Text Input */}
        <div className="flex items-center space-x-2">
          <Input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={act('typeMessage', selectedLanguage)}
            className="rounded-full"
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
          />
          <Button onClick={handleSendMessage} disabled={!inputText.trim()} className="rounded-full w-12 h-12 bg-green-600 hover:bg-green-700">
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
