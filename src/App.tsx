import React, { useState, useEffect, useRef } from 'react';
import { Film, Clapperboard, Sparkles, Loader2, Video, Image as ImageIcon, Music, Copy, Check, Play, MessageSquare, Settings, Send, X, Moon, Sun } from 'lucide-react';
import { cn } from './lib/utils';

const STYLES = [
  { id: '3d-animation', name: '3D Animation', icon: Video },
  { id: 'realistic', name: 'Realistic / Live Action', icon: Film },
  { id: 'cinematic', name: 'Cinematic', icon: Clapperboard },
  { id: 'anime', name: 'Anime Style', icon: ImageIcon },
];

export default function App() {
  const [script, setScript] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STYLES[0].id);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'script' | 'assets' | 'chat'>('script');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Settings State (Persisted to localStorage)
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('amola_settings');
    return saved ? JSON.parse(saved) : {
      theme: 'dark',
      imageModel: 'black-forest-labs/FLUX.1-schnell',
      videoModel: 'cerspense/zeroscope_v2_576w',
      audioModel: 'elevenlabs',
      chatProvider: 'gemini',
      chatModel: 'gemini-2.5-flash',
      hfKey: '',
      elevenLabsKey: '',
      poeKey: ''
    };
  });

  useEffect(() => {
    localStorage.setItem('amola_settings', JSON.stringify(settings));
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  // Asset Generation States
  const [assetPrompts, setAssetPrompts] = useState({ image: '', video: '', audio: '' });
  const [isGeneratingAsset, setIsGeneratingAsset] = useState({ image: false, video: false, audio: false });
  const [assetResults, setAssetResults] = useState({ image: '', video: '', audio: '' });

  // Chat States
  const [chatMessages, setChatMessages] = useState<{role: string, content: string}[]>([
    { role: 'assistant', content: 'Hello! I am your AI Director assistant. How can I help you with your movie today?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, activeTab]);

  const handleHeaderSettingsClick = () => {
    setIsSettingsOpen(true);
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleImproveScript = async () => {
    if (!script.trim()) return;
    setIsProcessing(true);
    setError('');
    setResult('');
    try {
      const response = await fetch('/api/improve-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          script,
          style: STYLES.find(s => s.id === selectedStyle)?.name || selectedStyle,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to process script');
      setResult(data.result);
      setActiveTab('script');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateAsset = async (type: 'image' | 'video' | 'audio') => {
    if (!assetPrompts[type].trim()) return;
    setIsGeneratingAsset(prev => ({ ...prev, [type]: true }));
    
    try {
      const response = await fetch(`/api/generate-${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: assetPrompts[type],
          model: settings[`${type}Model`],
          hfKey: settings.hfKey,
          elevenLabsKey: settings.elevenLabsKey
        }),
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Failed to generate ${type}`);
      setAssetResults(prev => ({ ...prev, [type]: data.result }));
    } catch (err: any) {
      alert(`Error: ${err.message}\n\nTip: If using Hugging Face, the free tier might fail if the model is too large or loading. Check your API keys in Settings.`);
    } finally {
      setIsGeneratingAsset(prev => ({ ...prev, [type]: false }));
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatting) return;
    
    const newMessages = [...chatMessages, { role: 'user', content: chatInput }];
    setChatMessages(newMessages);
    setChatInput('');
    setIsChatting(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          provider: settings.chatProvider,
          model: settings.chatModel,
          hfKey: settings.hfKey,
          poeKey: settings.poeKey
        }),
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to send message');
      
      setChatMessages([...newMessages, { role: 'assistant', content: data.result }]);
    } catch (err: any) {
      setChatMessages([...newMessages, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setIsChatting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-50 font-sans selection:bg-indigo-500/30 transition-colors duration-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/50 backdrop-blur-md sticky top-0 z-10 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Film className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Amola<span className="text-indigo-500 dark:text-indigo-400">.ai</span></h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-neutral-500 dark:text-neutral-400">
            <button onClick={handleHeaderSettingsClick} className="hover:text-neutral-900 dark:hover:text-white transition-colors flex items-center gap-1 cursor-pointer">
              <Settings className="w-4 h-4" /> Settings
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isSettingsOpen ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Input */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="text-2xl font-semibold mb-2">Create a New Project</h2>
                <p className="text-neutral-500 dark:text-neutral-400 text-sm">Enter your basic idea or script, and Amola will break it down into a production-ready storyboard.</p>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Visual Style</label>
                <div className="grid grid-cols-2 gap-3">
                  {STYLES.map((style) => {
                    const Icon = style.icon;
                    return (
                      <button
                        key={style.id}
                        onClick={() => setSelectedStyle(style.id)}
                        className={cn(
                          "flex items-center gap-3 p-4 rounded-xl border text-left transition-all",
                          selectedStyle === style.id 
                            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300" 
                            : "border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-200"
                        )}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{style.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Initial Script / Idea</label>
                <textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  placeholder="e.g., A cyberpunk detective discovers a glowing artifact in a neon-lit alleyway..."
                  className="w-full h-64 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 text-neutral-900 dark:text-neutral-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none transition-colors duration-200"
                />
              </div>

              <button
                onClick={handleImproveScript}
                disabled={!script.trim() || isProcessing}
                className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 dark:disabled:text-neutral-500 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
              >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Orchestrating Scene Breakdown...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Storyboard & Script
                </>
              )}
            </button>

            {error && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right Column: Output & Tools */}
          <div ref={rightColumnRef} className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 flex flex-col min-h-[600px] lg:h-[calc(100vh-8rem)] lg:sticky lg:top-24 transition-colors duration-200">
            
            {/* Tabs */}
            <div className="flex items-center justify-between mb-4 border-b border-neutral-200 dark:border-neutral-800 pb-4 overflow-x-auto custom-scrollbar">
              <div className="flex gap-6 min-w-max">
                <button 
                  onClick={() => setActiveTab('script')}
                  className={cn("text-base font-medium flex items-center gap-2 transition-colors py-2 cursor-pointer", activeTab === 'script' ? "text-indigo-600 dark:text-indigo-400" : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-300")}
                >
                  <Clapperboard className="w-4 h-4" /> Storyboard
                </button>
                <button 
                  onClick={() => setActiveTab('assets')}
                  className={cn("text-base font-medium flex items-center gap-2 transition-colors py-2 cursor-pointer", activeTab === 'assets' ? "text-indigo-600 dark:text-indigo-400" : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-300")}
                >
                  <Sparkles className="w-4 h-4" /> Asset Studio
                </button>
                <button 
                  onClick={() => setActiveTab('chat')}
                  className={cn("text-base font-medium flex items-center gap-2 transition-colors py-2 cursor-pointer", activeTab === 'chat' ? "text-indigo-600 dark:text-indigo-400" : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-300")}
                >
                  <MessageSquare className="w-4 h-4" /> Chat Room
                </button>
              </div>
              {activeTab === 'script' && result && (
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors ml-4 shrink-0"
                >
                  {isCopied ? <Check className="w-4 h-4 text-green-600 dark:text-green-400" /> : <Copy className="w-4 h-4" />}
                  {isCopied ? 'Copied!' : 'Copy'}
                </button>
              )}
            </div>
            
            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              
              {/* STORYBOARD TAB */}
              {activeTab === 'script' && (
                result ? (
                  <div className="prose dark:prose-invert prose-indigo max-w-none">
                    {result.split('\n').map((line, i) => {
                      if (line.startsWith('##')) return <h2 key={i} className="text-xl font-bold mt-6 mb-3 text-indigo-600 dark:text-indigo-300">{line.replace('##', '')}</h2>;
                      if (line.startsWith('#')) return <h1 key={i} className="text-2xl font-bold mt-8 mb-4 text-neutral-900 dark:text-white">{line.replace('#', '')}</h1>;
                      if (line.startsWith('**')) return <p key={i} className="font-semibold text-neutral-800 dark:text-neutral-200 mt-4">{line.replace(/\*\*/g, '')}</p>;
                      if (line.trim() === '') return <br key={i} />;
                      return <p key={i} className="text-neutral-600 dark:text-neutral-400 leading-relaxed mb-2">{line}</p>;
                    })}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-neutral-400 dark:text-neutral-600 space-y-4">
                    <Film className="w-12 h-12 opacity-20" />
                    <p className="text-center max-w-sm">Your AI-enhanced, scene-by-scene script breakdown will appear here.</p>
                  </div>
                )
              )}

              {/* ASSET STUDIO TAB */}
              {activeTab === 'assets' && (
                <div className="space-y-8 pb-8">
                  {/* Image Generation */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-medium flex items-center gap-2 text-neutral-900 dark:text-neutral-200"><ImageIcon className="w-5 h-5 text-indigo-500 dark:text-indigo-400" /> Image Generation</h3>
                      <span className="text-xs text-neutral-500 bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded">{settings.imageModel}</span>
                    </div>
                    <textarea 
                      value={assetPrompts.image}
                      onChange={e => setAssetPrompts(prev => ({...prev, image: e.target.value}))}
                      placeholder="Enter a visual prompt from your storyboard..."
                      className="w-full h-24 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 text-sm text-neutral-900 dark:text-neutral-200 focus:ring-1 focus:ring-indigo-500 resize-none"
                    />
                    <button 
                      onClick={() => handleGenerateAsset('image')}
                      disabled={isGeneratingAsset.image || !assetPrompts.image.trim()}
                      className="px-4 py-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors text-neutral-900 dark:text-neutral-50"
                    >
                      {isGeneratingAsset.image ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Generate Image
                    </button>
                    {assetResults.image && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950">
                        {assetResults.image.startsWith('data:') ? (
                          <img src={assetResults.image} alt="Generated" className="w-full h-auto object-cover" />
                        ) : (
                          <div className="p-4 text-sm text-neutral-500 dark:text-neutral-400">{assetResults.image}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Video Generation */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-medium flex items-center gap-2 text-neutral-900 dark:text-neutral-200"><Video className="w-5 h-5 text-indigo-500 dark:text-indigo-400" /> Video Generation</h3>
                      <span className="text-xs text-neutral-500 bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded">{settings.videoModel}</span>
                    </div>
                    <textarea 
                      value={assetPrompts.video}
                      onChange={e => setAssetPrompts(prev => ({...prev, video: e.target.value}))}
                      placeholder="Enter a motion prompt or image URL..."
                      className="w-full h-24 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 text-sm text-neutral-900 dark:text-neutral-200 focus:ring-1 focus:ring-indigo-500 resize-none"
                    />
                    <button 
                      onClick={() => handleGenerateAsset('video')}
                      disabled={isGeneratingAsset.video || !assetPrompts.video.trim()}
                      className="px-4 py-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors text-neutral-900 dark:text-neutral-50"
                    >
                      {isGeneratingAsset.video ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Generate Video
                    </button>
                    {assetResults.video && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950">
                        {assetResults.video.startsWith('data:') ? (
                          <video src={assetResults.video} controls autoPlay loop className="w-full h-auto" />
                        ) : (
                          <div className="p-4 text-sm text-neutral-500 dark:text-neutral-400">{assetResults.video}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Audio Generation */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-medium flex items-center gap-2 text-neutral-900 dark:text-neutral-200"><Music className="w-5 h-5 text-indigo-500 dark:text-indigo-400" /> Audio / Voiceover</h3>
                      <span className="text-xs text-neutral-500 bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded">{settings.audioModel}</span>
                    </div>
                    <textarea 
                      value={assetPrompts.audio}
                      onChange={e => setAssetPrompts(prev => ({...prev, audio: e.target.value}))}
                      placeholder="Enter dialogue or sound effect description..."
                      className="w-full h-24 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 text-sm text-neutral-900 dark:text-neutral-200 focus:ring-1 focus:ring-indigo-500 resize-none"
                    />
                    <button 
                      onClick={() => handleGenerateAsset('audio')}
                      disabled={isGeneratingAsset.audio || !assetPrompts.audio.trim()}
                      className="px-4 py-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors text-neutral-900 dark:text-neutral-50"
                    >
                      {isGeneratingAsset.audio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Generate Audio
                    </button>
                    {assetResults.audio && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-4">
                        {assetResults.audio.startsWith('data:') ? (
                          <audio src={assetResults.audio} controls className="w-full" />
                        ) : (
                          <div className="text-sm text-neutral-500 dark:text-neutral-400">{assetResults.audio}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CHAT ROOM TAB */}
              {activeTab === 'chat' && (
                <div className="flex flex-col h-full">
                  <div className="flex-1 overflow-y-auto space-y-4 pb-4 custom-scrollbar">
                    {chatMessages.map((msg, i) => (
                      <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[80%] rounded-2xl px-4 py-3 text-sm", 
                          msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-200"
                        )}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {isChatting && (
                      <div className="flex justify-start">
                        <div className="bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 rounded-2xl px-4 py-3 text-sm flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 mt-auto flex gap-2">
                    <input 
                      type="text"
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                      placeholder={`Message ${settings.chatProvider}...`}
                      className="flex-1 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-900 dark:text-neutral-50"
                    />
                    <button 
                      onClick={handleSendMessage}
                      disabled={!chatInput.trim() || isChatting}
                      className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white p-3 rounded-xl transition-colors"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        ) : (
          /* SETTINGS PAGE */
          <div className="max-w-3xl mx-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 shadow-sm">
            <div className="flex items-center justify-between mb-8 border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <h2 className="text-2xl font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <Settings className="w-6 h-6 text-indigo-500" /> Settings
              </h2>
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-neutral-500 dark:text-neutral-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-10">
              {/* Appearance */}
              <div>
                <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-200 mb-4">Appearance</h3>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setSettings({ ...settings, theme: 'light' })}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-xl border transition-all flex-1 justify-center",
                      settings.theme === 'light' 
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300" 
                        : "border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    )}
                  >
                    <Sun className="w-5 h-5" /> Light Mode
                  </button>
                  <button
                    onClick={() => setSettings({ ...settings, theme: 'dark' })}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-xl border transition-all flex-1 justify-center",
                      settings.theme === 'dark' 
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300" 
                        : "border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    )}
                  >
                    <Moon className="w-5 h-5" /> Dark Mode
                  </button>
                </div>
              </div>

              {/* AI Models */}
              <div>
                <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-200 mb-4">AI Models</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Image Generation Model (Hugging Face)</label>
                    <input type="text" value={settings.imageModel} onChange={e => setSettings({...settings, imageModel: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Video Generation Model (Hugging Face)</label>
                    <input type="text" value={settings.videoModel} onChange={e => setSettings({...settings, videoModel: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Audio Generation Provider/Model</label>
                    <select value={settings.audioModel} onChange={e => setSettings({...settings, audioModel: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none">
                      <option value="elevenlabs">ElevenLabs (Cinematic Voices)</option>
                      <option value="espnet/kan-bayashi_ljspeech_vits">Hugging Face (espnet/kan-bayashi_ljspeech_vits)</option>
                      <option value="suno/bark-small">Hugging Face (suno/bark-small)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Chat Provider</label>
                      <select value={settings.chatProvider} onChange={e => setSettings({...settings, chatProvider: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none">
                        <option value="gemini">Google Gemini</option>
                        <option value="huggingface">Hugging Face</option>
                        <option value="poe">Poe API</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Chat Model Name</label>
                      <input type="text" value={settings.chatModel} onChange={e => setSettings({...settings, chatModel: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* API Keys */}
              <div>
                <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-200 mb-2">API Keys (Local Override)</h3>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">Keys entered here are saved securely in your browser. Leave blank to use the server's default keys from the Secrets panel.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Hugging Face Access Token</label>
                    <input type="password" placeholder="hf_..." value={settings.hfKey} onChange={e => setSettings({...settings, hfKey: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">ElevenLabs API Key</label>
                    <input type="password" placeholder="sk_..." value={settings.elevenLabsKey} onChange={e => setSettings({...settings, elevenLabsKey: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">Poe API Key</label>
                    <input type="password" placeholder="poe_..." value={settings.poeKey} onChange={e => setSettings({...settings, poeKey: e.target.value})} className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 text-sm text-neutral-900 dark:text-neutral-50 focus:ring-1 focus:ring-indigo-500 outline-none" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
