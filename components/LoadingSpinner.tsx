import React from 'react';

interface GenerationProgressProps {
  progress: number;
  status: 'generating' | 'paused';
  message: string;
  onPauseToggle: () => void;
  onStop: () => void;
  onRetry: () => void;
}

const GenerationProgress: React.FC<GenerationProgressProps> = ({
  progress,
  status,
  message,
  onPauseToggle,
  onStop,
  onRetry,
}) => {
  return (
    <div className="absolute inset-0 bg-slate-800 bg-opacity-80 flex justify-center items-center z-50 rounded-lg p-8 backdrop-blur-sm">
      <div className="w-full max-w-md flex flex-col items-center text-center">
        <p className="mb-4 text-white font-medium text-lg">{message}</p>

        <div className="w-full bg-gray-700 rounded-full h-2.5 mb-2 ring-1 ring-white/10">
          <div
            className="bg-indigo-500 h-2.5 rounded-full"
            style={{ width: `${progress}%`, transition: 'width 0.5s ease-in-out' }}
          ></div>
        </div>
        <p className="text-sm text-gray-300 mb-6 font-mono">{Math.round(progress)}%</p>

        <div className="flex items-center space-x-4">
          <button
            onClick={onPauseToggle}
            className="rounded-md bg-gray-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-600 transition-colors duration-200"
            aria-label={status === 'paused' ? 'Resume generation' : 'Pause generation'}
          >
            {status === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
          </button>
          <button
            onClick={onStop}
            className="rounded-md bg-red-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 transition-colors duration-200"
            aria-label="Stop generation"
          >
            Dừng
          </button>
          <button
            onClick={onRetry}
            className="rounded-md bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors duration-200"
            aria-label="Retry generation"
          >
            Làm lại
          </button>
        </div>
      </div>
    </div>
  );
};

export default GenerationProgress;