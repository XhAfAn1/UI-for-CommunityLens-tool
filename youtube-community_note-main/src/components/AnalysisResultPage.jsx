import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collectionGroup, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { ChevronDown, ChevronUp, Clock, Activity, User, Youtube, Download, BarChart2, Radar, MousePointer, Eye, Trash2, AlertTriangle } from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar as RechartsRadar,
  ScatterChart, Scatter, ZAxis,
  Cell
} from 'recharts';

const COMPONENT_NAME_MAPPING = {
  // Video
  'video': 'Video',
  'Video': 'Video',
  'training-video': 'Video',

  // Creator indicators
  'user-data': 'Creator-driven indicators',
  'Creator-driven indicators': 'Creator-driven indicators',
  'creator-driven indicators': 'Creator-driven indicators',
  'training-user-data': 'Creator-driven indicators',

  // Platform indicators
  'platform-data': 'Platform indicators',
  'Platform indicators': 'Platform indicators',
  'platform-provided indicators': 'Platform indicators',
  'Platform-provided indicators': 'Platform indicators',
  'training-platform-data': 'Platform indicators',

  // CommunityLens
  'community-tool': 'CommunityLens',
  'communitylens': 'CommunityLens',
  'CommunityLens': 'CommunityLens',
  'training-community-tool': 'CommunityLens',

  // Comments
  'comments': 'User Comments',
  'user comments': 'User Comments',
  'User Comments': 'User Comments',
  'training-comments': 'User Comments',

  // C2PA
  'c2pa-button': 'C2PA Design',
  'c2pa design': 'C2PA Design',
  'C2PA Design': 'C2PA Design',
  'training-c2pa-button': 'C2PA Design'
};

const COMPONENT_COLORS = {
  'Creator-driven indicators': '#FF0000',
  'Platform indicators': '#FF6B35',
  'CommunityLens': '#065fd4',
  'User Comments': '#0d6efd',
  'C2PA Design': '#6f42c1',
  'Video': '#198754',
};

const CHART_PALETTE = ['#065fd4', '#FF0000', '#6f42c1', '#198754', '#FF6B35', '#0d6efd'];

// ─── Stat Card ───────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, color = '#065fd4' }) => (
  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-5 py-4 flex items-center gap-4">
    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}18` }}>
      <Icon size={20} style={{ color }} />
    </div>
    <div>
      <div className="text-2xl font-black text-[#0f0f0f]">{value}</div>
      <div className="text-xs text-[#606060] font-medium uppercase tracking-wider mt-0.5">{label}</div>
    </div>
  </div>
);

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 text-sm">
        <p className="font-bold text-[#0f0f0f] mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-medium">
            {p.name}: <span className="text-[#0f0f0f]">{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Compute aggregated stats from raw data ──────────────────────────────────
const computeAggregated = (data) => {
  const componentTotals = {};
  const componentCounts = {};
  const contentTotals = {};
  const sessionPoints = [];

  Object.entries(data).forEach(([pid, videos]) => {
    Object.entries(videos).forEach(([videoId, videoData]) => {
      const displayVideoId = videoId.replace('video', 'V');
      
      // Initialize content totals
      if (!contentTotals[displayVideoId]) {
        contentTotals[displayVideoId] = {
          sessions: 0,
          totalSessionTime: 0,
          totalScrollSpeed: 0,
          totalClicks: 0
        };
      }
      
      contentTotals[displayVideoId].sessions += 1;
      contentTotals[displayVideoId].totalSessionTime += videoData.totalActiveSessionTimeSec || 0;
      contentTotals[displayVideoId].totalScrollSpeed += videoData.averageScrollSpeedPxPerSec || 0;

      // Session scatter
      sessionPoints.push({
        user: pid.slice(0, 6) + '…',
        video: displayVideoId,
        sessionTime: videoData.totalActiveSessionTimeSec || 0,
        scrollSpeed: videoData.averageScrollSpeedPxPerSec || 0,
      });

      if (!videoData.analytics) return;
      Object.entries(videoData.analytics).forEach(([compName, metrics]) => {
        const displayName = COMPONENT_NAME_MAPPING[compName] || compName;
        if (!componentTotals[displayName]) {
          componentTotals[displayName] = { viewTime: 0, hoverTime: 0, clicks: 0, revisits: 0 };
          componentCounts[displayName] = 0;
        }
        componentTotals[displayName].viewTime += metrics.viewTimeSec || 0;
        componentTotals[displayName].hoverTime += metrics.hoverTimeSec || 0;
        componentTotals[displayName].clicks += metrics.clicks || 0;
        componentTotals[displayName].revisits += metrics.revisitCount || 0;
        componentCounts[displayName]++;
        
        contentTotals[displayVideoId].totalClicks += metrics.clicks || 0;
      });
    });
  });

  const componentKeys = Object.keys(componentTotals);
  const avgData = componentKeys.map(name => ({
    name,
    'Avg View Time (s)': parseFloat((componentTotals[name].viewTime / (componentCounts[name] || 1)).toFixed(2)),
    'Avg Hover Time (s)': parseFloat((componentTotals[name].hoverTime / (componentCounts[name] || 1)).toFixed(2)),
    'Total Clicks': componentTotals[name].clicks,
    'Total Revisits': componentTotals[name].revisits,
  }));

  // Radar: normalize each metric to 0-100
  const maxView = Math.max(...avgData.map(d => d['Avg View Time (s)'])) || 1;
  const maxHover = Math.max(...avgData.map(d => d['Avg Hover Time (s)'])) || 1;
  const maxClicks = Math.max(...avgData.map(d => d['Total Clicks'])) || 1;
  const maxRevisits = Math.max(...avgData.map(d => d['Total Revisits'])) || 1;

  const radarData = componentKeys.map(name => ({
    component: name.length > 12 ? name.slice(0, 12) + '…' : name,
    'View Time': parseFloat(((componentTotals[name].viewTime / (componentCounts[name] || 1)) / maxView * 100).toFixed(1)),
    'Hover Time': parseFloat(((componentTotals[name].hoverTime / (componentCounts[name] || 1)) / maxHover * 100).toFixed(1)),
    'Clicks': parseFloat((componentTotals[name].clicks / maxClicks * 100).toFixed(1)),
    'Revisits': parseFloat((componentTotals[name].revisits / maxRevisits * 100).toFixed(1)),
  }));

  const contentKeys = Object.keys(contentTotals);
  const contentData = contentKeys.map(vid => ({
    name: vid,
    'Total Viewers': contentTotals[vid].sessions,
    'Avg Session Time (s)': parseFloat((contentTotals[vid].totalSessionTime / (contentTotals[vid].sessions || 1)).toFixed(1)),
    'Total Clicks': contentTotals[vid].totalClicks,
    'Avg Scroll Speed': parseFloat((contentTotals[vid].totalScrollSpeed / (contentTotals[vid].sessions || 1)).toFixed(1))
  })).sort((a, b) => b['Total Viewers'] - a['Total Viewers']);

  return { avgData, radarData, sessionPoints, contentData };
};

// ─── Chart Section Wrapper ────────────────────────────────────────────────────
const ChartCard = ({ title, subtitle, children }) => (
  <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
    <div className="px-6 pt-5 pb-4 border-b border-gray-100">
      <h3 className="font-bold text-[#0f0f0f] text-base">{title}</h3>
      {subtitle && <p className="text-xs text-[#606060] mt-0.5">{subtitle}</p>}
    </div>
    <div className="px-4 pt-4 pb-5">
      {children}
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const AnalysisResultPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedUsers, setExpandedUsers] = useState({});
  const [expandedVideos, setExpandedVideos] = useState({});
  const [activeTab, setActiveTab] = useState('overview');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const videosQuery = collectionGroup(db, 'videos');
        const querySnapshot = await getDocs(videosQuery);
        const groupedData = {};
        querySnapshot.forEach((doc) => {
          const pid = doc.ref.parent.parent.id;
          const videoId = doc.id;
          const videoData = doc.data();
          if (!groupedData[pid]) groupedData[pid] = {};
          groupedData[pid][videoId] = videoData;
        });
        setData(groupedData);
      } catch (err) {
        console.error("Error fetching analysis data:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const toggleUser = (pid) => setExpandedUsers(prev => ({ ...prev, [pid]: !prev[pid] }));
  const toggleVideo = (pid, videoId) => {
    const key = `${pid}-${videoId}`;
    setExpandedVideos(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const confirmDelete = (type, id, e) => {
    if (e) e.stopPropagation();
    setDeleteTarget({ type, id });
  };

  const cancelDelete = () => {
    setDeleteTarget(null);
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const { type, id } = deleteTarget;

      if (type === 'user') {
        const pid = id;
        const videoIds = Object.keys(data[pid] || {});
        // Delete all video sub-docs in parallel, then delete the parent doc
        await Promise.all(
          videoIds.map(vId => deleteDoc(doc(db, 'users analytical data', pid, 'videos', vId)))
        );
        await deleteDoc(doc(db, 'users analytical data', pid));
        const newData = { ...data };
        delete newData[pid];
        setData(newData);

      } else if (type === 'content') {
        const videoId = id;
        const newData = { ...data };

        // Collect all video-level deletes across all users in parallel
        const videoDeletions = [];
        const emptyUserIds = [];
        for (const pid of Object.keys(newData)) {
          if (newData[pid][videoId]) {
            videoDeletions.push(deleteDoc(doc(db, 'users analytical data', pid, 'videos', videoId)));
            delete newData[pid][videoId];
            if (Object.keys(newData[pid]).length === 0) {
              emptyUserIds.push(pid);
              delete newData[pid];
            }
          }
        }
        // Run all video deletes in parallel
        await Promise.all(videoDeletions);
        // Then clean up any now-empty user docs in parallel
        if (emptyUserIds.length > 0) {
          await Promise.all(
            emptyUserIds.map(pid => deleteDoc(doc(db, 'users analytical data', pid)))
          );
        }
        setData(newData);
      }

      setDeleteTarget(null);
    } catch (err) {
      console.error("Error deleting data:", err);
      alert("Failed to delete data. Check console for details.");
    } finally {
      setIsDeleting(false);
    }
  };

  const exportToExcel = () => {
    if (!data) return;
    const videoDataMap = {};
    Object.keys(data).forEach(pid => {
      Object.keys(data[pid]).forEach(videoId => {
        const videoStats = data[pid][videoId];
        if (!videoDataMap[videoId]) videoDataMap[videoId] = [];
        const row = {
          "User ID": pid,
          "Total Active Session Time (s)": videoStats.totalActiveSessionTimeSec || 0,
          "Average Scroll Speed (px/s)": videoStats.averageScrollSpeedPxPerSec || 0,
        };
        if (videoStats.analytics) {
          Object.entries(videoStats.analytics).forEach(([compName, metrics]) => {
            const displayName = COMPONENT_NAME_MAPPING[compName] || compName;
            row[`${displayName} - View Time (s)`] = metrics.viewTimeSec;
            row[`${displayName} - Hover Time (s)`] = metrics.hoverTimeSec;
            row[`${displayName} - Clicks`] = metrics.clicks;
            row[`${displayName} - Revisits`] = metrics.revisitCount;
            row[`${displayName} - First Seen (s)`] = metrics.firstSeenTimeSec !== null ? metrics.firstSeenTimeSec : 'N/A';
            row[`${displayName} - First Click (s)`] = metrics.firstClickTimeSec !== null ? metrics.firstClickTimeSec : 'N/A';
          });
        }
        videoDataMap[videoId].push(row);
      });
    });
    const wb = XLSX.utils.book_new();
    Object.keys(videoDataMap).forEach(videoId => {
      const sheetName = videoId.substring(0, 31);
      const ws = XLSX.utils.json_to_sheet(videoDataMap[videoId]);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });
    XLSX.writeFile(wb, "Analytics_Export.xlsx");
  };

  const exportContentWiseToExcel = () => {
    if (!data) return;
    
    // Group data by content
    const grouped = {};
    Object.entries(data).forEach(([pid, videos]) => {
      Object.entries(videos).forEach(([videoId, videoData]) => {
        if (!grouped[videoId]) grouped[videoId] = {};
        grouped[videoId][pid] = videoData;
      });
    });

    const contentRows = [];

    Object.keys(grouped).forEach(videoId => {
      const videoUsers = grouped[videoId];
      const userIdsForVideo = Object.keys(videoUsers);
      
      const row = {
        "Video ID": videoId,
        "Total Viewers": userIdsForVideo.length,
        "Total Writes": 0,
        "Total Active Session Time (s)": 0,
        "Average Scroll Speed (px/s)": 0
      };

      const componentStats = {};

      userIdsForVideo.forEach(pid => {
        const videoData = videoUsers[pid];
        row["Total Writes"] += (videoData.writeCount || 0);
        row["Total Active Session Time (s)"] += (videoData.totalActiveSessionTimeSec || 0);
        row["Average Scroll Speed (px/s)"] += (videoData.averageScrollSpeedPxPerSec || 0);

        if (videoData.analytics) {
          Object.entries(videoData.analytics).forEach(([compName, metrics]) => {
            if (!componentStats[compName]) {
              componentStats[compName] = { viewTimeSec: 0, hoverTimeSec: 0, clicks: 0, revisitCount: 0 };
            }
            componentStats[compName].viewTimeSec += metrics.viewTimeSec || 0;
            componentStats[compName].hoverTimeSec += metrics.hoverTimeSec || 0;
            componentStats[compName].clicks += metrics.clicks || 0;
            componentStats[compName].revisitCount += metrics.revisitCount || 0;
          });
        }
      });

      if (userIdsForVideo.length > 0) {
        row["Average Scroll Speed (px/s)"] = parseFloat((row["Average Scroll Speed (px/s)"] / userIdsForVideo.length).toFixed(1));
      }

      // Add component stats to the row
      Object.entries(componentStats).forEach(([compName, metrics]) => {
        const displayName = COMPONENT_NAME_MAPPING[compName] || compName;
        row[`${displayName} - Total View Time (s)`] = metrics.viewTimeSec;
        row[`${displayName} - Total Hover Time (s)`] = metrics.hoverTimeSec;
        row[`${displayName} - Total Clicks`] = metrics.clicks;
        row[`${displayName} - Total Revisits`] = metrics.revisitCount;
      });

      contentRows.push(row);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(contentRows);
    XLSX.utils.book_append_sheet(wb, ws, "Content Wise Data");
    XLSX.writeFile(wb, "Analytics_ContentWise_Export.xlsx");
  };

  const contentGroupedData = React.useMemo(() => {
    if (!data) return {};
    const grouped = {};
    Object.entries(data).forEach(([pid, videos]) => {
      Object.entries(videos).forEach(([videoId, videoData]) => {
        if (!grouped[videoId]) grouped[videoId] = {};
        grouped[videoId][pid] = videoData;
      });
    });
    return grouped;
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FF0000]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] flex items-center justify-center p-4">
        <div className="bg-white text-[#0f0f0f] p-6 rounded-xl border border-gray-200">
          <h2 className="text-xl font-bold mb-2">Error Loading Data</h2>
          <p className="text-[#606060]">{error}</p>
        </div>
      </div>
    );
  }

  const userIds = Object.keys(data || {});
  const totalSessions = userIds.reduce((sum, pid) => sum + Object.keys(data[pid]).length, 0);
  const totalWrites = userIds.reduce((sum, pid) =>
    sum + Object.values(data[pid]).reduce((s, v) => s + (v.writeCount || 0), 0), 0);
  const avgSession = userIds.length > 0
    ? (userIds.reduce((sum, pid) =>
        sum + Object.values(data[pid]).reduce((s, v) => s + (v.totalActiveSessionTimeSec || 0), 0), 0) / totalSessions).toFixed(1)
    : 0;

  const { avgData, radarData, sessionPoints, contentData } = userIds.length > 0 ? computeAggregated(data) : { avgData: [], radarData: [], sessionPoints: [], contentData: [] };

  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#0f0f0f] font-sans">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <Youtube size={32} className="text-[#FF0000]" />
            <div>
              <h1 className="text-xl md:text-2xl font-black text-[#0f0f0f] tracking-tight">Analytics Studio</h1>
              <p className="text-[#606060] text-xs mt-0.5">CommunityLens empirical data dashboard</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            {/* Tabs */}
            <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
              {[['overview', 'Overview'], ['by-user', 'By User'], ['by-content', 'By Content']].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                    activeTab === key ? 'bg-white shadow-sm text-[#0f0f0f]' : 'text-[#606060] hover:text-[#0f0f0f]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToExcel}
                disabled={userIds.length === 0}
                className="bg-[#0f0f0f] disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-3 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-[#272727] transition-colors shadow-sm text-sm font-medium"
              >
                <Download size={16} />
                <span className="hidden sm:inline">Export User-wise</span>
              </button>
              <button
                onClick={exportContentWiseToExcel}
                disabled={userIds.length === 0}
                className="bg-[#065fd4] disabled:bg-blue-300 disabled:cursor-not-allowed text-white px-3 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-[#0550b4] transition-colors shadow-sm text-sm font-medium"
              >
                <Download size={16} />
                <span className="hidden sm:inline">Export Content-wise</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* ── KPI Row ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Users" value={userIds.length} icon={User} color="#065fd4" />
          <StatCard label="Total Sessions" value={totalSessions} icon={Activity} color="#FF0000" />
          <StatCard label="Avg Session (s)" value={avgSession} icon={Clock} color="#6f42c1" />
          <StatCard label="Server Writes" value={totalWrites} icon={BarChart2} color="#198754" />
        </div>

        {userIds.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 shadow-sm">
            <p className="text-[#606060]">No analytical data found in the database.</p>
          </div>
        ) : activeTab === 'overview' ? (
          <>
            {/* ── Charts Row 1 ────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Stacked View+Hover Time */}
              <ChartCard
                title="View Time vs Hover Time by Component"
                subtitle="Average seconds spent viewing vs hovering per component"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={avgData} margin={{ top: 4, right: 20, left: 0, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#606060' }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11, fill: '#606060' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Avg View Time (s)" stackId="a" fill="#065fd4" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Avg Hover Time (s)" stackId="a" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Clicks per Component */}
              <ChartCard
                title="Total Clicks by Component"
                subtitle="Number of times each component was clicked across all sessions"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={avgData} layout="vertical" margin={{ top: 4, right: 30, left: 100, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#606060' }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#606060' }} width={100} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Total Clicks" radius={[0, 6, 6, 0]}>
                      {avgData.map((entry, index) => (
                        <Cell key={index} fill={CHART_PALETTE[index % CHART_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* ── Charts Row 2 ────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Radar Engagement Profile */}
              <ChartCard
                title="Engagement Profile (Normalized)"
                subtitle="Relative engagement across components — all metrics scaled 0–100"
              >
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData} margin={{ top: 10, right: 40, left: 40, bottom: 10 }}>
                    <PolarGrid stroke="#e5e7eb" />
                    <PolarAngleAxis dataKey="component" tick={{ fontSize: 11, fill: '#606060' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#aaa' }} />
                    <RechartsRadar name="View Time" dataKey="View Time" stroke="#065fd4" fill="#065fd4" fillOpacity={0.15} />
                    <RechartsRadar name="Hover Time" dataKey="Hover Time" stroke="#6f42c1" fill="#6f42c1" fillOpacity={0.15} />
                    <RechartsRadar name="Clicks" dataKey="Clicks" stroke="#FF0000" fill="#FF0000" fillOpacity={0.12} />
                    <RechartsRadar name="Revisits" dataKey="Revisits" stroke="#198754" fill="#198754" fillOpacity={0.12} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Tooltip content={<CustomTooltip />} />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Session Time vs Scroll Speed Scatter */}
              <ChartCard
                title="Session Time vs Scroll Speed"
                subtitle="Each point is a user session — shows reading depth vs scroll behaviour"
              >
                <ResponsiveContainer width="100%" height={300}>
                  <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      type="number" dataKey="sessionTime" name="Session Time (s)"
                      label={{ value: 'Session Time (s)', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#606060' }}
                      tick={{ fontSize: 10, fill: '#606060' }}
                    />
                    <YAxis
                      type="number" dataKey="scrollSpeed" name="Scroll Speed (px/s)"
                      label={{ value: 'Scroll Speed (px/s)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#606060' }}
                      tick={{ fontSize: 10, fill: '#606060' }}
                    />
                    <ZAxis range={[60, 60]} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 text-sm">
                              <p className="font-bold text-[#0f0f0f]">{d.user}</p>
                              <p className="text-[#606060]">Video: {d.video}</p>
                              <p className="text-[#065fd4] font-medium">Session: {d.sessionTime}s</p>
                              <p className="text-[#FF0000] font-medium">Scroll: {d.scrollSpeed} px/s</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Scatter data={sessionPoints} fill="#065fd4" fillOpacity={0.75} />
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* ── Revisits Bar ────────────────────────────────────────── */}
            <ChartCard
              title="Component Revisits"
              subtitle="How many times users returned to each component during a session"
            >
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={avgData} margin={{ top: 4, right: 20, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#606060' }} angle={-35} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: '#606060' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Total Revisits" radius={[6, 6, 0, 0]}>
                    {avgData.map((entry, index) => (
                      <Cell key={index} fill={CHART_PALETTE[index % CHART_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* ── Content-Wise Insights Header ────────────────────────────────────────── */}
            <div className="pt-8 pb-2">
              <h2 className="text-xl font-bold text-[#0f0f0f] flex items-center gap-2">
                <Youtube size={24} className="text-[#FF0000]" />
                Content-Wise Insights
              </h2>
              <p className="text-sm text-[#606060] mt-1">Aggregated engagement metrics broken down by individual videos</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Avg Session Time by Content */}
              <ChartCard
                title="Average Session Time by Content"
                subtitle="How long users spent viewing each video on average"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={contentData} margin={{ top: 4, right: 20, left: 0, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#606060' }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11, fill: '#606060' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Avg Session Time (s)" radius={[4, 4, 0, 0]}>
                      {contentData.map((entry, index) => (
                        <Cell key={index} fill="#065fd4" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Total Clicks by Content */}
              <ChartCard
                title="Total Interactive Clicks by Content"
                subtitle="Overall user interactions across all UI components for each video"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={contentData} margin={{ top: 4, right: 20, left: 0, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#606060' }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11, fill: '#606060' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Total Clicks" radius={[4, 4, 0, 0]}>
                      {contentData.map((entry, index) => (
                        <Cell key={index} fill="#FF6B35" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </>
        ) : activeTab === 'by-user' ? (
          /* ── By User Tab (Raw Data) ──────────────────────────────────────────── */
          <div className="space-y-4">
            {userIds.map(pid => (
              <div key={pid} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm transition-all duration-300">
                <button
                  onClick={() => toggleUser(pid)}
                  className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-gray-100 p-3 rounded-full text-[#606060]"><User size={20} /></div>
                    <div>
                      <h2 className="text-base font-bold text-[#0f0f0f]">{pid}</h2>
                      <p className="text-sm text-[#606060] mt-0.5">
                        {Object.keys(data[pid]).length} videos
                        <span className="mx-2">•</span>
                        {Object.values(data[pid]).reduce((sum, video) => sum + (video.writeCount || 0), 0)} writes
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={(e) => confirmDelete('user', pid, e)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete User Data"
                    >
                      <Trash2 size={18} />
                    </button>
                    {expandedUsers[pid] ? <ChevronUp className="text-[#606060]" /> : <ChevronDown className="text-[#606060]" />}
                  </div>
                </button>

                {expandedUsers[pid] && (
                  <div className="p-5 border-t border-gray-200 bg-gray-50/50">
                    <div className="space-y-4">
                      {Object.keys(data[pid]).map(videoId => {
                        const videoData = data[pid][videoId];
                        const isVideoExpanded = expandedVideos[`${pid}-${videoId}`];
                        return (
                          <div key={videoId} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                            <button
                              onClick={() => toggleVideo(pid, videoId)}
                              className="w-full flex flex-col md:flex-row md:items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left gap-4"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center font-bold shadow-sm text-xs">
                                  {videoId.replace('video', 'V')}
                                </div>
                                <div>
                                  <h3 className="font-medium text-[#0f0f0f]">{videoId}</h3>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-3 items-center">
                                <div className="flex items-center gap-1.5 bg-[#f9f9f9] px-3 py-1.5 rounded-lg border border-gray-200">
                                  <Clock size={14} className="text-[#606060]" />
                                  <span className="text-sm font-medium text-[#0f0f0f]">{videoData.totalActiveSessionTimeSec || 0}s Active</span>
                                </div>
                                <div className="flex items-center gap-1.5 bg-[#f9f9f9] px-3 py-1.5 rounded-lg border border-gray-200">
                                  <Activity size={14} className="text-[#606060]" />
                                  <span className="text-sm font-medium text-[#0f0f0f]">{videoData.averageScrollSpeedPxPerSec || 0} px/s</span>
                                </div>
                                {isVideoExpanded ? <ChevronUp size={20} className="text-[#606060] ml-2" /> : <ChevronDown size={20} className="text-[#606060] ml-2" />}
                              </div>
                            </button>

                            {isVideoExpanded && videoData.analytics && (
                              <div className="p-4 border-t border-gray-200 overflow-x-auto bg-white">
                                <table className="w-full text-sm text-left">
                                  <thead className="text-xs text-[#606060] border-b border-gray-200">
                                    <tr>
                                      <th className="px-4 py-3 font-medium">Component</th>
                                      <th className="px-4 py-3 font-medium">View Time</th>
                                      <th className="px-4 py-3 font-medium">Hover Time</th>
                                      <th className="px-4 py-3 font-medium">Clicks</th>
                                      <th className="px-4 py-3 font-medium">Revisits</th>
                                      <th className="px-4 py-3 font-medium">First Seen</th>
                                      <th className="px-4 py-3 font-medium">First Click</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Object.entries(videoData.analytics).map(([compName, metrics], idx) => {
                                      const displayName = COMPONENT_NAME_MAPPING[compName] || compName;
                                      return (
                                        <tr key={compName} className={`border-b border-gray-100 ${idx % 2 === 0 ? 'bg-gray-50/50' : 'bg-transparent'}`}>
                                          <td className="px-4 py-3 font-medium text-[#0f0f0f]">{displayName}</td>
                                          <td className="px-4 py-3 text-[#606060]">{metrics.viewTimeSec}s</td>
                                          <td className="px-4 py-3 text-[#606060]">{metrics.hoverTimeSec}s</td>
                                          <td className="px-4 py-3">
                                            <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-medium ${metrics.clicks > 0 ? 'bg-[#065fd4]/10 text-[#065fd4]' : 'text-[#606060]'}`}>
                                              {metrics.clicks}
                                            </span>
                                          </td>
                                          <td className="px-4 py-3 text-[#606060]">{metrics.revisitCount}</td>
                                          <td className="px-4 py-3 text-[#606060]">{metrics.firstSeenTimeSec !== null ? `${metrics.firstSeenTimeSec}s` : '-'}</td>
                                          <td className="px-4 py-3 text-[#606060]">{metrics.firstClickTimeSec !== null ? `${metrics.firstClickTimeSec}s` : '-'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* ── By Content Tab ──────────────────────────────────────────── */
          <div className="space-y-4">
            {Object.keys(contentGroupedData).sort().map(videoId => {
              const videoUsers = contentGroupedData[videoId];
              const userIdsForVideo = Object.keys(videoUsers);
              const totalWrites = userIdsForVideo.reduce((sum, pid) => sum + (videoUsers[pid].writeCount || 0), 0);
              
              let aggActiveSession = 0;
              let aggScrollSpeed = 0;
              const componentStats = {};

              userIdsForVideo.forEach(pid => {
                const videoData = videoUsers[pid];
                aggActiveSession += videoData.totalActiveSessionTimeSec || 0;
                aggScrollSpeed += videoData.averageScrollSpeedPxPerSec || 0;

                if (videoData.analytics) {
                  Object.entries(videoData.analytics).forEach(([compName, metrics]) => {
                    if (!componentStats[compName]) {
                      componentStats[compName] = { viewTimeSec: 0, hoverTimeSec: 0, clicks: 0, revisitCount: 0 };
                    }
                    componentStats[compName].viewTimeSec += metrics.viewTimeSec || 0;
                    componentStats[compName].hoverTimeSec += metrics.hoverTimeSec || 0;
                    componentStats[compName].clicks += metrics.clicks || 0;
                    componentStats[compName].revisitCount += metrics.revisitCount || 0;
                  });
                }
              });
              
              const avgScroll = userIdsForVideo.length > 0 ? (aggScrollSpeed / userIdsForVideo.length).toFixed(1) : 0;

              return (
                <div key={videoId} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm transition-all duration-300">
                  <button
                    onClick={() => toggleVideo('content-tab', videoId)}
                    className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center font-bold shadow-sm text-sm">
                        {videoId.replace('video', 'V')}
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#0f0f0f]">{videoId}</h2>
                        <p className="text-sm text-[#606060] mt-0.5">
                          {userIdsForVideo.length} unique viewers
                          <span className="mx-2">•</span>
                          {totalWrites} writes
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={(e) => confirmDelete('content', videoId, e)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Content Data"
                      >
                        <Trash2 size={18} />
                      </button>
                      {expandedVideos[`content-tab-${videoId}`] ? <ChevronUp className="text-[#606060]" /> : <ChevronDown className="text-[#606060]" />}
                    </div>
                  </button>

                  {expandedVideos[`content-tab-${videoId}`] && (
                    <div className="p-5 border-t border-gray-200 bg-gray-50/50">
                      
                      {/* Overall Video Stats */}
                      <div className="mb-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm text-center">
                          <p className="text-xs text-[#606060] font-medium uppercase">Total Active Time</p>
                          <p className="text-lg font-bold text-[#065fd4] mt-1">{aggActiveSession.toFixed(1)}s</p>
                        </div>
                        <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm text-center">
                          <p className="text-xs text-[#606060] font-medium uppercase">Avg Scroll Speed</p>
                          <p className="text-lg font-bold text-[#0f0f0f] mt-1">{avgScroll} px/s</p>
                        </div>
                      </div>

                      {/* Component-wise Aggregation Table */}
                      <div className="mb-6 p-4 border border-gray-200 rounded-xl overflow-x-auto bg-white shadow-sm">
                        <h4 className="text-sm font-bold text-[#0f0f0f] mb-3 flex items-center gap-2">
                          <BarChart2 size={16} className="text-[#FF0000]" />
                          Aggregated Component Stats
                        </h4>
                        <table className="w-full text-sm text-left">
                          <thead className="text-xs text-[#606060] border-b border-gray-200">
                            <tr>
                              <th className="px-4 py-2 font-medium">Component</th>
                              <th className="px-4 py-2 font-medium">Total View Time</th>
                              <th className="px-4 py-2 font-medium">Total Hover Time</th>
                              <th className="px-4 py-2 font-medium">Total Clicks</th>
                              <th className="px-4 py-2 font-medium">Total Revisits</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(componentStats).map(([compName, metrics], idx) => {
                              const displayName = COMPONENT_NAME_MAPPING[compName] || compName;
                              return (
                                <tr key={compName} className={`border-b border-gray-100 ${idx % 2 === 0 ? 'bg-gray-50/50' : 'bg-transparent'}`}>
                                  <td className="px-4 py-2 font-medium text-[#0f0f0f]">{displayName}</td>
                                  <td className="px-4 py-2 text-[#606060]">{metrics.viewTimeSec.toFixed(1)}s</td>
                                  <td className="px-4 py-2 text-[#606060]">{metrics.hoverTimeSec.toFixed(1)}s</td>
                                  <td className="px-4 py-2">
                                    <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-medium ${metrics.clicks > 0 ? 'bg-[#065fd4]/10 text-[#065fd4]' : 'text-[#606060]'}`}>
                                      {metrics.clicks}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2 text-[#606060]">{metrics.revisitCount}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="space-y-4">
                        {userIdsForVideo.map(pid => {
                          const videoData = videoUsers[pid];
                          const isUserExpanded = expandedUsers[`${videoId}-${pid}`];
                          return (
                            <div key={pid} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                              <button
                                onClick={() => toggleUser(`${videoId}-${pid}`)}
                                className="w-full flex flex-col md:flex-row md:items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left gap-4"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="bg-gray-100 p-2 rounded-full text-[#606060]"><User size={16} /></div>
                                  <div>
                                    <h3 className="font-medium text-[#0f0f0f]">{pid}</h3>
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-3 items-center">
                                  <div className="flex items-center gap-1.5 bg-[#f9f9f9] px-3 py-1.5 rounded-lg border border-gray-200">
                                    <Clock size={14} className="text-[#606060]" />
                                    <span className="text-sm font-medium text-[#0f0f0f]">{videoData.totalActiveSessionTimeSec || 0}s Active</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 bg-[#f9f9f9] px-3 py-1.5 rounded-lg border border-gray-200">
                                    <Activity size={14} className="text-[#606060]" />
                                    <span className="text-sm font-medium text-[#0f0f0f]">{videoData.averageScrollSpeedPxPerSec || 0} px/s</span>
                                  </div>
                                  {isUserExpanded ? <ChevronUp size={20} className="text-[#606060] ml-2" /> : <ChevronDown size={20} className="text-[#606060] ml-2" />}
                                </div>
                              </button>

                              {isUserExpanded && videoData.analytics && (
                                <div className="p-4 border-t border-gray-200 overflow-x-auto bg-white">
                                  <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-[#606060] border-b border-gray-200">
                                      <tr>
                                        <th className="px-4 py-3 font-medium">Component</th>
                                        <th className="px-4 py-3 font-medium">View Time</th>
                                        <th className="px-4 py-3 font-medium">Hover Time</th>
                                        <th className="px-4 py-3 font-medium">Clicks</th>
                                        <th className="px-4 py-3 font-medium">Revisits</th>
                                        <th className="px-4 py-3 font-medium">First Seen</th>
                                        <th className="px-4 py-3 font-medium">First Click</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {Object.entries(videoData.analytics).map(([compName, metrics], idx) => {
                                        const displayName = COMPONENT_NAME_MAPPING[compName] || compName;
                                        return (
                                          <tr key={compName} className={`border-b border-gray-100 ${idx % 2 === 0 ? 'bg-gray-50/50' : 'bg-transparent'}`}>
                                            <td className="px-4 py-3 font-medium text-[#0f0f0f]">{displayName}</td>
                                            <td className="px-4 py-3 text-[#606060]">{metrics.viewTimeSec}s</td>
                                            <td className="px-4 py-3 text-[#606060]">{metrics.hoverTimeSec}s</td>
                                            <td className="px-4 py-3">
                                              <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-medium ${metrics.clicks > 0 ? 'bg-[#065fd4]/10 text-[#065fd4]' : 'text-[#606060]'}`}>
                                                {metrics.clicks}
                                              </span>
                                            </td>
                                            <td className="px-4 py-3 text-[#606060]">{metrics.revisitCount}</td>
                                            <td className="px-4 py-3 text-[#606060]">{metrics.firstSeenTimeSec !== null ? `${metrics.firstSeenTimeSec}s` : '-'}</td>
                                            <td className="px-4 py-3 text-[#606060]">{metrics.firstClickTimeSec !== null ? `${metrics.firstClickTimeSec}s` : '-'}</td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {/* ── Delete Confirmation Modal ────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mb-4 mx-auto">
                <AlertTriangle className="text-red-600" size={24} />
              </div>
              <h3 className="text-xl font-bold text-center text-[#0f0f0f] mb-2">Confirm Deletion</h3>
              <p className="text-center text-[#606060] mb-6">
                Are you sure you want to permanently delete all analytical data for{' '}
                <span className="font-bold text-[#0f0f0f]">
                  {deleteTarget.type === 'user' ? `User ${deleteTarget.id}` : `Video ${deleteTarget.id}`}
                </span>
                ? This action cannot be undone and will permanently remove records from the database.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={cancelDelete}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 font-semibold text-[#0f0f0f] hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={executeDelete}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 font-semibold text-white hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDeleting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Yes, Delete"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisResultPage;
