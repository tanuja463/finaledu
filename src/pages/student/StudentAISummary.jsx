import { useState } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { UploadCloud, FileText, BrainCircuit, Loader2, Download, AlertTriangle } from 'lucide-react';
import { jsPDF } from "jspdf";

export default function StudentAISummary() {
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Setup Gemini API. In production, this call MUST be from a secure backend to hide VITE_GEMINI_API_KEY.
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

  function fileToGenerativePart(file, base64Data) {
    return {
      inlineData: {
        data: base64Data.split(',')[1],
        mimeType: file.type
      },
    };
  }

  const handleDownload = () => {
    if (!summary) return;
    const doc = new jsPDF();
    const originalName = file ? file.name.split('.')[0] : 'document';
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;
    const maxLineWidth = pageWidth - margin * 2;
    
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("AI Generated Summary", margin, margin + 5);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    
    const textLines = doc.splitTextToSize(summary, maxLineWidth);
    
    let cursorY = margin + 15;
    for (let i = 0; i < textLines.length; i++) {
        if (cursorY > doc.internal.pageSize.getHeight() - margin) {
            doc.addPage();
            cursorY = margin + 5;
        }
        doc.text(textLines[i], margin, cursorY);
        cursorY += 6; 
    }
    
    doc.save(`${originalName}-summary.pdf`);
  };

  async function checkModels() {
    if (!apiKey || apiKey.includes('mock') || apiKey.includes('your_api_key')) {
      setError('Please provide a valid API Key in your .env first.');
      return;
    }
    setLoading(true);
    try {
      console.log("Fetching available models...");
      const response = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`);
      const data = await response.json();
      if (data.models) {
        const names = data.models.map(m => m.name.replace('models/', ''));
        console.log("Supported Models:", names);
        alert("Your API Key supports these models:\n\n" + names.join('\n') + "\n\nTry using 'gemini-1.5-flash' if it's in this list.");
      } else {
        alert("No models found. Error: " + (data.error?.message || "Unknown error"));
      }
    } catch (err) {
      alert("Failed to list models: " + err.message);
    }
    setLoading(false);
  }

  async function handleSummarize(e) {
    e.preventDefault();
    if (!file) {
      setError('Please select a file first.');
      return;
    }
    if (!genAI || !apiKey || apiKey.includes('mock') || apiKey.includes('your_api_key')) {
      setError('Missing or Invalid Gemini API Key! Please get a new free API key from Google AI Studio (https://aistudio.google.com/) and paste it into your .env file as VITE_GEMINI_API_KEY.');
      return;
    }
    
    setLoading(true);
    setError('');
    setSummary('');

    try {
      console.log("EDUSPARK: Auto-Detecting Best Available Model...");
      
      // Step 1: List all models supported by this key
      const listResponse = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`);
      const listData = await listResponse.json();
      
      if (!listData.models || listData.models.length === 0) {
        throw new Error("No available models found for this API Key. Ensure 'Generative Language API' is enabled in Google Cloud Console.");
      }

      // Step 2: Pick the best one (preferring Flash or Pro models)
      const supportedNames = listData.models.map(m => m.name);
      const preferredModels = [
        'models/gemini-1.5-flash',
        'models/gemini-2.0-flash',
        'models/gemini-1.5-pro',
        'models/gemini-1.0-pro',
        'models/gemini-pro'
      ];
      
      let bestModel = supportedNames.find(name => preferredModels.includes(name)) || supportedNames[0];
      const modelId = bestModel.replace('models/', '');
      
      console.log(`Auto-picked Model: ${modelId}`);
      
      const model = genAI.getGenerativeModel({ model: modelId }, { apiVersion: 'v1' }); 
      
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          const imagePart = fileToGenerativePart(file, reader.result);
          const prompt = "Please provide a well-structured summary of the following document. Use clear bullet points.";
          
          const result = await model.generateContent([prompt, imagePart]);
          const response = await result.response;
          setSummary(response.text());
        } catch (err) {
          setError('Failed to generate summary: ' + err.message);
        }
        setLoading(false);
      };
      reader.onerror = () => {
        setError('Error reading file.');
        setLoading(false);
      };
    } catch (err) {
      setError('AI Configuration failed: ' + err.message);
      setLoading(false);
    }
  }

  return (
    <div className="animate-fade-in" style={{ borderTop: '20px solid #ef4444' }}>
      {/* FORCE VERSION LOGO TO CONFIRM CODE IS LIVE */}
      <div style={{ position: 'fixed', top: '10px', right: '10px', backgroundColor: '#ef4444', color: 'white', padding: '0.5rem 1rem', borderRadius: '4px', fontSize: '1rem', fontWeight: 'bold', zIndex: 9999, boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
        RELOAD ACTIVE - VERSION 6
      </div>

      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <BrainCircuit color="var(--accent-primary)" /> AI Summarizer
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>Upload your notes, PDFs, or images for instant AI-powered summaries.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '2rem' }}>
        
        {/* Upload Section */}
        <div className="glass-panel" style={{ padding: '1.5rem', height: 'fit-content' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Upload Document</h2>
            <button 
              onClick={checkModels}
              style={{ fontSize: '0.75rem', backgroundColor: 'rgba(255,255,255,0.1)', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              title="Check which Gemini models your API key supports"
            >
              <AlertTriangle size={12} /> Diagnostic
            </button>
          </div>
          
          <div 
            style={{ 
              border: '2px dashed var(--glass-border)', 
              borderRadius: 'var(--radius-md)', 
              padding: '2rem', 
              textAlign: 'center',
              backgroundColor: 'var(--bg-tertiary)',
              marginBottom: '1rem',
              cursor: 'pointer'
            }}
            onClick={() => document.getElementById('file-upload').click()}
          >
            <UploadCloud size={48} color="var(--accent-primary)" style={{ margin: '0 auto 1rem auto' }} />
            <div style={{ fontWeight: 600 }}>Click to browse or drag & drop</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Images or PDFs (Max 5MB)</div>
            <input 
              id="file-upload" 
              type="file" 
              accept="image/*,application/pdf" 
              style={{ display: 'none' }}
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>

          {file && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', border: '1px solid var(--accent-primary)' }}>
              <FileText size={20} color="var(--accent-primary)" />
              <div style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.875rem' }}>
                {file.name}
              </div>
            </div>
          )}

          {error && <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#f87171', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.875rem', borderLeft: '3px solid #ef4444' }}>{error}</div>}

          <button 
            onClick={handleSummarize}
            disabled={loading || !file}
            style={{ 
              width: '100%',
              backgroundColor: 'var(--accent-primary)',
              color: 'white',
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              fontWeight: 600,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.5rem',
              opacity: loading || !file ? 0.6 : 1
            }}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <BrainCircuit size={18} />} 
            {loading ? 'AI Analyzing...' : 'Generate Summary'}
          </button>
        </div>

        {/* Results Section */}
        <div className="glass-panel" style={{ padding: '2rem', minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText color="var(--text-muted)" /> Analysis Result
          </h2>

          {!summary && !loading ? (
             <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
               <BrainCircuit size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
               <p>Your AI-generated summary will appear here.</p>
             </div>
          ) : loading ? (
             <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--accent-primary)' }}>
               <Loader2 size={48} className="animate-spin" style={{ marginBottom: '1rem' }} />
               <p>AI is processing your document...</p>
             </div>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto' }}>
               <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                 {summary}
               </div>
               
               <div style={{ marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                 <button 
                   onClick={handleDownload}
                   style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid var(--glass-border)' }}
                 >
                   <Download size={16} /> Download PDF
                 </button>
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
