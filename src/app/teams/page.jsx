'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Spinner from '@/components/Spinner';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/teams-public`)
      .then(r => r.json())
      .then(d => { setTeams(d.teams || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const sorted = [...teams].sort((a, b) => (b.pointsSpent || 0) - (a.pointsSpent || 0));

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#111827]">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#e8e2d5] shadow-xs">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-20 h-8 shrink-0">
              <Image src="/RPL.png" alt="RPL" fill className="object-contain" priority />
            </div>
            <div>
              <span className="text-[#0d3a24] font-black text-sm uppercase tracking-wide block leading-none">RPL Auction</span>
              <span className="text-[#c59b27] text-[9px] uppercase font-bold tracking-wider">Tournament Teams</span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/audience" className="hidden sm:flex items-center gap-1.5 text-[#0d3a24] bg-[#f4efe6] border border-[#e8e2d5] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              Watch Live
            </Link>
            <Link href="/login" className="bg-[#0d3a24] hover:bg-[#154d32] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm">
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-5 pt-8 pb-16">
        <div className="mb-4">
          <Link href="/" className="text-[#6b7280] hover:text-[#0d3a24] text-xs font-semibold transition-colors">← Back to Home</Link>
        </div>
        <div className="mb-8">
          <p className="text-[#c59b27] text-xs uppercase tracking-widest font-bold mb-1">Franchise Rosters</p>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#111827]">Competing Teams</h1>
          <p className="text-[#6b7280] text-sm mt-0.5">{teams.length} franchises active in tournament</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24"><Spinner size="lg" /></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {sorted.map((team, idx) => {
              const maxBudget = team.initialBudget || ((team.budget || 0) + (team.pointsSpent || 0)) || 1000;
              const maxPlayers = team.teamSize || 7;
              const count = team.playerCount || team.players?.length || 0;
              const pct = Math.min(100, Math.round(((team.pointsSpent || 0) / maxBudget) * 100));
              const isOpen = expanded === team._id;

              return (
                <div
                  key={team._id}
                  className="bg-white border border-[#e8e2d5] hover:border-[#0d3a24]/30 rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-md shadow-xs flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : team._id)}
                    className="p-6 text-left w-full"
                  >
                    <div className="flex items-start justify-between gap-2 mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {team.logo ? (
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-[#e8e2d5] bg-[#faf8f5] shrink-0">
                            <Image src={team.logo} alt={team.name} fill unoptimized className="object-contain p-1" />
                          </div>
                        ) : (
                          <span className="w-8 h-8 rounded-full bg-[#f4efe6] text-[#0d3a24] font-bold text-xs flex items-center justify-center shrink-0 border border-[#e8e2d5]">
                            {idx + 1}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-[#111827] font-bold text-sm truncate">{team.name}</p>
                          <p className="text-[#0d3a24] text-xs font-semibold truncate mt-0.5">
                            {team.captainId?.name ? `Captain: ${team.captainId.name}` : 'No captain yet'}
                          </p>
                          <p className="text-[#6b7280] text-[11px] mt-0.5">
                            {team.captainId ? `Captain + ${count}/${maxPlayers} players` : `${count}/${maxPlayers} players signed`}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[#0d3a24] font-black text-base tabular-nums">{team.budget}</p>
                        <p className="text-[#c59b27] text-[10px] font-bold uppercase tracking-wider">pts left</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#f4efe6]">
                      <div className="h-2 bg-[#f4efe6] rounded-full overflow-hidden mb-2">
                        <div className="h-full bg-[#0d3a24] rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-[#6b7280] font-semibold">
                        <span>Spent: {team.pointsSpent || 0} pts</span>
                        <span>{isOpen ? 'Hide Squad ▲' : 'View Squad ▼'}</span>
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#e8e2d5] bg-[#faf8f5] p-3.5 space-y-1.5 max-h-60 overflow-y-auto">
                      {team.captainId && (
                        <div className="flex items-center justify-between rounded-xl px-3 py-2 bg-white border border-[#0d3a24]/30 gap-2 shadow-2xs">
                          <div className="min-w-0">
                            <p className="text-[#111827] text-xs font-bold truncate">{team.captainId.name}</p>
                            <p className="text-[#6b7280] text-[10px] truncate">{team.captainId.playerId?.skills?.[0] || 'Team Captain'}</p>
                          </div>
                          <span className="text-[9px] font-black uppercase bg-[#0d3a24] text-[#c59b27] px-2 py-0.5 rounded-full shrink-0">
                            Captain
                          </span>
                        </div>
                      )}
                      {(team.players || []).length === 0 ? (
                        <p className="text-[#9ca3af] text-xs text-center py-2">No auction players signed yet</p>
                      ) : (
                        (team.players || []).map(p => (
                          <div key={p._id} className="flex items-center justify-between rounded-xl px-3 py-2 bg-white border border-[#e8e2d5] gap-2 shadow-2xs">
                            <div className="min-w-0">
                              <p className="text-[#111827] text-xs font-semibold truncate">{p.name}</p>
                              <p className="text-[#6b7280] text-[10px] truncate">{p.skills?.[0] || 'Player'}</p>
                            </div>
                            <span className="text-[11px] font-black text-[#c59b27] tabular-nums shrink-0">{p.soldPrice} pts</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
