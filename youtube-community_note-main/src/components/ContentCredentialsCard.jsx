import React from 'react';
import { X } from 'lucide-react';
import { C2PA_DATABASE, GENERIC_C2PA } from '../data/c2paData';

const C2PALogo = () => (
  <img src="/c2pa_logo.png" alt="C2PA" style={{ height: 32, width: 'auto', objectFit: 'contain', filter: 'none' }} />
);

const ContentCredentialsCard = ({ isDarkMode, onClose, thumbnail, videoId }) => {
  const bg = isDarkMode ? '#1a1a1a' : '#ffffff';
  const fg = isDarkMode ? '#f0f0f0' : '#1a1a1a';
  const border = isDarkMode ? '#2e2e2e' : '#e5e5e5';
  
  const id = videoId || 'T1';
  const imgs = {
    main: thumbnail || 'https://img.youtube.com/vi/QoPUaOfcXPY/hqdefault.jpg'
  };

  const c2paFactory = C2PA_DATABASE[id] || GENERIC_C2PA;
  const node = c2paFactory(imgs, id);

  const getTheme = (type) => {
    switch (type) {
      case 'AI-generated':
        return { bg: isDarkMode ? '#2e1065' : '#f3e8ff', border: '#a855f7', label: '#9333ea', text: isDarkMode ? '#e9d5ff' : '#581c87' };
      case 'AI-edited':
        return { bg: isDarkMode ? '#1e293b' : '#eef2ff', border: '#3b82f6', label: '#2563eb', text: isDarkMode ? '#cbd5e1' : '#334155' };
      case 'Camera-captured':
      default:
        return { bg: isDarkMode ? '#334155' : '#f8fafc', border: '#64748b', label: '#475569', text: isDarkMode ? '#e2e8f0' : '#334155' };
    }
  };
  const theme = getTheme(node.type);

  return (
    <div
      id="training-c2pa-overlay"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50"
      style={{ fontFamily: "'Inter', 'Segoe UI', sans-serif", animation: 'c2paOverlayIn 0.2s ease forwards' }}
      onClick={onClose}
    >
      <style>{`
        .c2pa-scroll::-webkit-scrollbar { width: 4px; }
        .c2pa-scroll::-webkit-scrollbar-track { background: transparent; }
        .c2pa-scroll::-webkit-scrollbar-thumb { background: #ccc; border-radius: 8px; }
        .c2pa-scroll::-webkit-scrollbar-thumb:hover { background: #aaa; }
        @keyframes c2paOverlayIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes c2paModalIn {
          from { opacity: 0; transform: scale(0.95) translateY(12px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>

      <div
        id="training-c2pa-modal"
        style={{ background: bg, color: fg, width: '95vw', maxWidth: 480, height: '94vh', maxHeight: 850, borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.3)', animation: 'c2paModalIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 22px', borderBottom: `1px solid ${border}`, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <C2PALogo />
            <span style={{ fontSize: 16, fontWeight: 600 }}>Content Credentials</span>
          </div>
          <button onClick={onClose} style={{ padding: 4, borderRadius: 6, border: 'none', background: 'transparent', cursor: 'pointer', color: '#666' }}>
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="c2pa-scroll" style={{ flex: 1, overflowY: 'auto', padding: '18px 24px' }}>
          
          {/* Top Info Box */}
          <div style={{ background: theme.bg, borderRadius: 8, padding: '12px 16px', marginBottom: 24, border: `1px solid ${theme.border}40` }}>
            <div style={{ display: 'inline-block', background: theme.label, color: 'white', fontSize: 11, fontWeight: 600, padding: '4px 8px', borderRadius: 4, marginBottom: 8 }}>
              {node.type}
            </div>
            <div style={{ fontSize: 13, color: theme.text, lineHeight: 1.5, fontWeight: 500 }}>
              {node.description}
            </div>
          </div>

          {/* Signed by */}
          {node.signer && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: isDarkMode ? '#9ca3af' : '#6b7280' }}>Signed by</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {node.signer.icon}
                <span style={{ fontSize: 13, color: fg, fontWeight: 600 }}>{node.signer.name}</span>
              </div>
            </div>
          )}

          {/* Signed on */}
          {node.signedOn && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: isDarkMode ? '#9ca3af' : '#6b7280' }}>Signed on</div>
              <div style={{ fontSize: 13, color: fg, fontWeight: 500 }}>{node.signedOn}</div>
            </div>
          )}

          {/* AI tool used */}
          {node.aiTool && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: isDarkMode ? '#9ca3af' : '#6b7280' }}>AI tool used</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {node.aiTool.icon}
                <span style={{ fontSize: 13, color: fg, fontWeight: 600 }}>{node.aiTool.name}</span>
              </div>
            </div>
          )}

          {/* Actions */}
          {node.actions && node.actions.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 12, color: isDarkMode ? '#9ca3af' : '#6b7280' }}>Actions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {node.actions.map((Action, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Action.icon size={16} style={{ color: '#64748b' }} strokeWidth={2.5} />
                    <span style={{ fontSize: 13, color: fg, fontWeight: 500 }}>{Action.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ingredients */}
          {node.ingredients && node.ingredients.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 16, color: isDarkMode ? '#9ca3af' : '#6b7280' }}>Ingredients</div>
              
              {node.ingredients.map((ing, i) => {
                const ingTheme = getTheme(ing.type);
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: i === node.ingredients.length - 1 ? 0 : 16, cursor: 'default', paddingBottom: i === node.ingredients.length - 1 ? 0 : 16, borderBottom: i === node.ingredients.length - 1 ? 'none' : `1px solid ${border}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 48, height: 32, background: '#e2e8f0', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                        <img src={ing.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.currentTarget.style.display = 'none'} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>{ing.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{ing.date}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <div style={{ border: `1px solid ${ingTheme.label}`, color: ingTheme.label, fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4 }}>
                        {ing.type}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ContentCredentialsCard;