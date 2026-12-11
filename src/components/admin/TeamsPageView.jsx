'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useToast } from '@/components/Toast';
import Spinner from '@/components/Spinner';
import Image from 'next/image';
import { CricketIcon, FootballIcon } from '@/components/SportIcons';
import SkillBadge from '@/components/SkillBadge';
import { displaySkills } from '@/lib/skills';

const emptyForm = { name: '', captainId: '', budget: 1000, teamSize: 7, logo: '' };

function CaptainSelect({ captains, value, onChange, currentTeamId = null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = captains.find(c => c._id === value);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full bg-white border border-[#e8e2d5] rounded-xl px-3.5 py-2.5 text-sm text-left flex items-center justify-between focus:outline-none focus:border-[#0d3a24] transition-colors hover:border-gray-300 shadow-sm"
      >
        <span className={selected ? 'text-[#111827] font-medium' : 'text-[#9ca3af]'}>
          {selected ? `${selected.name} (${selected.email})` : '— No captain assigned —'}
        </span>
        <svg className={`w-4 h-4 text-[#6b7280] transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 16 16" fill="none">
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-50 w-full mt-1.5 bg-white border border-[#e8e2d5] rounded-2xl overflow-hidden shadow-2xl">
          <div className="max-h-52 overflow-y-auto divide-y divide-gray-100">
            <button
              type="button"
              onClick={() => { onChange(''); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-[#faf8f5] ${!value ? 'text-[#0d3a24] font-bold bg-[#0d3a24]/5' : 'text-[#6b7280]'}`}
            >
              — No captain —
            </button>
            {captains.length === 0 && (
              <div className="px-4 py-3 text-xs text-[#9ca3af] text-center">
                No captains created yet. Make a player a captain first.
              </div>
            )}
            {captains.map(c => {
              const assignedTeamId = typeof c.teamId === 'object' ? c.teamId?._id : c.teamId;
              const isAssignedElsewhere = Boolean(assignedTeamId && String(assignedTeamId) !== String(currentTeamId || ''));
              return (
                <button
                  key={c._id}
                  type="button"
                  disabled={isAssignedElsewhere}
                  onClick={() => { if (!isAssignedElsewhere) { onChange(c._id); setOpen(false); } }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                    isAssignedElsewhere
                      ? 'opacity-45 cursor-not-allowed bg-stone-50 text-[#9ca3af]'
                      : value === c._id
                      ? 'text-[#0d3a24] font-bold bg-[#0d3a24]/5 hover:bg-[#faf8f5]'
                      : 'text-[#111827] hover:bg-[#faf8f5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{c.name}</span>
                    {isAssignedElsewhere && (
                      <span className="text-[10px] font-bold bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded shrink-0">
                        {c.teamId?.name || 'Assigned'}
                      </span>
                    )}
                  </div>
                  <div className="text-[#6b7280] text-xs mt-0.5">{c.email}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function LogoUpload({ value, onChange, token, toast }) {
  const [uploading, setUploading] = useState(false);
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploading(true);

    const compressed = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX = 600;
          let w = img.width, h = img.height;
          if (w > h && w > MAX) { h = (h * MAX) / w; w = MAX; }
          else if (h > MAX) { w = (w * MAX) / h; h = MAX; }
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(resolve, 'image/jpeg', 0.85);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    const fd = new FormData();
    fd.append('file', compressed, 'logo.jpg');
    const res = await fetch(`${BACKEND_URL}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const data = await res.json();
    setUploading(false);
    if (data.url) onChange(data.url);
    else toast('Upload failed', 'error');
  };

  return (
    <div className="flex items-center gap-3">
      {value && (
        <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-[#e8e2d5] bg-[#f8f6f0] shrink-0 p-1">
          <Image src={value} alt="logo" fill unoptimized className="object-contain p-1" />
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute top-1 right-1 w-4 h-4 bg-stone-900/70 rounded-full text-white text-xs flex items-center justify-center leading-none hover:bg-red-600 transition-colors"
          >
            ×
          </button>
        </div>
      )}
      <label className={`flex items-center justify-center gap-2 bg-[#f4efe6] border border-[#e8e2d5] hover:border-[#0d3a24] text-[#0d3a24] text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex-1 shadow-sm ${uploading ? 'opacity-40 pointer-events-none' : ''}`}>
        {uploading ? <Spinner size="sm" /> : <>{value ? 'Change Logo' : 'Upload Logo'}</>}
        <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
      </label>
    </div>
  );
}

export default function TeamsPageView({ sport = 'cricket' }) {
  const { request } = useApi();
  const { token } = useAuth();
  const toast = useToast();
  const socket = useSocket();
  const [teams, setTeams] = useState([]);
  const [captains, setCaptains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);

  // Dedicated Team Detail / Squad Modal
  const [detailTeam, setDetailTeam] = useState(null);

  // Add Player to Team modal state
  const [addPlayerModalTeam, setAddPlayerModalTeam] = useState(null);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [submittingAddPlayer, setSubmittingAddPlayer] = useState(false);

  // Quick-create captain from existing player modal state
  const [showCaptainModal, setShowCaptainModal] = useState(false);
  const [showManageCaptainsModal, setShowManageCaptainsModal] = useState(false);
  const [eligiblePlayers, setEligiblePlayers] = useState([]);
  const [loadingEligible, setLoadingEligible] = useState(false);
  const [capPlayerSearch, setCapPlayerSearch] = useState('');
  const [selectedCapPlayerId, setSelectedCapPlayerId] = useState('');
  const [newCapEmail, setNewCapEmail] = useState('');
  const [newCapPass, setNewCapPass] = useState('');
  const [creatingCap, setCreatingCap] = useState(false);

  const isFootball = sport === 'football';
  const sportLabel = isFootball ? 'Football' : 'Cricket';

  const load = useCallback(async () => {
    setLoading(true);
    const [tRes, uRes] = await Promise.all([
      request(`/api/teams?sport=${sport}`),
      request(`/api/users?sport=${sport}`),
    ]);
    if (tRes) {
      const mapped = (tRes.teams || []).map(t => ({ ...t, _id: t._id?.toString() || t._id }));
      setTeams(mapped);
      setDetailTeam(prev => prev ? mapped.find(m => m._id === prev._id) || null : null);
    }
    if (uRes) setCaptains(uRes.users || []);
    setLoading(false);
  }, [request, sport]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!socket) return;
    const handleUpdate = () => load();
    socket.on('captain:locked', handleUpdate);
    socket.on('captain:unlocked', handleUpdate);
    return () => {
      socket.off('captain:locked', handleUpdate);
      socket.off('captain:unlocked', handleUpdate);
    };
  }, [socket, load]);

  const openAdd = () => {
    setForm({ ...emptyForm, budget: 1000, teamSize: 7 });
    setEditId(null);
    setShowForm(true);
  };

  const openEdit = (team) => {
    setForm({
      name: team.name,
      captainId: team.captainId?._id || '',
      budget: team.budget ?? 1000,
      teamSize: team.teamSize ?? 7,
      logo: team.logo || '',
    });
    setEditId(team._id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast('Team name required', 'warning');
    setSaving(true);
    const payload = {
      ...form,
      budget: form.budget === '' ? 1000 : Math.max(0, Number(form.budget) || 0),
      teamSize: form.teamSize === '' ? 7 : Math.max(1, Number(form.teamSize) || 7),
      sport,
    };
    const res = editId
      ? await request(`/api/teams/${editId}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await request('/api/teams', { method: 'POST', body: JSON.stringify(payload) });
    setSaving(false);
    if (res?.error) { toast(res.error, 'error'); return; }
    toast(editId ? 'Team updated' : 'Team created', 'success');
    setShowForm(false);
    setForm(emptyForm);
    setEditId(null);
    load();
  };

  const openMakeCaptainModal = async () => {
    setSelectedCapPlayerId('');
    setCapPlayerSearch('');
    setNewCapEmail('');
    setNewCapPass('');
    setShowCaptainModal(true);
    setLoadingEligible(true);
    try {
      const res = await request(`/api/players?sport=${sport}&pageSize=500`);
      if (res?.players) {
        const eligible = res.players.filter(
          p => !p.isCaptain && p.status !== 'captain' && p.status !== 'sold' && !p.soldTo
        );
        setEligiblePlayers(eligible);
      }
    } catch {
      toast('Failed to load players', 'error');
    } finally {
      setLoadingEligible(false);
    }
  };

  const handleCreateCaptain = async () => {
    if (!selectedCapPlayerId) {
      return toast('Please select an existing player first', 'warning');
    }
    if (!newCapEmail.trim() || !newCapPass.trim()) {
      return toast('Email and password are required', 'warning');
    }
    setCreatingCap(true);
    const res = await request('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        playerId: selectedCapPlayerId,
        email: newCapEmail.trim(),
        password: newCapPass.trim(),
        sport,
      }),
    });
    setCreatingCap(false);
    if (res?.error) {
      toast(res.error, 'error');
      return;
    }
    if (res?.user) {
      toast(`${res.user.name} promoted to ${sportLabel} Captain!`, 'success');
      setCaptains(prev => [...prev, res.user]);
      if (showForm) {
        setForm(f => ({ ...f, captainId: res.user._id }));
      }
      setShowCaptainModal(false);
      setSelectedCapPlayerId('');
      setNewCapEmail('');
      setNewCapPass('');
      load();
    }
  };

  const handleDeleteCaptain = (cap) => {
    setConfirmModal({
      title: `Remove Captain ${cap.name}?`,
      message: `Remove ${cap.name} as captain? They will be unlinked from their team (if any) and returned to the available players pool.`,
      confirmText: 'Remove Captain',
      danger: true,
      onConfirm: async () => {
        setConfirmModal(null);
        const res = await request(`/api/users/${cap._id}`, { method: 'DELETE' });
        if (res?.error) {
          toast(res.error, 'error');
        } else {
          toast(`${cap.name} removed as captain and restored to players pool`, 'success');
          if (form.captainId === cap._id) setForm(f => ({ ...f, captainId: '' }));
          load();
        }
      },
    });
  };

  const handleResetAll = () => {
    setConfirmModal({
      title: `Reset All ${sportLabel} Teams?`,
      message: `This will restore all ${sportLabel.toLowerCase()} team budgets to their starting points (1000 pts), clear all squads, and make all sold players available for auction again. Are you sure you want to proceed?`,
      confirmText: 'Reset All Teams',
      onConfirm: async () => {
        setConfirmModal(null);
        setResetting(true);
        const res = await request(`/api/teams/reset-all?sport=${sport}`, { method: 'POST' });
        setResetting(false);
        if (res?.error) {
          toast(res.error, 'error');
        } else {
          toast(`All ${sportLabel.toLowerCase()} teams have been reset to starting state!`, 'success');
          load();
        }
      },
    });
  };

  const handleResetTeam = (team) => {
    setConfirmModal({
      title: `Reset ${team.name}?`,
      message: `Reset ${team.name} to starting state? All acquired players will be returned to the auction pool and budget will be fully restored.`,
      confirmText: 'Reset Team',
      onConfirm: async () => {
        setConfirmModal(null);
        const res = await request(`/api/teams/${team._id}/reset`, { method: 'POST' });
        if (res?.error) toast(res.error, 'error');
        else {
          toast(`${team.name} has been reset to starting state`, 'success');
          load();
        }
      },
    });
  };

  const handleDeleteTeam = (team) => {
    setConfirmModal({
      title: `Delete ${team.name}?`,
      message: `Are you sure you want to permanently delete ${team.name}? All acquired players will be returned to the auction pool as available and assigned captain credentials will be unlinked. This action cannot be undone.`,
      confirmText: 'Delete Team',
      danger: true,
      onConfirm: async () => {
        setConfirmModal(null);
        const res = await request(`/api/teams/${team._id}`, { method: 'DELETE' });
        if (res?.error) {
          toast(res.error, 'error');
        } else {
          toast(`Team ${team.name} deleted`, 'success');
          if (detailTeam?._id === team._id) setDetailTeam(null);
          if (editId === team._id) {
            setShowForm(false);
            setEditId(null);
          }
          load();
        }
      },
    });
  };

  const handleRemovePlayer = (teamId, playerId, playerName, refundAmt) => {
    setConfirmModal({
      title: 'Remove Player',
      message: `Remove ${playerName} from team? They will go back to the resold queue and ${refundAmt} pts will be refunded.`,
      confirmText: 'Remove',
      onConfirm: async () => {
        setConfirmModal(null);
        const res = await request(`/api/teams/${teamId}/remove-player/${playerId}`, { method: 'POST' });
        if (res?.error) toast(res.error, 'error');
        else {
          toast(`${playerName} removed — ${res.refund} pts refunded`, 'success');
          setDetailTeam(prev => {
            if (!prev || prev._id !== teamId) return prev;
            const updated = (prev.players || []).filter(p => p._id !== playerId);
            return {
              ...prev,
              players: updated,
              playerCount: Math.max(0, (prev.playerCount || updated.length + 1) - 1),
              budget: (prev.budget || 0) + (res.refund || 0),
              pointsSpent: Math.max(0, (prev.pointsSpent || 0) - (res.refund || 0)),
            };
          });
          load();
        }
      },
    });
  };

  const openAddPlayerModal = async (team) => {
    setAddPlayerModalTeam(team);
    setSelectedPlayerId('');
    setCustomPrice('');
    setPlayerSearchQuery('');
    setLoadingAvailable(true);
    try {
      const res = await request(`/api/players?sport=${sport}&pageSize=500`);
      if (res?.players) {
        const unassigned = res.players.filter(
          p => !p.soldTo && p.status !== 'sold' && !p.isCaptain && p.status !== 'captain'
        );
        setAvailablePlayers(unassigned);
      }
    } catch (err) {
      console.error('Failed to load available players:', err);
      toast('Failed to load available players', 'error');
    } finally {
      setLoadingAvailable(false);
    }
  };

  const handleAddPlayerSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!addPlayerModalTeam || !selectedPlayerId || submittingAddPlayer) return;

    const selPlayer = availablePlayers.find(p => p._id === selectedPlayerId);
    if (!selPlayer) return toast('Please select a player', 'warning');

    const priceNum = customPrice !== '' ? Number(customPrice) : (selPlayer.basePrice || 20);
    if (isNaN(priceNum) || priceNum < 0) {
      return toast('Please enter a valid non-negative price', 'warning');
    }

    if (addPlayerModalTeam.budget < priceNum) {
      return toast(`Team has only ${addPlayerModalTeam.budget} pts available`, 'warning');
    }

    setSubmittingAddPlayer(true);
    try {
      const res = await request(`/api/teams/${addPlayerModalTeam._id}/add-player`, {
        method: 'POST',
        body: JSON.stringify({
          playerId: selectedPlayerId,
          price: priceNum,
        }),
      });

      if (res?.error) {
        toast(res.error, 'error');
      } else {
        toast(res.message || 'Player added successfully!', 'success');
        setDetailTeam(prev => {
          if (!prev || prev._id !== addPlayerModalTeam._id) return prev;
          const newPlayerObj = res.player || { ...selPlayer, soldPrice: priceNum, soldTo: prev._id };
          const updatedSquad = [...(prev.players || []).filter(p => p._id !== newPlayerObj._id), newPlayerObj];
          return {
            ...prev,
            players: updatedSquad,
            playerCount: (prev.playerCount || 0) + 1,
            budget: Math.max(0, (prev.budget || 0) - priceNum),
            pointsSpent: (prev.pointsSpent || 0) + priceNum,
          };
        });
        setAddPlayerModalTeam(null);
        load();
      }
    } catch {
      toast('Failed to add player to team', 'error');
    } finally {
      setSubmittingAddPlayer(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen lg:h-[calc(100vh-48px)] bg-[#f8f6f0]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 lg:px-8 py-4 sm:py-5 border-b border-[#e8e2d5] bg-white gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-bold font-serif text-[#111827] flex items-center gap-2">
            {isFootball ? (
              <FootballIcon className="w-5 h-5 text-[#0d3a24]" />
            ) : (
              <CricketIcon className="w-5 h-5 text-[#c59b27]" />
            )}
            <span>{sportLabel} Teams</span>
          </h1>
          <p className="text-[#6b7280] text-xs mt-0.5">{teams.length} clubs enrolled</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={handleResetAll}
            disabled={resetting}
            className="flex items-center gap-2 bg-white hover:bg-amber-50/50 border border-[#e8e2d5] hover:border-[#c59b27] text-[#c59b27] text-xs font-semibold px-4 py-2 rounded-xl transition-all disabled:opacity-50 shadow-sm"
            title="Reset all teams, budgets, and squads to starting state"
          >
            <svg
              className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>{resetting ? 'Resetting...' : 'Reset All Teams'}</span>
          </button>
          <button
            onClick={() => setShowManageCaptainsModal(true)}
            className="bg-white hover:bg-[#faf8f5] border border-[#e8e2d5] hover:border-[#0d3a24] text-[#0d3a24] text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-sm flex items-center gap-1.5"
          >
            <span>Captains ({captains.length})</span>
          </button>
          <button
            onClick={openAdd}
            className="text-xs font-bold px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 bg-[#0d3a24] hover:bg-[#154d32] text-white shadow-sm"
          >
            + Add Team
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden p-3 sm:p-4 lg:p-8">
        <div className="h-full border border-[#e8e2d5] rounded-2xl overflow-hidden flex flex-col bg-white shadow-sm">
          {/* Header Bar */}
          <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#faf8f5] border-b border-[#e8e2d5] shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0d3a24]/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#c59b27]/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-stone-300" />
            <span className="text-[#6b7280] text-xs ml-2 font-mono">teams · {teams.length} total</span>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {teams.length === 0 ? (
              <div className="text-center py-16 text-[#9ca3af] text-sm">
                No {sportLabel.toLowerCase()} teams yet. Click &ldquo;+ Add Team&rdquo; to create one.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {teams.map(team => {
                  const maxPlayers = team.teamSize || 7;
                  const teamSquad = (team.players || []).filter(p => {
                    if (!p) return false;
                    if (p.soldTo) {
                      const soldToId = typeof p.soldTo === 'object' ? p.soldTo._id : p.soldTo;
                      return String(soldToId) === String(team._id);
                    }
                    return true;
                  });
                  const count = teamSquad.length;
                  const totalPurse = team.initialBudget || 1000;
                  const pct = Math.round(((team.pointsSpent || 0) / totalPurse) * 100);

                  return (
                    <div
                      key={team._id}
                      onClick={() => setDetailTeam(team)}
                      className="border border-[#e8e2d5] hover:border-[#0d3a24] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white cursor-pointer group"
                      title="Click to view full team information and squad"
                    >
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {team.logo ? (
                              <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-[#e8e2d5] bg-[#faf8f5] shrink-0">
                                <Image src={team.logo} alt={team.name} fill unoptimized className="object-contain p-1" />
                              </div>
                            ) : (
                              <div className="w-11 h-11 rounded-xl border border-[#e8e2d5] bg-[#faf8f5] flex items-center justify-center shrink-0">
                                <span className="text-[#0d3a24] text-base font-black">{team.name[0]}</span>
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3 className="text-[#111827] font-bold text-sm truncate group-hover:text-[#0d3a24] transition-colors">{team.name}</h3>
                                {team.isLocked && (
                                  <span className="text-[10px] font-bold uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded border border-red-200" title={team.lockReason || 'Anti-cheat violation'}>
                                    Locked
                                  </span>
                                )}
                              </div>
                              <p className="text-[#6b7280] text-xs truncate">
                                {team.captainId?.name ? (
                                  <span>Captain: <strong className="text-[#0d3a24]">{team.captainId.name}</strong></span>
                                ) : (
                                  <span className="text-[#9ca3af] italic">No captain</span>
                                )}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-black text-lg text-[#0d3a24] tabular-nums">{team.budget}</span>
                            <span className="text-[#6b7280] text-[10px] block font-medium">pts left</span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1.5 mb-3">
                          <div className="flex items-center justify-between text-[11px] text-[#6b7280]">
                            <span>
                              {team.captainId
                                ? `Captain + ${count}/${maxPlayers} players`
                                : `${count}/${maxPlayers} players`}
                            </span>
                            <span>{pct}% spent</span>
                          </div>
                          <div className="h-1.5 bg-[#f4efe6] rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all bg-[#0d3a24]" style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                        </div>

                        {/* Card actions */}
                        <div className="pt-2 border-t border-gray-100 flex flex-col gap-1.5">
                          {team.isLocked && (
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                const res = await request('/api/auction/unlock-captain', {
                                  method: 'POST',
                                  body: JSON.stringify({ teamId: team._id }),
                                });
                                if (res?.error) toast(res.error, 'error');
                                else {
                                  toast(`${team.name} captain unlocked!`, 'success');
                                  load();
                                }
                              }}
                              className="w-full text-xs py-1.5 rounded-lg font-bold transition-colors flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                            >
                              <span>Unlock Captain</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailTeam(team);
                            }}
                            className="w-full text-xs py-1.5 rounded-lg font-semibold transition-colors flex items-center justify-center gap-1.5 bg-[#f4efe6] text-[#0d3a24] hover:bg-[#0d3a24] hover:text-white"
                          >
                            <span>Squad</span>
                            <span className="text-[10px]">
                              ({team.captainId ? `1 + ${count}/${maxPlayers}` : `${count}/${maxPlayers}`})
                            </span>
                          </button>
                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEdit(team);
                              }}
                              className="text-xs text-[#4b5563] hover:text-[#111827] bg-white border border-[#e8e2d5] hover:bg-stone-50 py-1 rounded-lg transition-colors font-medium text-center"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleResetTeam(team);
                              }}
                              className="text-xs text-[#c59b27] hover:text-[#916922] bg-white border border-[#e8e2d5] hover:bg-amber-50/50 py-1 rounded-lg transition-colors font-medium text-center"
                              title="Reset team to initial budget"
                            >
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTeam(team);
                              }}
                              className="text-xs text-red-600 hover:text-white hover:bg-red-600 bg-white border border-red-200 py-1 rounded-lg transition-all font-medium text-center"
                              title="Delete this team"
                            >
                              Delete
                            </button>
                          </div>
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

      {/* Team Detail / Full Squad Modal */}
      {detailTeam && (() => {
        const detailSquad = (detailTeam.players || []).filter(p => {
          if (!p) return false;
          if (p.soldTo) {
            const soldToId = typeof p.soldTo === 'object' ? p.soldTo._id : p.soldTo;
            return String(soldToId) === String(detailTeam._id);
          }
          return true;
        });

        return (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-fade-in">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#e8e2d5] shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                {detailTeam.logo ? (
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-[#e8e2d5] bg-[#faf8f5] shrink-0 p-1">
                    <Image src={detailTeam.logo} alt={detailTeam.name} fill unoptimized className="object-contain p-1" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl border border-[#e8e2d5] bg-[#faf8f5] flex items-center justify-center shrink-0">
                    <span className="text-2xl font-black text-[#0d3a24]">{detailTeam.name[0]}</span>
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h2 className="text-xl sm:text-2xl font-bold font-serif text-[#111827] truncate">
                      {detailTeam.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 bg-[#f4efe6] border border-[#e8e2d5] px-2.5 py-0.5 rounded-full text-xs font-bold text-[#0d3a24]">
                      {isFootball ? <FootballIcon className="w-3.5 h-3.5 text-[#0d3a24]" /> : <CricketIcon className="w-3.5 h-3.5 text-[#c59b27]" />}
                      {sportLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b7280]">
                    Captain:{' '}
                    {detailTeam.captainId?.name ? (
                      <strong className="text-[#111827] font-semibold">{detailTeam.captainId.name} ({detailTeam.captainId.email})</strong>
                    ) : (
                      <span className="italic text-[#9ca3af]">No captain assigned</span>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailTeam(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-[#4b5563] flex items-center justify-center transition-colors shrink-0 text-base font-bold"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4 shrink-0">
              <div className="bg-[#faf8f5] border border-[#e8e2d5] rounded-2xl p-3 text-center">
                <span className="text-[#6b7280] text-[10px] uppercase font-bold tracking-wider block">Purse Left</span>
                <span className="text-xl sm:text-2xl font-black text-[#0d3a24] tabular-nums block">{detailTeam.budget}</span>
                <span className="text-[#9ca3af] text-[10px]">pts remaining</span>
              </div>
              <div className="bg-[#faf8f5] border border-[#e8e2d5] rounded-2xl p-3 text-center">
                <span className="text-[#6b7280] text-[10px] uppercase font-bold tracking-wider block">Points Spent</span>
                <span className="text-xl sm:text-2xl font-black text-[#c59b27] tabular-nums block">{detailTeam.pointsSpent || 0}</span>
                <span className="text-[#9ca3af] text-[10px]">pts used</span>
              </div>
              <div className="bg-[#faf8f5] border border-[#e8e2d5] rounded-2xl p-3 text-center">
                <span className="text-[#6b7280] text-[10px] uppercase font-bold tracking-wider block">Squad Capacity</span>
                <span className="text-xl sm:text-2xl font-black text-[#111827] tabular-nums block">
                  {detailTeam.captainId ? `${1 + detailSquad.length} / ${1 + (detailTeam.teamSize || 7)}` : `${detailSquad.length} / ${detailTeam.teamSize || 7}`}
                </span>
                <span className="text-[#9ca3af] text-[10px]">
                  {detailTeam.captainId ? `1 Captain + ${detailSquad.length}/${detailTeam.teamSize || 7} players` : 'players signed'}
                </span>
              </div>
            </div>

            {/* Squad List Section */}
            <div className="flex-1 overflow-y-auto pr-1 min-h-[160px]">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs uppercase font-bold tracking-wider text-[#6b7280]">
                  {detailTeam.captainId
                    ? `Team Roster (Captain + ${detailSquad.length} / ${detailTeam.teamSize || 7} Players)`
                    : `Signed Squad Members (${detailSquad.length} / ${detailTeam.teamSize || 7})`}
                </h3>
                {detailSquad.length < (detailTeam.teamSize || 7) ? (
                  <button
                    type="button"
                    onClick={() => openAddPlayerModal(detailTeam)}
                    className="inline-flex items-center gap-1.5 bg-[#0d3a24] hover:bg-[#154d32] text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all shadow-xs"
                    title="Add a player of your choice to this squad"
                  >
                    <span>+</span> Add Player
                  </button>
                ) : (
                  <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                    Squad Full
                  </span>
                )}
              </div>

              {/* Captain First in Roster */}
              {detailTeam.captainId && (
                <div className="mb-2.5 flex items-center justify-between bg-[#f4efe6]/80 border border-[#0d3a24]/25 rounded-2xl px-3.5 py-2.5 shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {detailTeam.captainId.playerId?.photo ? (
                      <div className="relative w-10 h-10 rounded-xl overflow-hidden border-2 border-[#c59b27] bg-white shrink-0">
                        <Image src={detailTeam.captainId.playerId.photo} alt={detailTeam.captainId.name} fill unoptimized className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-xl border-2 border-[#c59b27] bg-[#0d3a24] flex items-center justify-center shrink-0 text-xs font-black text-[#c59b27]">
                        {detailTeam.captainId.name?.[0] || 'C'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-sm font-bold text-[#111827] truncate">{detailTeam.captainId.name}</h4>
                        <span className="text-[9px] font-black uppercase tracking-wider bg-[#0d3a24] text-[#c59b27] px-2 py-0.5 rounded-full">
                          Captain
                        </span>
                      </div>
                      <div className="flex gap-1 mt-0.5">
                        {displaySkills(detailTeam.captainId.playerId?.skills || []).slice(0, 2).map(s => (
                          <SkillBadge key={s} skill={s} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-black text-[#0d3a24] block">Leader</span>
                    <span className="text-[10px] text-[#6b7280] block">{detailTeam.captainId.email}</span>
                  </div>
                </div>
              )}

              {detailSquad.length === 0 ? (
                <div className="text-center py-10 bg-[#faf8f5] rounded-2xl border border-dashed border-[#e8e2d5] p-6">
                  <div className="w-10 h-10 rounded-full bg-white border border-[#e8e2d5] flex items-center justify-center mx-auto mb-2 text-[#9ca3af]">
                    —
                  </div>
                  <p className="text-sm font-semibold text-[#111827]">No players acquired yet</p>
                  <p className="text-xs text-[#6b7280] mt-1 mb-3">Players won in the live auction or assigned to this team will be shown here.</p>
                  <button
                    type="button"
                    onClick={() => openAddPlayerModal(detailTeam)}
                    className="inline-flex items-center gap-1.5 bg-[#0d3a24] hover:bg-[#154d32] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-xs"
                  >
                    <span>+</span> Add Player
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {detailSquad.map(p => (
                    <div
                      key={p._id}
                      className="flex items-center justify-between bg-white border border-[#e8e2d5] hover:border-[#0d3a24]/30 rounded-2xl px-3.5 py-2.5 shadow-xs transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {p.photo ? (
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-[#e8e2d5] bg-[#faf8f5] shrink-0">
                            <Image src={p.photo} alt={p.name} fill unoptimized className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl border border-[#e8e2d5] bg-[#faf8f5] flex items-center justify-center shrink-0 text-xs font-bold text-[#0d3a24]">
                            {p.name?.[0] || 'P'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-[#111827] truncate">{p.name}</h4>
                          <div className="flex gap-1 mt-0.5">
                            {displaySkills(p.skills || []).slice(0, 2).map(s => <SkillBadge key={s} skill={s} />)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className="text-sm font-black text-[#0d3a24] tabular-nums block">{p.soldPrice} pts</span>
                          <span className="text-[10px] text-[#9ca3af] block">sold price</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(detailTeam._id, p._id, p.name, p.soldPrice)}
                          className="text-xs text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1.5 rounded-xl transition-colors font-bold"
                          title="Remove player from squad and refund points"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-4 mt-3 border-t border-[#e8e2d5] shrink-0 gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={detailSquad.length >= (detailTeam.teamSize || 7)}
                  onClick={() => openAddPlayerModal(detailTeam)}
                  className="bg-[#0d3a24] hover:bg-[#154d32] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-xs inline-flex items-center gap-1.5"
                  title={detailSquad.length >= (detailTeam.teamSize || 7) ? 'Squad is full' : 'Add a player to this team'}
                >
                  <span>+</span> Add Player
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = detailTeam;
                    setDetailTeam(null);
                    openEdit(t);
                  }}
                  className="bg-white border border-[#e8e2d5] hover:bg-stone-50 text-[#111827] text-xs font-bold px-4 py-2.5 rounded-xl transition-colors shadow-xs"
                >
                  Edit Team Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = detailTeam;
                    setDetailTeam(null);
                    handleResetTeam(t);
                  }}
                  className="bg-white border border-amber-200 hover:bg-amber-50/50 text-[#c59b27] text-xs font-bold px-4 py-2.5 rounded-xl transition-colors shadow-xs"
                >
                  Reset Team
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = detailTeam;
                    setDetailTeam(null);
                    handleDeleteTeam(t);
                  }}
                  className="bg-white border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold px-4 py-2.5 rounded-xl transition-colors shadow-xs"
                >
                  Delete Team
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDetailTeam(null)}
                className="bg-stone-200 hover:bg-stone-300 text-[#111827] text-xs font-bold px-6 py-2.5 rounded-xl transition-all shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Add Player to Team Modal */}
      {addPlayerModalTeam && (() => {
        const teamSquadCount = (addPlayerModalTeam.players || []).length;
        const maxCapacity = addPlayerModalTeam.teamSize || 7;
        const filteredPlayers = availablePlayers.filter(p => {
          if (!playerSearchQuery.trim()) return true;
          const q = playerSearchQuery.toLowerCase();
          const nameMatch = (p.name || '').toLowerCase().includes(q);
          const skillMatch = (p.skills || []).some(s => s.toLowerCase().includes(q));
          return nameMatch || skillMatch;
        });
        const selectedPlayer = availablePlayers.find(p => p._id === selectedPlayerId);
        const priceNum = customPrice !== '' ? Number(customPrice) : (selectedPlayer?.basePrice || 20);
        const remainingBudget = (addPlayerModalTeam.budget || 0) - (isNaN(priceNum) ? 0 : priceNum);
        const isBudgetExceeded = remainingBudget < 0;

        return (
          <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-lg shadow-2xl border border-gray-100 flex flex-col max-h-[92vh]">
              {/* Header */}
              <div className="flex items-start justify-between pb-3 border-b border-[#e8e2d5] shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0d3a24]" />
                    <h2 className="text-lg font-bold font-serif text-[#111827]">
                      Add Player to {addPlayerModalTeam.name}
                    </h2>
                  </div>
                  <p className="text-xs text-[#6b7280] mt-0.5">
                    Available Purse: <span className="font-bold text-[#0d3a24]">{addPlayerModalTeam.budget} pts</span> • Squad: <span className="font-bold text-[#111827]">{teamSquadCount} / {maxCapacity}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddPlayerModalTeam(null)}
                  className="w-8 h-8 rounded-full bg-[#faf8f5] hover:bg-stone-200 text-[#6b7280] flex items-center justify-center text-sm font-bold transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <form onSubmit={handleAddPlayerSubmit} className="flex flex-col flex-1 min-h-0 pt-4 space-y-4">
                {/* Search Bar */}
                <div className="shrink-0">
                  <label className="text-xs font-semibold text-[#4b5563] mb-1.5 block">
                    Select Available {sportLabel} Player
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={playerSearchQuery}
                      onChange={e => setPlayerSearchQuery(e.target.value)}
                      placeholder="Search by player name or skill..."
                      className="w-full bg-[#faf8f5] border border-[#e8e2d5] rounded-xl pl-9 pr-8 py-2 text-sm text-[#111827] placeholder-[#9ca3af] focus:outline-none focus:border-[#0d3a24] focus:bg-white transition-all shadow-2xs"
                    />
                    <svg className="w-4 h-4 text-[#9ca3af] absolute left-3 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    {playerSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setPlayerSearchQuery('')}
                        className="text-xs text-[#9ca3af] hover:text-[#111827] absolute right-2.5 top-2.5 font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Available Players List */}
                <div className="flex-1 overflow-y-auto border border-[#e8e2d5] rounded-2xl p-2 bg-[#faf8f5]/60 min-h-[160px] max-h-[220px]">
                  {loadingAvailable ? (
                    <div className="flex items-center justify-center h-32">
                      <Spinner size="md" />
                    </div>
                  ) : filteredPlayers.length === 0 ? (
                    <div className="text-center py-8 text-[#9ca3af] text-xs">
                      {availablePlayers.length === 0
                        ? `No unassigned ${sportLabel} players available in the pool.`
                        : 'No players match your search.'}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {filteredPlayers.map(p => {
                        const isSelected = selectedPlayerId === p._id;
                        return (
                          <div
                            key={p._id}
                            onClick={() => {
                              setSelectedPlayerId(p._id);
                              setCustomPrice(p.basePrice !== undefined ? String(p.basePrice) : '20');
                            }}
                            className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer border transition-all ${
                              isSelected
                                ? 'bg-[#0d3a24]/10 border-[#0d3a24] ring-1 ring-[#0d3a24]'
                                : 'bg-white border-[#e8e2d5] hover:border-[#0d3a24]/40 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {p.photo ? (
                                <div className="relative w-8 h-8 rounded-lg border border-[#e8e2d5] overflow-hidden bg-[#faf8f5] shrink-0">
                                  <Image src={p.photo} alt={p.name} fill unoptimized className="object-cover" />
                                </div>
                              ) : (
                                <div className="w-8 h-8 rounded-lg border border-[#e8e2d5] bg-[#faf8f5] flex items-center justify-center shrink-0 text-xs font-bold text-[#0d3a24]">
                                  {p.name?.[0] || 'P'}
                                </div>
                              )}
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-[#111827] truncate">{p.name}</h4>
                                <div className="flex gap-1 mt-0.5">
                                  {displaySkills(p.skills || []).slice(0, 2).map(s => <SkillBadge key={s} skill={s} />)}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-xs font-black text-[#0d3a24] tabular-nums block">
                                Base: {p.basePrice || 20} pts
                              </span>
                              <span className={`text-[10px] font-bold block ${isSelected ? 'text-[#0d3a24]' : 'text-[#9ca3af]'}`}>
                                {isSelected ? 'Selected ✓' : 'Click to select'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected Player Details & Points Assignment */}
                {selectedPlayer && (
                  <div className="shrink-0 bg-white border border-[#e8e2d5] rounded-2xl p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#4b5563]">
                        Assignment Points / Cost
                      </span>
                      <span className="text-xs text-[#6b7280]">
                        Base Price: <strong className="text-[#111827]">{selectedPlayer.basePrice || 20} pts</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          min="0"
                          value={customPrice}
                          onChange={e => setCustomPrice(e.target.value)}
                          placeholder={String(selectedPlayer.basePrice || 20)}
                          className={`w-full bg-[#faf8f5] border rounded-xl px-3.5 py-2 text-sm font-bold tabular-nums text-[#111827] focus:outline-none focus:bg-white transition-all ${
                            isBudgetExceeded ? 'border-red-400 focus:border-red-500' : 'border-[#e8e2d5] focus:border-[#0d3a24]'
                          }`}
                        />
                        <span className="absolute right-3 top-2 text-xs font-bold text-[#9ca3af]">pts</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCustomPrice(String(selectedPlayer.basePrice || 20))}
                        className="px-2.5 py-2 text-xs font-bold rounded-xl border border-[#e8e2d5] bg-white hover:bg-stone-50 text-[#4b5563]"
                        title="Reset to Base Price"
                      >
                        Base
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomPrice(prev => String(Math.max(0, (Number(prev) || selectedPlayer.basePrice || 20) + 5)))}
                        className="px-2.5 py-2 text-xs font-bold rounded-xl border border-[#e8e2d5] bg-white hover:bg-stone-50 text-[#0d3a24]"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomPrice(prev => String(Math.max(0, (Number(prev) || selectedPlayer.basePrice || 20) + 10)))}
                        className="px-2.5 py-2 text-xs font-bold rounded-xl border border-[#e8e2d5] bg-white hover:bg-stone-50 text-[#0d3a24]"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomPrice(prev => String(Math.max(0, (Number(prev) || selectedPlayer.basePrice || 20) + 25)))}
                        className="px-2.5 py-2 text-xs font-bold rounded-xl border border-[#e8e2d5] bg-white hover:bg-stone-50 text-[#0d3a24]"
                      >
                        +25
                      </button>
                    </div>

                    {/* Purse summary */}
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-100">
                      <span className="text-[#6b7280]">
                        Purse after deduction:
                      </span>
                      <span className={`font-black tabular-nums ${isBudgetExceeded ? 'text-red-600' : 'text-[#0d3a24]'}`}>
                        {remainingBudget} pts
                        {isBudgetExceeded && ' (Insufficient!)'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#e8e2d5] shrink-0">
                  <button
                    type="button"
                    onClick={() => setAddPlayerModalTeam(null)}
                    disabled={submittingAddPlayer}
                    className="px-4 py-2.5 text-xs font-bold text-[#6b7280] hover:text-[#111827] bg-[#faf8f5] hover:bg-stone-200 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedPlayerId || isBudgetExceeded || submittingAddPlayer}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-[#0d3a24] hover:bg-[#154d32] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                  >
                    {submittingAddPlayer ? (
                      <>
                        <Spinner size="sm" /> Adding Player...
                      </>
                    ) : (
                      <>
                        <span>+</span> Add Player ({priceNum} pts)
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Add / Edit Team Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl border border-gray-100">
            <h2 className="text-xl font-bold font-serif text-[#111827] mb-5">
              {editId ? `Edit ${sportLabel} Team` : `Add ${sportLabel} Team`}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#4b5563] mb-1.5 block">Team Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder={isFootball ? 'e.g. Madrid Stars' : 'e.g. Thunder Hawks'}
                  className="w-full bg-white border border-[#e8e2d5] rounded-xl px-3.5 py-2.5 text-[#111827] text-sm focus:outline-none focus:border-[#0d3a24] shadow-sm transition-colors"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#4b5563] mb-1.5 block">Team Logo</label>
                <LogoUpload value={form.logo} onChange={url => setForm(f => ({ ...f, logo: url }))} token={token} toast={toast} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#4b5563] block">Assign Captain (from Players)</label>
                  <button
                    type="button"
                    onClick={openMakeCaptainModal}
                    className="text-xs text-[#0d3a24] hover:underline flex items-center gap-1 font-bold"
                  >
                    + Make Player Captain
                  </button>
                </div>
                <CaptainSelect
                  captains={captains}
                  value={form.captainId}
                  currentTeamId={editId}
                  onChange={val => setForm(f => ({ ...f, captainId: val }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#4b5563] mb-1.5 block">Budget (pts) *</label>
                  <input
                    type="number"
                    min="0"
                    value={form.budget}
                    onChange={e => {
                      const val = e.target.value;
                      setForm(f => ({ ...f, budget: val === '' ? '' : Math.max(0, Number(val)) }));
                    }}
                    placeholder="1000"
                    className="w-full bg-white border border-[#e8e2d5] rounded-xl px-3.5 py-2.5 text-[#111827] text-sm focus:outline-none focus:border-[#0d3a24] shadow-sm transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4b5563] mb-1.5 block">Players Count (+ Captain) *</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={form.teamSize}
                    onChange={e => {
                      const val = e.target.value;
                      setForm(f => ({ ...f, teamSize: val === '' ? '' : Math.max(1, Number(val)) }));
                    }}
                    placeholder="7"
                    className="w-full bg-white border border-[#e8e2d5] rounded-xl px-3.5 py-2.5 text-[#111827] text-sm focus:outline-none focus:border-[#0d3a24] shadow-sm transition-colors"
                  />
                </div>
              </div>
              <div className="bg-[#faf8f5] border border-[#e8e2d5] rounded-xl px-3.5 py-2 text-xs text-[#4b5563]">
                {(() => {
                  const selCap = captains.find(c => c._id === form.captainId);
                  const numPlayers = Number(form.teamSize) || 0;
                  return selCap ? (
                    <span>
                      Squad: <strong className="text-[#0d3a24]">1 Captain ({selCap.name})</strong> + <strong>{numPlayers} Players</strong> = <strong className="text-[#111827]">{1 + numPlayers} Total</strong>
                    </span>
                  ) : (
                    <span>
                      Assign a captain above to build a squad of <strong className="text-[#111827]">1 Captain + {numPlayers} Players</strong>.
                    </span>
                  );
                })()}
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-2">
              {editId && (
                <button
                  type="button"
                  onClick={() => {
                    const teamToDelete = teams.find(t => t._id === editId);
                    if (teamToDelete) handleDeleteTeam(teamToDelete);
                  }}
                  className="bg-white hover:bg-red-50 text-red-600 border border-red-200 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors"
                >
                  Delete
                </button>
              )}
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditId(null); }}
                className="flex-1 bg-[#f3f4f6] text-[#374151] font-semibold py-2.5 rounded-xl text-sm hover:bg-[#e5e7eb] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-[#0d3a24] hover:bg-[#154d32] text-white font-semibold py-2.5 rounded-xl text-sm shadow-md transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {saving ? <Spinner size="sm" /> : 'Save Team'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Make Player a Captain Modal */}
      {showCaptainModal && (() => {
        const filteredEligible = eligiblePlayers.filter(p => {
          if (!capPlayerSearch.trim()) return true;
          const q = capPlayerSearch.toLowerCase();
          return (p.name || '').toLowerCase().includes(q) || (p.skills || []).some(s => s.toLowerCase().includes(q));
        });
        const selectedPlayer = eligiblePlayers.find(p => p._id === selectedCapPlayerId);
        return (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
              <h3 className="text-lg font-bold font-serif text-[#111827] mb-1 flex items-center gap-2">
                {isFootball ? <FootballIcon className="w-5 h-5 text-[#0d3a24]" /> : <CricketIcon className="w-5 h-5 text-[#c59b27]" />}
                <span>Make Player a {sportLabel} Captain</span>
              </h3>
              <p className="text-[#6b7280] text-xs mb-4">
                Select an existing {sportLabel.toLowerCase()} player first, then set their captain login credentials.
              </p>

              <div className="space-y-3.5 flex-1 min-h-0 flex flex-col">
                <div>
                  <label className="text-xs font-semibold text-[#4b5563] block mb-1">1. Select Player *</label>
                  <input
                    type="text"
                    value={capPlayerSearch}
                    onChange={e => setCapPlayerSearch(e.target.value)}
                    placeholder="Search players by name or skill..."
                    className="w-full bg-[#faf8f5] border border-[#e8e2d5] rounded-xl px-3.5 py-2 text-xs text-[#111827] focus:outline-none focus:border-[#0d3a24] mb-2"
                  />
                  <div className="border border-[#e8e2d5] rounded-2xl p-2 bg-[#faf8f5]/60 max-h-40 overflow-y-auto space-y-1">
                    {loadingEligible ? (
                      <div className="flex items-center justify-center py-6"><Spinner size="sm" /></div>
                    ) : filteredEligible.length === 0 ? (
                      <div className="text-center py-6 text-xs text-[#9ca3af] px-3">
                        {eligiblePlayers.length === 0
                          ? `No available ${sportLabel.toLowerCase()} players found. Please add players in the Players section first.`
                          : 'No players match your search.'}
                      </div>
                    ) : (
                      filteredEligible.map(p => {
                        const isSel = selectedCapPlayerId === p._id;
                        return (
                          <button
                            key={p._id}
                            type="button"
                            onClick={() => setSelectedCapPlayerId(p._id)}
                            className={`w-full flex items-center justify-between p-2 rounded-xl border text-left transition-all ${
                              isSel
                                ? 'bg-[#0d3a24]/10 border-[#0d3a24] ring-1 ring-[#0d3a24]'
                                : 'bg-white border-[#e8e2d5] hover:border-[#0d3a24]/40'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {p.photo ? (
                                <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-[#e8e2d5] shrink-0">
                                  <Image src={p.photo} alt={p.name} fill unoptimized className="object-cover" />
                                </div>
                              ) : (
                                <div className="w-8 h-8 rounded-lg border border-[#e8e2d5] bg-[#faf8f5] flex items-center justify-center shrink-0 text-xs font-bold text-[#0d3a24]">
                                  {p.name?.[0] || 'P'}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#111827] truncate">{p.name}</div>
                                <div className="text-[10px] text-[#6b7280] truncate">{(p.skills || []).join(', ') || p.gender}</div>
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold shrink-0 ml-2 ${isSel ? 'text-[#0d3a24]' : 'text-[#9ca3af]'}`}>
                              {isSel ? 'Selected ✓' : 'Select'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                  {selectedPlayer && (
                    <p className="text-[11px] text-[#0d3a24] font-semibold mt-1.5">
                      Selected Player: <strong>{selectedPlayer.name}</strong>
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#4b5563] block mb-1">2. Email Address (Gmail) *</label>
                  <input
                    type="email"
                    value={newCapEmail}
                    onChange={e => setNewCapEmail(e.target.value)}
                    placeholder="captain@example.com"
                    className="w-full bg-white border border-[#e8e2d5] rounded-xl px-3.5 py-2 text-sm text-[#111827] focus:outline-none focus:border-[#0d3a24] shadow-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#4b5563] block mb-1">3. Password *</label>
                  <input
                    type="password"
                    value={newCapPass}
                    onChange={e => setNewCapPass(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-white border border-[#e8e2d5] rounded-xl px-3.5 py-2 text-sm text-[#111827] focus:outline-none focus:border-[#0d3a24] shadow-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-5 pt-3 border-t border-[#e8e2d5]">
                <button
                  type="button"
                  onClick={() => setShowCaptainModal(false)}
                  className="flex-1 bg-[#f3f4f6] text-[#374151] font-semibold py-2.5 rounded-xl text-sm hover:bg-[#e5e7eb] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateCaptain}
                  disabled={creatingCap || !selectedCapPlayerId}
                  className="flex-1 bg-[#0d3a24] hover:bg-[#154d32] text-white font-semibold py-2.5 rounded-xl text-sm shadow-md transition-all disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {creatingCap ? <Spinner size="sm" /> : 'Make Captain'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Manage Captains Modal */}
      {showManageCaptainsModal && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-lg shadow-2xl border border-gray-100 flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between pb-3 border-b border-[#e8e2d5]">
              <div>
                <h3 className="text-lg font-bold font-serif text-[#111827]">{sportLabel} Captains ({captains.length})</h3>
                <p className="text-xs text-[#6b7280]">Captains are promoted from existing {sportLabel.toLowerCase()} players.</p>
              </div>
              <button
                type="button"
                onClick={openMakeCaptainModal}
                className="bg-[#0d3a24] hover:bg-[#154d32] text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all"
              >
                + Make Captain
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2 min-h-[140px]">
              {captains.length === 0 ? (
                <div className="text-center py-10 text-xs text-[#9ca3af]">
                  No {sportLabel.toLowerCase()} captains yet. Click &ldquo;+ Make Captain&rdquo; to promote a player.
                </div>
              ) : (
                captains.map(cap => (
                  <div key={cap._id} className="flex items-center justify-between bg-[#faf8f5] border border-[#e8e2d5] rounded-2xl px-3.5 py-2.5 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {cap.playerId?.photo ? (
                        <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-[#c59b27] bg-white shrink-0">
                          <Image src={cap.playerId.photo} alt={cap.name} fill unoptimized className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-xl border border-[#c59b27] bg-[#0d3a24] flex items-center justify-center shrink-0 text-xs font-bold text-[#c59b27]">
                          {cap.name?.[0] || 'C'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-[#111827] truncate">{cap.name}</span>
                          {cap.teamId?.name ? (
                            <span className="text-[10px] font-bold bg-[#0d3a24]/10 text-[#0d3a24] px-2 py-0.5 rounded-full">
                              {cap.teamId.name}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold bg-stone-200 text-stone-600 px-2 py-0.5 rounded-full">
                              Unassigned
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6b7280] truncate">{cap.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCaptain(cap)}
                      className="text-xs text-red-600 hover:bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-xl font-semibold shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-[#e8e2d5] flex justify-end">
              <button
                type="button"
                onClick={() => setShowManageCaptainsModal(false)}
                className="bg-stone-200 hover:bg-stone-300 text-[#111827] text-xs font-bold px-5 py-2 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-sm shadow-2xl border border-gray-100">
            <h3 className="text-lg font-bold font-serif text-[#111827] mb-2">{confirmModal.title}</h3>
            <p className="text-[#6b7280] text-xs leading-relaxed mb-6">{confirmModal.message}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 bg-[#f3f4f6] text-[#374151] font-semibold py-2.5 rounded-xl text-sm hover:bg-[#e5e7eb] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className={`flex-1 text-white font-semibold py-2.5 rounded-xl text-sm shadow-md transition-all ${
                  confirmModal.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#0d3a24] hover:bg-[#154d32]'
                }`}
              >
                {confirmModal.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
