import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert, Activity, ThumbsUp, ThumbsDown, AlertOctagon, ExternalLink, FileText, Share2, Box, PlaySquare, Hash } from 'lucide-react';
import { NOTE_DATABASE, INITIAL_VIDEOS } from '../data/mockData';

const CommunityLensUI = ({ videoId, isDarkMode, toggleTheme, initialOpen = true, activeTrainingStep }) => {
  const [isOpen, setIsOpen] = useState(initialOpen);
  // Training page uses the updated card design; survey videos keep the original
  const isTraining = activeTrainingStep !== undefined;

  useEffect(() => {
    // Step 6 (index 5) is Detailed Breakdown
    if (activeTrainingStep === 5) {
      setIsOpen(true);
    } else if (activeTrainingStep !== undefined && activeTrainingStep < 5) {
      // Keep it closed for earlier steps if in training mode
      setIsOpen(false);
    }
  }, [activeTrainingStep]);

  const data = NOTE_DATABASE[videoId];
  const videoObj = INITIAL_VIDEOS.find(v => v.id === videoId);
  if (!data) return null;

  const isAI = videoObj?.isaigenarated;

  // --- Original Dynamic Theme Styles ---
  const theme = {
    mainContainer: isDarkMode ? 'bg-[#212121] border-[#3f3f3f]' : 'bg-white border-gray-200',
    headerBg: isDarkMode ? 'bg-[#212121] border-b border-[#3f3f3f]' : 'bg-[#f0f0f0] border-b border-gray-300',
    bodyBg: isDarkMode ? 'bg-[#212121]' : 'bg-white',
    textMain: isDarkMode ? 'text-[#f1f1f1]' : 'text-[#0f0f0f]',
    textSub: isDarkMode ? 'text-[#aaaaaa]' : 'text-[#606060]',
    textHighlight: isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-[#a10f18] hover:underline',
    cardBorder: isDarkMode ? 'border-[#3f3f3f] bg-[#0f0f0f]' : 'border-gray-300 bg-gray-50',
    cardHeaderBg: isDarkMode ? 'bg-[#3d1212]' : 'bg-[#ffdddf]',
    cardHeaderText: isDarkMode ? 'text-red-300' : 'text-[#a10f18]',
    pillBg: isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-gray-100 border-gray-300',
    pillText: isDarkMode ? 'text-zinc-300' : 'text-gray-700',
    pillRedBg: isDarkMode ? 'bg-[#3d1212] border-red-900/50' : 'bg-[#ffdddf] border-[#ffa9ae]',
    pillRedText: isDarkMode ? 'text-red-300' : 'text-[#a10f18]',
    riskItemBg: isDarkMode ? 'bg-[#1e1e1e] border-[#3f3f3f]' : 'bg-white border-gray-200',
    riskHigh: isDarkMode ? 'bg-red-900/50 text-red-200 border-red-800' : 'bg-red-100 text-red-700 border-red-200',
    riskMid: isDarkMode ? 'bg-orange-900/50 text-orange-200 border-orange-800' : 'bg-orange-100 text-orange-700 border-orange-200',
    riskLow: isTraining
      ? (isDarkMode ? 'bg-green-900/50 text-green-200 border-green-800' : 'bg-[#e3f4e8] text-[#1d6b35] border-[#a7d9b5]')
      : (isDarkMode ? 'bg-zinc-800 text-zinc-300 border-zinc-700' : 'bg-gray-100 text-gray-600 border-gray-200'),
    footerBorder: isDarkMode ? 'border-[#3f3f3f]' : 'border-gray-200',
    footerText: isDarkMode ? 'text-[#aaaaaa]' : 'text-gray-500',
    footerBrand: isDarkMode ? 'text-white' : 'text-black'
  };

  const getRiskLevelStyle = (level) => {
    if (level === 'High') return theme.riskHigh;
    if (level === 'Mid') return theme.riskMid;
    return theme.riskLow;
  };

  const highestRiskLevel = data.risks.length > 0 
    ? (data.risks.some(r => r.riskLevel === 'High') ? 'High' : data.risks.some(r => r.riskLevel === 'Mid') ? 'Mid' : 'Low')
    : 'None';

  const videoDetails = INITIAL_VIDEOS.find(v => v.id === videoId);
  const isAiGenerated = videoDetails ? videoDetails.isaigenarated : false;

  // Function to guess an icon and title for references since data is just strings
  const parseReference = (refText) => {
    if (typeof refText === 'object') {
      return { 
        title: refText.title || "Reference", 
        text: refText.text || refText.desc || "", 
        isUrl: !!refText.url, 
        url: refText.url || null, 
        Icon: refText.icon === 'hash' ? Hash : refText.url ? ExternalLink : FileText
      };
    }
    const isUrl = refText.match(/https?:\/\/[^\s]+/);
    let title = isUrl ? "External Link" : "Reference";
    let Icon = isUrl ? ExternalLink : FileText;
    
    if (refText.toLowerCase().includes('grok') || refText.toLowerCase().includes('twitter') || refText.toLowerCase().includes(' x ')) {
      title = "X (Twitter)";
      Icon = Share2;
    } else if (isAiGenerated && (refText.toLowerCase().includes('qwen') || refText.toLowerCase().match(/\bai\b/))) {
      title = "AI Model";
      Icon = Box;
    } else if (refText.toLowerCase().includes('video') || refText.toLowerCase().includes('youtube')) {
      title = "Prior Video";
      Icon = PlaySquare;
    } else if (refText.toLowerCase().includes('news') || refText.toLowerCase().includes('cnn')) {
      title = "News Article";
      Icon = FileText;
    }

    return { title, text: refText, isUrl, url: isUrl ? isUrl[0] : null, Icon };
  };

  return (
    <div className={`mt-4 w-full font-sans rounded-xl overflow-hidden border ${theme.mainContainer} animate-in fade-in slide-in-from-top-4 duration-500`}>

      {/* 1. HEADER */}
      <div
        id="training-community-lens-header"
        className={`p-2 relative flex items-center justify-between cursor-pointer ${theme.headerBg} hover:opacity-90 transition-opacity`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2">
          <div className="bg-[#FF0000] p-1.5 rounded-md">
            <ShieldAlert size={18} className="text-white" fill="currentColor" />
          </div>
          <div>
            <h1 className={`text-sm font-bold tracking-tight leading-none ${theme.textMain}`}>CommunityLens</h1>
            <p className={`text-[10px] mt-0.5 font-medium ${theme.textSub}`}>Navigate AI Content via Community Insights</p>
          </div>
        </div>
        <div className={`p-1.5 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#3f3f3f] text-[#f1f1f1]' : 'hover:bg-gray-200 text-gray-600'}`}>
          <div className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
            <ChevronDown size={16} />
          </div>
        </div>
      </div>

      {/* 2. BODY / 3-COLUMN GRID */}
      <div id="training-community-lens-details" className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className={`overflow-hidden ${theme.bodyBg}`}>
          <div className="p-2 grid grid-cols-3 gap-2">
            
            {/* COLUMN 1: CONSENSUS */}
            <div className={`flex flex-col rounded-xl overflow-hidden border mb-1 ${theme.cardBorder}`}>
              <div className={`w-full p-2 pl-3 flex items-center gap-2 ${theme.cardHeaderBg}`}>
                <Activity size={16} className={theme.cardHeaderText} />
                <h4 className={`${theme.cardHeaderText} font-bold text-xs uppercase tracking-wider`}>Community Consensus</h4>
              </div>
              <div className="p-2 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`inline-block text-[10px] px-2 py-0.5 rounded-sm font-bold border uppercase ${theme.pillBg} ${theme.pillText}`}>
                    {!data.consensus.label.toLowerCase().includes("not ai-generated") ? 'AI-GENERATED' : 'NOT AI-GENERATED'}
                  </span>
                  <span className={`inline-block text-[10px] px-2 py-0.5 rounded-sm font-bold border tracking-wider ${theme.pillRedBg} ${theme.pillRedText}`}>
                    {data.consensus.label}
                  </span>
                </div>
                <div className="animate-in fade-in slide-in-from-top-1 flex-1">
                  <p className={`text-xs leading-relaxed ${theme.textMain}`}>
                    {data.consensus.text}
                  </p>
                </div>
                <div className={`flex items-center gap-3 pt-2 mt-2 border-t ${isDarkMode ? 'border-[#3f3f3f]' : 'border-gray-200'}`}>
                  <div className={`flex items-center gap-1.5 ${theme.textSub}`}>
                    <ThumbsUp size={14} />
                    <span className="text-[11px] font-medium">{data.consensus.useful || 0} found useful</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${theme.textSub}`}>
                    <ThumbsDown size={14} />
                    <span className="text-[11px] font-medium">{data.consensus.notUseful || 0} not useful</span>
                  </div>
                </div>
              </div>
            </div>

            {/* COLUMN 2: RISK PATTERNS */}
            <div className={`flex flex-col rounded-xl overflow-hidden border mb-1 ${theme.cardBorder}`}>
              <div className={`w-full p-2 pl-3 flex items-center gap-2 ${theme.cardHeaderBg}`}>
                <AlertOctagon size={16} className={theme.cardHeaderText} />
                <h4 className={`${theme.cardHeaderText} font-bold text-xs uppercase tracking-wider`}>Risk Patterns</h4>
              </div>
              <div className="p-2 flex-1 flex flex-col">
                {data.risks.length === 0 ? (
                  <p className={`text-xs italic ${theme.textSub}`}>No significant risks detected by the community.</p>
                ) : (
                  <div className="flex flex-col h-full">
                    <div className="flex items-center gap-1.5 mb-1.5 w-full">
                      <span className={`text-[10px] font-bold tracking-tight opacity-60 ${theme.textMain}`}>OVERALL RISK:</span>
                      <span className={`text-[10px] py-0.5 px-2 rounded border font-bold uppercase ${getRiskLevelStyle(highestRiskLevel)}`}>
                        {highestRiskLevel}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2 w-full">
                      {data.risks.map(risk => (
                        <span key={risk.id} className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md border ${theme.pillBg} ${theme.pillText}`}>
                          {risk.title}
                        </span>
                      ))}
                    </div>
                    
                    <div className={`text-xs leading-relaxed mt-1 flex-1 ${theme.textSub}`}>
                      <p>{data.riskSummary}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* COLUMN 3: REFERENCES */}
            <div className={`flex flex-col rounded-xl overflow-hidden border mb-1 ${theme.cardBorder}`}>
              <div className={`w-full p-2 pl-3 flex items-center gap-2 ${theme.cardHeaderBg}`}>
                <ExternalLink size={16} className={theme.cardHeaderText} />
                <h4 className={`${theme.cardHeaderText} font-bold text-xs uppercase tracking-wider`}>Evidence Cited in the Comments</h4>
              </div>
              <div className="p-2 flex-1 flex flex-col gap-1.5">
                {data.references && data.references.length > 0 ? (
                  data.references.map((ref, index) => {
                    const parsed = parseReference(ref);
                    
                    return (
                      <div key={index} className={`flex items-start gap-2 p-1.5 border rounded-lg transition-all duration-200 ${theme.riskItemBg} border-l-2 ${isDarkMode ? 'hover:border-l-red-500 border-l-zinc-700' : 'hover:border-l-[#a10f18] border-l-gray-200'}`}>
                        <div className={`flex-shrink-0 p-1 mt-0.5 rounded-md ${isDarkMode ? 'bg-zinc-800 text-zinc-400' : 'bg-gray-100 text-gray-500'}`}>
                          <parsed.Icon size={12} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className={`block text-[9px] font-bold uppercase tracking-wider mb-0.5 ${theme.textSub}`}>{parsed.title}</span>
                          {parsed.isUrl ? (
                            <a href={parsed.url} target="_blank" rel="noopener noreferrer" className={`block text-[11px] leading-tight font-medium break-words hover:underline ${theme.textHighlight}`}>
                              {parsed.text}
                            </a>
                          ) : (
                            <p className={`text-[11px] leading-tight ${theme.textMain}`}>{parsed.text}</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className={`text-xs p-2 italic ${theme.textSub}`}>No community citations available yet.</p>
                )}
              </div>
            </div>

          </div>

          {/* FOOTER */}
          <div className={`text-center pt-2 pb-2 mt-1 border-t ${theme.footerBorder}`}>
            <p className={`text-[9px] font-medium uppercase tracking-widest ${theme.footerText}`}>
              Powered by <span className={`font-bold ${theme.footerBrand}`}>ChatGPT</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityLensUI;