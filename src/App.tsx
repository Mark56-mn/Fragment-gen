import React, { useState } from 'react';
import { Film, Clapperboard, Sparkles, Loader2, Video, Image as ImageIcon, Music, Copy, Check, Play } from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState<'script' | 'assets'>('script');

  // Asset Generation States
  const [assetPrompts, setAssetPrompts] = useState({ image: '', video: '', audio: '' });
  const [isGeneratingAsset, setIsGeneratingAsset] = useState({ image: false, video: false, audio: false });
  const [assetResults, setAssetResults] = useState({ image: '', video: '', audio: '' });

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

  const handleGenerateAsset = async (type: 'image' | 'video' | 'audio') => {
    if (!assetPrompts[type].trim()) return;
    
    setIsGeneratingAsset(prev => ({ ...prev, [type]: true }));
    
    try {
      const response = await fetch(`/api/generate-${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: assetPrompts[type] }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || `Failed to generate ${type}`);
      }
      
      setAssetResults(prev => ({ ...prev, [type]: data.result }));
    } catch (err: any) {
      alert(err.message); // Simple alert for prototype
    } finally {
      setIsGeneratingAsset(prev => ({ ...prev, [type]: false }));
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          script,
          style: STYLES.find(s => s.id === selectedStyle)?.name || selectedStyle,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process script');
      }

      setResult(data.result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-neutral-800 bg-neutral-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Film className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Amola<span className="text-indigo-400">.ai</span></h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-neutral-400">
            <span className="flex items-center gap-1"><Video className="w-4 h-4" /> Video</span>
            <span className="flex items-center gap-1"><ImageIcon className="w-4 h-4" /> Image</span>
            <span className="flex items-center gap-1"><Music className="w-4 h-4" /> Audio</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: Input */}
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">Create a New Project</h2>
              <p className="text-neutral-400 text-sm">Enter your basic idea or script, and Amola will break it down into a production-ready storyboard.</p>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium text-neutral-300">Visual Style</label>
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
                          ? "border-indigo-500 bg-indigo-500/10 text-indigo-300" 
                          : "border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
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
              <label className="text-sm font-medium text-neutral-300">Initial Script / Idea</label>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="e.g., A cyberpunk detective discovers a glowing artifact in a neon-lit alleyway..."
                className="w-full h-64 bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
              />
            </div>

            <button
              onClick={handleImproveScript}
              disabled={!script.trim() || isProcessing}
              className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-neutral-800 disabled:text-neutral-500 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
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
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right Column: Output */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 flex flex-col h-[calc(100vh-8rem)] sticky top-24">
            <div className="flex items-center justify-between mb-4 border-b border-neutral-800 pb-4">
              <div className="flex gap-4">
                <button 
                  onClick={() => setActiveTab('script')}
                  className={cn("text-lg font-medium flex items-center gap-2 transition-colors", activeTab === 'script' ? "text-indigo-400" : "text-neutral-500 hover:text-neutral-300")}
                >
                  <Clapperboard className="w-5 h-5" />
                  Storyboard
                </button>
                <button 
                  onClick={() => setActiveTab('assets')}
                  className={cn("text-lg font-medium flex items-center gap-2 transition-colors", activeTab === 'assets' ? "text-indigo-400" : "text-neutral-500 hover:text-neutral-300")}
                >
                  <Sparkles className="w-5 h-5" />
                  Asset Studio
                </button>
              </div>
              {activeTab === 'script' && result && (
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-neutral-300 bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
                >
                  {isCopied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  {isCopied ? 'Copied!' : 'Copy Script'}
                </button>
              )}
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {activeTab === 'script' ? (
                result ? (
                  <div className="prose prose-invert prose-indigo max-w-none">
                    {/* Simple markdown rendering for the prototype */}
                    {result.split('\n').map((line, i) => {
                      if (line.startsWith('##')) return <h2 key={i} className="text-xl font-bold mt-6 mb-3 text-indigo-300">{line.replace('##', '')}</h2>;
                      if (line.startsWith('#')) return <h1 key={i} className="text-2xl font-bold mt-8 mb-4">{line.replace('#', '')}</h1>;
                      if (line.startsWith('**')) return <p key={i} className="font-semibold text-neutral-200 mt-4">{line.replace(/\*\*/g, '')}</p>;
                      if (line.trim() === '') return <br key={i} />;
                      return <p key={i} className="text-neutral-400 leading-relaxed mb-2">{line}</p>;
                    })}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-neutral-600 space-y-4">
                    <Film className="w-12 h-12 opacity-20" />
                    <p className="text-center max-w-sm">
                      Your AI-enhanced, scene-by-scene script breakdown will appear here.
                    </p>
                  </div>
                )
              ) : (
                <div className="space-y-8 pb-8">
                  {/* Image Generation */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2 text-neutral-200"><ImageIcon className="w-5 h-5 text-indigo-400" /> Image Generation</h3>
                    <textarea 
                      value={assetPrompts.image}
                      onChange={e => setAssetPrompts(prev => ({...prev, image: e.target.value}))}
                      placeholder="Enter a visual prompt from your storyboard..."
                      className="w-full h-24 bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-sm text-neutral-200 focus:ring-1 focus:ring-indigo-500 resize-none"
                    />
                    <button 
                      onClick={() => handleGenerateAsset('image')}
                      disabled={isGeneratingAsset.image || !assetPrompts.image.trim()}
                      className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                    >
                      {isGeneratingAsset.image ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Generate Image
                    </button>
                    {assetResults.image && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-neutral-800 bg-neutral-950">
                        {assetResults.image.startsWith('data:') ? (
                          <img src={assetResults.image} alt="Generated" className="w-full h-auto object-cover" />
                        ) : (
                          <div className="p-4 text-sm text-neutral-400">{assetResults.image}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Video Generation */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2 text-neutral-200"><Video className="w-5 h-5 text-indigo-400" /> Video Generation</h3>
                    <textarea 
                      value={assetPrompts.video}
                      onChange={e => setAssetPrompts(prev => ({...prev, video: e.target.value}))}
                      placeholder="Enter a motion prompt or image URL..."
                      className="w-full h-24 bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-sm text-neutral-200 focus:ring-1 focus:ring-indigo-500 resize-none"
                    />
                    <button 
                      onClick={() => handleGenerateAsset('video')}
                      disabled={isGeneratingAsset.video || !assetPrompts.video.trim()}
                      className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                    >
                      {isGeneratingAsset.video ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Generate Video
                    </button>
                    {assetResults.video && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-neutral-800 bg-neutral-950">
                        {assetResults.video.startsWith('data:') ? (
                          <video src={assetResults.video} controls autoPlay loop className="w-full h-auto" />
                        ) : (
                          <div className="p-4 text-sm text-neutral-400">{assetResults.video}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Audio Generation */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2 text-neutral-200"><Music className="w-5 h-5 text-indigo-400" /> Audio / Voiceover</h3>
                    <textarea 
                      value={assetPrompts.audio}
                      onChange={e => setAssetPrompts(prev => ({...prev, audio: e.target.value}))}
                      placeholder="Enter dialogue or sound effect description..."
                      className="w-full h-24 bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-sm text-neutral-200 focus:ring-1 focus:ring-indigo-500 resize-none"
                    />
                    <button 
                      onClick={() => handleGenerateAsset('audio')}
                      disabled={isGeneratingAsset.audio || !assetPrompts.audio.trim()}
                      className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                    >
                      {isGeneratingAsset.audio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Generate Audio
                    </button>
                    {assetResults.audio && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-neutral-800 bg-neutral-950 p-4">
                        {assetResults.audio.startsWith('data:') ? (
                          <audio src={assetResults.audio} controls className="w-full" />
                        ) : (
                          <div className="text-sm text-neutral-400">{assetResults.audio}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
