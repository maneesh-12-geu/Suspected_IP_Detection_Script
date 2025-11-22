import { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { analyzeLogFile } from '../utils/logAnalyzer';
import type { LogAnalysis } from '../App';

interface LogUploadProps {
  onAnalysisComplete: (data: LogAnalysis) => void;
}

export function LogUpload({ onAnalysisComplete }: LogUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setIsProcessing(true);
    setFileName(file.name);

    try {
      const text = await file.text();
      const analysisResult = analyzeLogFile(text);
      onAnalysisComplete(analysisResult);
      setIsProcessing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process log file');
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="mb-6">
        <h2 className="text-slate-900 mb-2">Upload Log File</h2>
        <p className="text-slate-600">
          Upload your web server log file (Apache/Nginx format or CSV) to analyze login attempts and detect suspicious activity.
        </p>
      </div>

      {/* Upload Area */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".log,.csv,.txt"
          onChange={handleFileInput}
          className="hidden"
        />

        {isProcessing ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-600">Processing {fileName}...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-blue-100 rounded-full">
              <Upload className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <p className="text-slate-700 mb-1">
                Drop your log file here or click to browse
              </p>
              <p className="text-slate-500">Supports .log, .csv, and .txt files</p>
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-900">Error processing file</p>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Sample Format Info */}
      <div className="mt-8 p-6 bg-slate-50 rounded-lg">
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 text-slate-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-slate-700 mb-2">Supported log formats:</p>
            <ul className="text-slate-600 space-y-1 list-disc list-inside">
              <li>Apache/Nginx combined log format</li>
              <li>CSV files with IP, timestamp, and status code columns</li>
              <li>Custom formats (will attempt to parse IP addresses, timestamps, and status codes)</li>
            </ul>
            <p className="text-slate-600 mt-3">
              The analyzer will extract IP addresses, timestamps, HTTP status codes, and detect login-related requests.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
