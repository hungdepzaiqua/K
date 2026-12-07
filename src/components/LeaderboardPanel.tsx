import { useCallback, useEffect, useState } from 'react';
import { Award, Crown, Flame, RefreshCw, ShieldAlert, Swords, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../game/clubTypes';
import { PixelSpriteImg } from './PixelSpriteImg';

interface LeaderboardPanelProps {
  currentPlayerId: string;
  isAdmin?: boolean;
}

type SortCategory = 'endless' | 'power' | 'boss';

export function LeaderboardPanel({ currentPlayerId, isAdmin }: LeaderboardPanelProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<SortCategory>('endless');

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard');
      if (res.ok) {
        const data = (await res.json()) as { entries?: LeaderboardEntry[] };
        setEntries(data.entries ?? []);
      }
    } catch {
      // Ignore temporary network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  const sorted = [...entries].sort((a, b) => {
    if (category === 'endless') {
      return b.bestEndlessFloor - a.bestEndlessFloor || b.squadPower - a.squadPower;
    }
    if (category === 'power') {
      return b.squadPower - a.squadPower || b.bestEndlessFloor - a.bestEndlessFloor;
    }
    return b.clubBossKills - a.clubBossKills || b.totalKills - a.totalKills;
  });

  return (
    <section className="space-y-5">
      {isAdmin && (
        <div
          data-testid="admin-leaderboard-banner"
          className="p-3.5 rounded-xl bg-rose-950/70 border-2 border-rose-500/70 text-xs text-rose-200 flex items-center gap-3 shadow-sm"
        >
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
          <div className="leading-relaxed">
            <span className="font-bold text-white uppercase tracking-wider text-[11px] block">
              🛡️ Chế độ Admin Sandbox đang kích hoạt:
            </span>
            Bạn đang ở chế độ thử nghiệm an toàn. Dữ liệu chỉ số của bạn <strong>đã bị ngắt kết nối và tự động xóa</strong> khỏi Bảng Xếp Hạng này. Các Chỉ Huy khác hoàn toàn cạnh tranh công bằng.
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-amber-300">
            Bảng Xếp Hạng Chỉ Huy
          </h1>
          <p className="text-sm text-slate-300">
            Vinh danh các Chỉ Huy leo Tháp Vô Tận cao nhất, Lực Chiến mạnh nhất và Săn Boss Club nhiều nhất.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
            <button
              type="button"
              onClick={() => setCategory('endless')}
              className={`px-3 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
                category === 'endless' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 inline mr-1" />
              Tháp Vô Tận
            </button>
            <button
              type="button"
              onClick={() => setCategory('power')}
              className={`px-3 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
                category === 'power' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Swords className="w-3.5 h-3.5 inline mr-1" />
              Lực Chiến
            </button>
            <button
              type="button"
              onClick={() => setCategory('boss')}
              className={`px-3 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
                category === 'boss' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Flame className="w-3.5 h-3.5 inline mr-1" />
              Săn Boss
            </button>
          </div>

          <button
            type="button"
            onClick={() => void fetchBoard()}
            aria-label="Làm mới bảng xếp hạng"
            className="pixel-btn p-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="pixel-panel rounded-xl overflow-hidden">
        {sorted.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Chưa có dữ liệu xếp hạng. Hãy leo Tháp Vô Tận hoặc nâng cấp đội hình để ghi danh đầu tiên!
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {sorted.map((entry, idx) => {
              const rank = idx + 1;
              const isMe = entry.playerId === currentPlayerId;
              const rankColor =
                rank === 1
                  ? 'bg-amber-500 text-slate-950 border-amber-200'
                  : rank === 2
                  ? 'bg-slate-300 text-slate-950 border-white'
                  : rank === 3
                  ? 'bg-orange-600 text-white border-orange-300'
                  : 'bg-slate-800 text-slate-300 border-slate-700';

              return (
                <div
                  key={entry.playerId}
                  data-testid={`leaderboard-row-${idx}`}
                  className={`p-4 flex flex-wrap items-center justify-between gap-4 ${
                    isMe ? 'bg-amber-500/10' : 'bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center font-mono-num font-bold text-sm shrink-0 ${rankColor}`}
                    >
                      {rank === 1 ? <Crown className="w-4 h-4" /> : `#${rank}`}
                    </div>
                    <div className="w-11 h-11 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                      <PixelSpriteImg
                        spriteId={entry.avatarId || 'shiba'}
                        alt={entry.playerName}
                        size={36}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-white flex items-center gap-2 truncate">
                        {entry.playerName}
                        {isMe && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold">
                            BẠN
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono-num text-slate-400">
                        Tổng quái hạ: {entry.totalKills}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:gap-6 text-xs font-mono-num">
                    <div className="text-right">
                      <div className="text-slate-400">Tháp Vô Tận</div>
                      <div className="text-amber-300 font-bold text-sm">
                        Tầng {entry.bestEndlessFloor}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-400">Lực Chiến</div>
                      <div className="text-emerald-300 font-bold text-sm">{entry.squadPower}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-400">Boss Club</div>
                      <div className="text-rose-300 font-bold text-sm inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        {entry.clubBossKills}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
