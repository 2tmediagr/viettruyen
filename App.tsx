
import React, { useState, useCallback, useRef } from 'react';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { Step, FormData, GeneratedContentData } from './types';
import { generateCharacterProfile, generateStoryOutline, generateFullStory } from './services/geminiService';
import StepIndicator from './components/StepIndicator';
import GenerationProgress from './components/LoadingSpinner';

type GenerationStatus = 'idle' | 'generating' | 'paused' | 'stopped';

const initialFormData: FormData = {
  title: '1 câu chuyện tình dang dở nơi công sở',
  language: 'Tiếng Việt',
  length: 1500,
  characters: '',
  tone: 'Lãng mạn, buồn',
  audience: 'Người lớn',
  genre: 'Ngôn tình',
};

const initialGeneratedContent: GeneratedContentData = {
    characters: '',
    outline: '',
    story: '',
};

const storyGenres = [
  'Ngôn tình',
  'Văn học',
  'Truyện ngắn',
  'Kinh dị',
  'Khoa học viễn tưởng',
  'Phiêu lưu',
  'Hài hước',
  'Bí ẩn',
];

const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<Step>(Step.SETUP);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContentData>(initialGeneratedContent);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [currentGenerationStep, setCurrentGenerationStep] = useState<Step | null>(null);
  const [error, setError] = useState<string | null>(null);

  const progressIntervalRef = useRef<number | null>(null);
  const stopRequestedRef = useRef(false);

  const cleanupAfterGeneration = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setGenerationStatus('idle');
    setProgress(0);
    setCurrentGenerationStep(null);
  };

  const runGeneration = useCallback(async (step: Step) => {
    setError(null);
    try {
      let result;
      if (step === Step.CHARACTERS) {
        result = await generateCharacterProfile(formData);
        if (stopRequestedRef.current) return;
        setGeneratedContent(prev => ({ ...prev, characters: result }));
        setCurrentStep(Step.CHARACTERS);
      } else if (step === Step.OUTLINE) {
        result = await generateStoryOutline(formData, generatedContent.characters);
        if (stopRequestedRef.current) return;
        setGeneratedContent(prev => ({ ...prev, outline: result }));
        setCurrentStep(Step.OUTLINE);
      } else if (step === Step.STORY) {
        result = await generateFullStory(formData, generatedContent.characters, generatedContent.outline);
        if (stopRequestedRef.current) return;
        setGeneratedContent(prev => ({ ...prev, story: result }));
        setCurrentStep(Step.STORY);
      }

      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      setProgress(100);
      setTimeout(cleanupAfterGeneration, 500);

    } catch (err) {
      if (!stopRequestedRef.current) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred during generation.');
      }
      cleanupAfterGeneration();
    }
  }, [formData, generatedContent.characters, generatedContent.outline]);
  
  const startGeneration = (step: Step) => {
    stopRequestedRef.current = false;
    setError(null);
    setProgress(0);
    setCurrentGenerationStep(step);
    setGenerationStatus('generating');

    progressIntervalRef.current = window.setInterval(() => {
      setProgress(prev => (prev >= 95 ? prev : prev + 5));
    }, 800);
    
    runGeneration(step);
  };
  
  const handlePauseToggle = () => {
    if (generationStatus === 'generating') {
      setGenerationStatus('paused');
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    } else if (generationStatus === 'paused') {
      setGenerationStatus('generating');
      progressIntervalRef.current = window.setInterval(() => {
        setProgress(prev => (prev >= 95 ? prev : prev + 5));
      }, 800);
    }
  };

  const handleStop = () => {
    stopRequestedRef.current = true;
    cleanupAfterGeneration();
  };
  
  const handleRetry = () => {
    if (currentGenerationStep) {
      const stepToRetry = currentGenerationStep;
      cleanupAfterGeneration();
      setTimeout(() => startGeneration(stepToRetry), 100);
    }
  };

  const handleStartOver = () => {
    handleStop();
    setCurrentStep(Step.SETUP);
    setFormData(initialFormData);
    setGeneratedContent(initialGeneratedContent);
    setError(null);
  };

  const handleDownloadDocx = () => {
    if (!generatedContent.story) return;

    const doc = new Document({
        sections: [{
            properties: {},
            children: generatedContent.story.split('\n').filter(p => p.trim() !== '').map(p => 
                new Paragraph({
                    children: [new TextRun(p)],
                })
            ),
        }],
    });

    Packer.toBlob(doc).then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeTitle = formData.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        a.download = `${safeTitle || 'ai_story'}.docx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    });
  };


  const getGenerationMessage = () => {
    switch(currentGenerationStep) {
      case Step.CHARACTERS: return 'AI is creating characters...';
      case Step.OUTLINE: return 'AI is building the plot...';
      case Step.STORY: return 'AI is writing your story...';
      default: return 'AI is working...';
    }
  };

  const renderContent = () => {
    switch (currentStep) {
      case Step.SETUP:
        return (
          <form onSubmit={(e) => { e.preventDefault(); startGeneration(Step.CHARACTERS); }} className="space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium leading-6 text-gray-300">Tiêu đề hoặc chủ đề</label>
              <input type="text" id="title" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="mt-2 block w-full rounded-md border-0 bg-white/5 p-2.5 text-white shadow-sm ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-inset focus:ring-indigo-500 sm:text-sm" required />
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">
               <div>
                <label htmlFor="genre" className="block text-sm font-medium text-gray-300">Thể loại</label>
                <select id="genre" value={formData.genre} onChange={e => setFormData({...formData, genre: e.target.value})} className="mt-2 block w-full rounded-md border-0 bg-white/5 py-2 pl-3 pr-10 text-white ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-indigo-500 sm:text-sm">
                  {storyGenres.map(genre => <option key={genre} className="bg-gray-900 text-white">{genre}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="language" className="block text-sm font-medium text-gray-300">Ngôn ngữ</label>
                <select id="language" value={formData.language} onChange={e => setFormData({...formData, language: e.target.value as 'Tiếng Việt' | 'English'})} className="mt-2 block w-full rounded-md border-0 bg-white/5 py-2 pl-3 pr-10 text-white ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-indigo-500 sm:text-sm">
                  <option className="bg-gray-900 text-white">Tiếng Việt</option>
                  <option className="bg-gray-900 text-white">English</option>
                </select>
              </div>
            </div>
             <div>
                <label htmlFor="length" className="block text-sm font-medium text-gray-300">Số lượng ký tự (ước tính)</label>
                <input type="number" id="length" value={formData.length} onChange={e => setFormData({...formData, length: parseInt(e.target.value, 10) || 0})} className="mt-2 block w-full rounded-md border-0 bg-white/5 p-2.5 text-white shadow-sm ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-inset focus:ring-indigo-500 sm:text-sm" required />
              </div>
            <div>
              <label htmlFor="characters" className="block text-sm font-medium text-gray-300">Tên nhân vật (tùy chọn, AI sẽ tự tạo nếu trống)</label>
              <input type="text" id="characters" value={formData.characters} onChange={e => setFormData({...formData, characters: e.target.value})} placeholder="e.g. An, Khang" className="mt-2 block w-full rounded-md border-0 bg-white/5 p-2.5 text-white shadow-sm ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-inset focus:ring-indigo-500 sm:text-sm" />
            </div>
             <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="tone" className="block text-sm font-medium text-gray-300">Giọng văn</label>
                  <input type="text" id="tone" value={formData.tone} onChange={e => setFormData({...formData, tone: e.target.value})} className="mt-2 block w-full rounded-md border-0 bg-white/5 p-2.5 text-white shadow-sm ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-inset focus:ring-indigo-500 sm:text-sm" required />
                </div>
                <div>
                  <label htmlFor="audience" className="block text-sm font-medium text-gray-300">Đối tượng khán giả</label>
                  <input type="text" id="audience" value={formData.audience} onChange={e => setFormData({...formData, audience: e.target.value})} className="mt-2 block w-full rounded-md border-0 bg-white/5 p-2.5 text-white shadow-sm ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-inset focus:ring-indigo-500 sm:text-sm" required />
                </div>
              </div>
            <div className="pt-4">
              <button type="submit" className="w-full rounded-md bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors duration-200">
                Tạo hình nhân vật & Bối cảnh
              </button>
            </div>
          </form>
        );
      case Step.CHARACTERS:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-indigo-400">Hồ sơ nhân vật & Bối cảnh</h3>
            <div className="max-h-96 overflow-y-auto rounded-md bg-white/5 p-4 text-gray-300 whitespace-pre-wrap text-sm">
              {generatedContent.characters}
            </div>
             <button onClick={() => startGeneration(Step.OUTLINE)} className="w-full rounded-md bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors duration-200">
                Tiếp theo: Viết sườn câu chuyện
              </button>
          </div>
        );
      case Step.OUTLINE:
        return (
            <div className="space-y-6">
                <h3 className="text-lg font-semibold text-indigo-400">Sườn câu chuyện</h3>
                <div className="max-h-96 overflow-y-auto rounded-md bg-white/5 p-4 text-gray-300 whitespace-pre-wrap text-sm">
                    {generatedContent.outline}
                </div>
                <button onClick={() => startGeneration(Step.STORY)} className="w-full rounded-md bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors duration-200">
                    Bắt đầu viết chuyện
                </button>
            </div>
        );
      case Step.STORY:
        return (
            <div className="space-y-6">
                <h3 className="text-lg font-semibold text-indigo-400">Câu chuyện của bạn</h3>
                <div className="max-h-[60vh] overflow-y-auto rounded-md bg-white/5 p-4 text-gray-300 whitespace-pre-wrap text-sm leading-relaxed">
                    {generatedContent.story}
                </div>
                <div className="mt-6 flex flex-col sm:flex-row-reverse gap-4">
                    <button onClick={handleStartOver} className="w-full sm:w-auto rounded-md bg-gray-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-600 transition-colors duration-200">
                        Viết một câu chuyện khác
                    </button>
                     <button onClick={handleDownloadDocx} className="w-full sm:w-auto rounded-md bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors duration-200">
                        Tải toàn câu chuyện (.docx)
                    </button>
                </div>
            </div>
        );
      default:
        return null;
    }
  };
  
  const isGenerating = generationStatus === 'generating' || generationStatus === 'paused';

  return (
    <div className="bg-gray-900 min-h-screen text-white font-sans flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">AI Story Weaver</h1>
          <p className="mt-4 text-lg text-gray-400">Sáng tác câu chuyện của riêng bạn với sức mạnh của AI</p>
        </header>
        
        <main className="bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-2xl ring-1 ring-white/10">
          <div className="p-8 sm:p-12 relative">
            {isGenerating && (
              <GenerationProgress
                progress={progress}
                status={generationStatus}
                message={getGenerationMessage()}
                onPauseToggle={handlePauseToggle}
                onStop={handleStop}
                onRetry={handleRetry}
              />
            )}
            <div className="flex justify-center mb-12">
              <StepIndicator currentStep={currentStep} />
            </div>
            {error && (
              <div className="mb-6 rounded-md bg-red-500/20 p-4 text-sm text-red-300 ring-1 ring-red-500/30">
                <p><span className="font-bold">Error:</span> {error}</p>
                <button onClick={handleStartOver} className="mt-2 text-sm font-semibold underline hover:text-white">Start Over</button>
              </div>
            )}
            <div className={`${isGenerating ? 'opacity-20' : ''} transition-opacity`}>
              {renderContent()}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
