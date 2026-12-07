import { useEffect, useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { BOSSES, ELEMENT_LABELS, SHOP_ITEMS, STAGES, getSpecies } from '../../poke/pokemonData';
import {
  calculateCatchRate,
  computeSkillDamage,
  createOwnedPokemon,
  getActivePartyPokemon,
  grantBattleExpToParty,
  rollCaptureSuccess,
  useBagItemInBattle,
} from '../../poke/rules';
import type { ItemId, OwnedPokemon, PlayerSave, SkillDef, WildSpawn } from '../../poke/types';
import { PokemonPixelImg } from './PokemonPixelImg';

export type SoloBattleConfig =
  | { kind: 'wild'; spawn: WildSpawn }
  | { kind: 'boss'; bossId: string }
  | { kind: 'stage'; stageId: number }
  | { kind: 'arena_ai'; challengerIdx: number };

interface BattleModalProps {
  config: SoloBattleConfig;
  save: PlayerSave;
  onUpdateSave: (updater: (prev: PlayerSave) => PlayerSave) => void;
  onClose: () => void;
  onGoNurseHouse: () => void;
}

interface EnemyRuntime {
  speciesId: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  burnTurns: number;
  stunTurns: number;
  isBoss: boolean;
}

export function BattleModal({
  config,
  save,
  onUpdateSave,
  onClose,
  onGoNurseHouse,
}: BattleModalProps) {
  const [party, setParty] = useState<OwnedPokemon[]>(() => {
    const active = getActivePartyPokemon(save);
    return active.length > 0 ? active : [];
  });
  const [activeIdx, setActiveIdx] = useState<number>(() => {
    const active = getActivePartyPokemon(save);
    const firstAlive = active.findIndex((p) => p.hp > 0);
    return firstAlive >= 0 ? firstAlive : 0;
  });

  const [waveIdx, setWaveIdx] = useState(0);
  const [enemy, setEnemy] = useState<EnemyRuntime>(() => buildInitialEnemy(config, 0));
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [shield, setShield] = useState(0);
  const [subTab, setSubTab] = useState<'skills' | 'bag' | 'switch'>('skills');
  const [busy, setBusy] = useState(false);
  const [ballAnim, setBallAnim] = useState<null | { ball: string; status: 'throwing' | 'caught' | 'broke' }>(null);
  const [battleOutcome, setBattleOutcome] = useState<'fighting' | 'victory' | 'caught' | 'defeat'>('fighting');
  const [rewardBanner, setRewardBanner] = useState('');
  const [logs, setLogs] = useState<string[]>(() => [
    config.kind === 'wild'
      ? `${getSpecies(config.spawn.speciesId).name} hoang dã xuất hiện! Làm yếu nó để ném bóng dễ trúng hơn!`
      : `Trận chiến bắt đầu!`,
  ]);
  const [shakeEnemy, setShakeEnemy] = useState(false);
  const [shakeAlly, setShakeAlly] = useState(false);

  function buildInitialEnemy(cfg: SoloBattleConfig, wave: number): EnemyRuntime {
    if (cfg.kind === 'wild') {
      const sp = getSpecies(cfg.spawn.speciesId);
      const mult = 1 + (cfg.spawn.level - 1) * 0.14;
      const maxHp = Math.round(sp.baseHp * mult * (cfg.spawn.isBoss ? 2.2 : 1.0));
      return {
        speciesId: sp.id,
        name: cfg.spawn.isBoss ? `Boss ${sp.name}` : sp.name,
        level: cfg.spawn.level,
        hp: maxHp,
        maxHp,
        atk: Math.round(sp.baseAtk * mult * 0.9),
        def: Math.round(sp.baseDef * mult * 0.85),
        burnTurns: 0,
        stunTurns: 0,
        isBoss: Boolean(cfg.spawn.isBoss),
      };
    }
    if (cfg.kind === 'boss') {
      const boss = BOSSES.find((b) => b.id === cfg.bossId) ?? BOSSES[0];
      return {
        speciesId: boss.speciesId,
        name: boss.name,
        level: boss.level,
        hp: boss.maxHp,
        maxHp: boss.maxHp,
        atk: boss.atk,
        def: boss.def,
        burnTurns: 0,
        stunTurns: 0,
        isBoss: true,
      };
    }
    if (cfg.kind === 'stage') {
      const st = STAGES.find((s) => s.id === cfg.stageId) ?? STAGES[0];
      const waveList = st.waves[wave] ?? st.waves[0];
      const lead = waveList[0];
      const sp = getSpecies(lead.speciesId);
      const mult = 1 + (lead.level - 1) * 0.15;
      const maxHp = Math.round(sp.baseHp * mult * (lead.isBoss ? 1.85 : 1.1));
      return {
        speciesId: sp.id,
        name: lead.isBoss ? `Thủ Lĩnh ${sp.name}` : sp.name,
        level: lead.level,
        hp: maxHp,
        maxHp,
        atk: Math.round(sp.baseAtk * mult * 0.95),
        def: Math.round(sp.baseDef * mult * 0.9),
        burnTurns: 0,
        stunTurns: 0,
        isBoss: Boolean(lead.isBoss),
      };
    }
    // Arena AI
    const arenaPool = ['pikachu', 'charizard', 'lucario', 'dragonite'];
    const spId = arenaPool[cfg.challengerIdx % arenaPool.length];
    const sp = getSpecies(spId);
    const lvl = 5 + cfg.challengerIdx * 3;
    const mult = 1 + (lvl - 1) * 0.15;
    const maxHp = Math.round(sp.baseHp * mult * 1.45);
    return {
      speciesId: sp.id,
      name: `Đấu Sĩ ${sp.name}`,
      level: lvl,
      hp: maxHp,
      maxHp,
      atk: Math.round(sp.baseAtk * mult),
      def: Math.round(sp.baseDef * mult),
      burnTurns: 0,
      stunTurns: 0,
      isBoss: false,
    };
  }

  // Persist current party HP back to save whenever party changes
  const syncPartyHpToSave = (nextParty: OwnedPokemon[]) => {
    const byUid = new Map(nextParty.map((p) => [p.uid, p]));
    onUpdateSave((prev) => ({
      ...prev,
      collection: prev.collection.map((p) => byUid.get(p.uid) ?? p),
    }));
  };

  const activeAlly = party[activeIdx];
  const allySpecies = activeAlly ? getSpecies(activeAlly.speciesId) : getSpecies('pikachu');
  const enemySpecies = getSpecies(enemy.speciesId);

  const pushLog = (text: string) => {
    setLogs((prev) => [...prev.slice(-6), text]);
  };

  useEffect(() => {
    if (party.length > 0 && party.every((p) => p.hp <= 0) && battleOutcome === 'fighting') {
      setBattleOutcome('defeat');
      pokeAudio.play('defeat');
    }
  }, [party, battleOutcome]);

  const handleVictoryRewards = (caughtSpeciesId?: string) => {
    let goldEarned = 0;
    let ticketsEarned = 0;
    let expGain = 55;
    let bonusPotions = 0;

    if (config.kind === 'wild') {
      goldEarned = 90 + enemy.level * 22 + (enemy.isBoss ? 400 : 0);
      expGain = 45 + enemy.level * 14;
      if (enemy.isBoss) ticketsEarned = 1;
    } else if (config.kind === 'boss') {
      const boss = BOSSES.find((b) => b.id === config.bossId) ?? BOSSES[0];
      goldEarned = boss.rewardGold;
      ticketsEarned = boss.rewardTickets;
      bonusPotions = boss.rewardPotions;
      expGain = 140 + boss.level * 18;
    } else if (config.kind === 'stage') {
      const st = STAGES.find((s) => s.id === config.stageId) ?? STAGES[0];
      goldEarned = st.rewardGold;
      ticketsEarned = st.rewardTickets;
      expGain = st.rewardExp;
    } else {
      goldEarned = 360 + config.challengerIdx * 180;
      ticketsEarned = 1;
      expGain = 120;
    }

    onUpdateSave((prev) => {
      const byUid = new Map(party.map((p) => [p.uid, p]));
      let nextSave: PlayerSave = {
        ...prev,
        gold: prev.gold + goldEarned,
        tickets: prev.tickets + ticketsEarned,
        collection: prev.collection.map((p) => byUid.get(p.uid) ?? p),
        bag: {
          ...prev.bag,
          potion: (prev.bag.potion ?? 0) + bonusPotions,
        },
        stats: {
          ...prev.stats,
          wildKills: prev.stats.wildKills + (config.kind === 'wild' ? 1 : 0),
          catches: prev.stats.catches + (caughtSpeciesId ? 1 : 0),
          bossKills: prev.stats.bossKills + (config.kind === 'boss' || enemy.isBoss ? 1 : 0),
          stagesCleared: prev.stats.stagesCleared + (config.kind === 'stage' ? 1 : 0),
          arenaWins: prev.stats.arenaWins + (config.kind === 'arena_ai' ? 1 : 0),
        },
        clearedStageIds:
          config.kind === 'stage' && !prev.clearedStageIds.includes(config.stageId)
            ? [...prev.clearedStageIds, config.stageId]
            : prev.clearedStageIds,
      };

      if (caughtSpeciesId) {
        const caughtPoke = createOwnedPokemon(caughtSpeciesId, enemy.level, 0);
        const alreadyHas = nextSave.collection.some((c) => c.speciesId === caughtSpeciesId);
        if (alreadyHas) {
          // Boost awakening star on duplicate catch!
          nextSave.collection = nextSave.collection.map((c) =>
            c.speciesId === caughtSpeciesId
              ? { ...c, awakening: Math.min(5, c.awakening + 1) }
              : c
          );
        } else {
          nextSave.collection = [...nextSave.collection, caughtPoke];
          if (nextSave.partyUids.length < 4) {
            nextSave.partyUids = [...nextSave.partyUids, caughtPoke.uid];
          }
        }
      }

      nextSave = grantBattleExpToParty(nextSave, expGain);
      return nextSave;
    });

    const parts = [`+${goldEarned} Vàng`, `+${expGain} EXP`];
    if (ticketsEarned > 0) parts.push(`+${ticketsEarned} Vé Gacha`);
    if (bonusPotions > 0) parts.push(`+${bonusPotions} Thuốc Hồi Máu`);
    setRewardBanner(parts.join(' · '));
  };

  const runEnemyTurn = (currentEnemy: EnemyRuntime, currentParty: OwnedPokemon[], currentShield: number) => {
    if (currentEnemy.hp <= 0) return;

    setTimeout(() => {
      let nextEnemy = { ...currentEnemy };
      if (nextEnemy.burnTurns > 0) {
        const burnDmg = Math.max(6, Math.round(nextEnemy.maxHp * 0.07));
        nextEnemy.hp = Math.max(0, nextEnemy.hp - burnDmg);
        nextEnemy.burnTurns -= 1;
        setEnemy(nextEnemy);
        pushLog(`${nextEnemy.name} bị Bỏng -${burnDmg} HP!`);
        if (nextEnemy.hp <= 0) {
          handleEnemyDefeated();
          return;
        }
      }

      if (nextEnemy.stunTurns > 0) {
        nextEnemy.stunTurns -= 1;
        setEnemy(nextEnemy);
        pushLog(`${nextEnemy.name} đang Choáng, không thể ra đòn!`);
        setBusy(false);
        return;
      }

      const target = currentParty[activeIdx];
      if (!target || target.hp <= 0) {
        setBusy(false);
        return;
      }

      const eSp = getSpecies(nextEnemy.speciesId);
      const eSkill = eSp.skills[Math.floor(Math.random() * Math.min(2, eSp.skills.length))] ?? eSp.skills[0];
      const tSp = getSpecies(target.speciesId);
      const dmgRes = computeSkillDamage({
        attackerAtk: nextEnemy.atk,
        defenderDef: target.def,
        skill: eSkill,
        attackerType: eSp.type,
        defenderType: tSp.type,
      });

      let remDmg = dmgRes.damage;
      let nextShield = currentShield;
      if (nextShield > 0) {
        const abs = Math.min(nextShield, remDmg);
        nextShield -= abs;
        remDmg -= abs;
        setShield(nextShield);
      }

      const nextHp = Math.max(0, target.hp - remDmg);
      const nextParty = currentParty.map((p, idx) => (idx === activeIdx ? { ...p, hp: nextHp } : p));
      setParty(nextParty);
      syncPartyHpToSave(nextParty);

      setShakeAlly(true);
      setTimeout(() => setShakeAlly(false), 260);
      pokeAudio.play('hit');
      pushLog(`${nextEnemy.name} dùng ${eSkill.name} (-${dmgRes.damage} HP)!`);

      if (nextHp <= 0) {
        const nextAlive = nextParty.findIndex((p) => p.hp > 0);
        if (nextAlive >= 0) {
          setActiveIdx(nextAlive);
          pushLog(`${tSp.name} gục ngã! ${getSpecies(nextParty[nextAlive].speciesId).name} vào thay!`);
        } else {
          setBattleOutcome('defeat');
          pokeAudio.play('defeat');
          pushLog('Toàn đội đã gục! Dùng Đá Hồi Sinh hoặc về Nhà Y Tá Joy!');
        }
      }
      setBusy(false);
    }, 420);
  };

  const handleEnemyDefeated = () => {
    if (config.kind === 'stage') {
      const st = STAGES.find((s) => s.id === config.stageId) ?? STAGES[0];
      if (waveIdx + 1 < st.waves.length) {
        const nextW = waveIdx + 1;
        setWaveIdx(nextW);
        const nextE = buildInitialEnemy(config, nextW);
        setEnemy(nextE);
        setBusy(false);
        pushLog(`Đợt ${nextW + 1}/${st.waves.length}: ${nextE.name} xuất hiện!`);
        return;
      }
    }
    setBattleOutcome('victory');
    pokeAudio.play('victory');
    handleVictoryRewards();
    setBusy(false);
  };

  const handleCastSkill = (skill: SkillDef) => {
    if (busy || battleOutcome !== 'fighting' || !activeAlly || activeAlly.hp <= 0) return;
    if ((cooldowns[skill.id] ?? 0) > 0) return;

    setBusy(true);
    const nextCd: Record<string, number> = {};
    for (const k of Object.keys(cooldowns)) {
      if (cooldowns[k] > 0) nextCd[k] = cooldowns[k] - 1;
    }
    if (skill.cooldown > 0) nextCd[skill.id] = skill.cooldown;
    setCooldowns(nextCd);

    const isCrit = Math.random() < 0.16;
    const res = computeSkillDamage({
      attackerAtk: activeAlly.atk,
      defenderDef: enemy.def,
      skill,
      attackerType: allySpecies.type,
      defenderType: enemySpecies.type,
      isCrit,
    });

    let nextEnemy: EnemyRuntime = {
      ...enemy,
      hp: Math.max(0, enemy.hp - res.damage),
    };
    if (skill.effect === 'burn' && Math.random() < (skill.effectChance ?? 0.7)) {
      nextEnemy.burnTurns = 2;
    }
    if (skill.effect === 'stun' && Math.random() < (skill.effectChance ?? 0.45)) {
      nextEnemy.stunTurns = 1;
    }

    let nextParty = [...party];
    let nextShield = shield;
    if (skill.effect === 'heal_self') {
      const h = Math.round(activeAlly.maxHp * (skill.effectValue ?? 0.45));
      nextParty = nextParty.map((p, i) =>
        i === activeIdx ? { ...p, hp: Math.min(p.maxHp, p.hp + h) } : p
      );
      pokeAudio.play('heal');
    } else if (skill.effect === 'heal_team') {
      nextParty = nextParty.map((p) =>
        p.hp > 0 ? { ...p, hp: Math.min(p.maxHp, p.hp + Math.round(p.maxHp * (skill.effectValue ?? 0.3))) } : p
      );
      pokeAudio.play('heal');
    } else if (skill.effect === 'lifesteal') {
      const h = Math.round(res.damage * (skill.effectValue ?? 0.5));
      nextParty = nextParty.map((p, i) =>
        i === activeIdx ? { ...p, hp: Math.min(p.maxHp, p.hp + h) } : p
      );
    } else if (skill.effect === 'shield') {
      nextShield += Math.round(activeAlly.maxHp * (skill.effectValue ?? 0.35));
      setShield(nextShield);
    }

    setParty(nextParty);
    syncPartyHpToSave(nextParty);
    setEnemy(nextEnemy);
    setShakeEnemy(true);
    setTimeout(() => setShakeEnemy(false), 260);

    pokeAudio.play(res.effectiveness === 'super' || isCrit ? 'super_hit' : 'hit');
    pushLog(
      `${allySpecies.name} dùng ${skill.name}: -${res.damage} HP${res.effectiveness === 'super' ? ' (Siêu Hiệu Quả!)' : ''}${isCrit ? ' [Chí Mạng]' : ''}!`
    );

    if (nextEnemy.hp <= 0) {
      setTimeout(() => handleEnemyDefeated(), 320);
      return;
    }
    runEnemyTurn(nextEnemy, nextParty, nextShield);
  };

  const handleUseBagItem = (itemId: ItemId, targetIdx: number) => {
    if (busy || battleOutcome !== 'fighting') return;
    if ((save.bag[itemId] ?? 0) <= 0) return;

    // Pokeball throwing!
    if (itemId === 'pokeball' || itemId === 'greatball' || itemId === 'ultraball') {
      if (config.kind !== 'wild' || enemy.isBoss) {
        pushLog('Chỉ có thể ném Bóng thu phục Pokémon hoang dã!');
        return;
      }
      setBusy(true);
      onUpdateSave((prev) => ({
        ...prev,
        bag: { ...prev.bag, [itemId]: Math.max(0, (prev.bag[itemId] ?? 0) - 1) },
      }));

      const rate = calculateCatchRate(enemy.maxHp, enemy.hp, enemySpecies.rarity, itemId);
      const success = rollCaptureSuccess(rate);
      pokeAudio.play('ball_throw');
      setBallAnim({ ball: itemId, status: 'throwing' });

      setTimeout(() => pokeAudio.play('ball_wobble'), 420);
      setTimeout(() => pokeAudio.play('ball_wobble'), 860);
      setTimeout(() => {
        if (success) {
          setBallAnim({ ball: itemId, status: 'caught' });
          pokeAudio.play('catch_win');
          setBattleOutcome('caught');
          handleVictoryRewards(enemy.speciesId);
          pushLog(`BẮT ĐƯỢC! ${enemy.name} đã gia nhập đội hình!`);
          setBusy(false);
        } else {
          setBallAnim({ ball: itemId, status: 'broke' });
          pokeAudio.play('catch_fail');
          pushLog(`${enemy.name} đã thoát khỏi bóng! Hãy đánh nó yếu máu hơn nữa!`);
          setTimeout(() => {
            setBallAnim(null);
            runEnemyTurn(enemy, party, shield);
          }, 550);
        }
      }, 1300);
      return;
    }

    // Potion or Revive Stone!
    const res = useBagItemInBattle(party, targetIdx, itemId);
    if (!res.ok) {
      pushLog(res.message);
      return;
    }
    setBusy(true);
    setParty(res.nextParty);
    syncPartyHpToSave(res.nextParty);
    onUpdateSave((prev) => ({
      ...prev,
      bag: { ...prev.bag, [itemId]: Math.max(0, (prev.bag[itemId] ?? 0) - 1) },
    }));
    pokeAudio.play(itemId === 'revive_stone' || itemId === 'max_revive' ? 'revive' : 'heal');
    pushLog(res.message);
    runEnemyTurn(enemy, res.nextParty, shield);
  };

  const catchRatePokeball = calculateCatchRate(enemy.maxHp, enemy.hp, enemySpecies.rarity, 'pokeball');
  const catchRateGreat = calculateCatchRate(enemy.maxHp, enemy.hp, enemySpecies.rarity, 'greatball');
  const catchRateUltra = calculateCatchRate(enemy.maxHp, enemy.hp, enemySpecies.rarity, 'ultraball');

  const enemyHpPct = Math.max(0, Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100));
  const allyHpPct = activeAlly ? Math.max(0, Math.round((activeAlly.hp / Math.max(1, activeAlly.maxHp)) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/95 p-2 sm:p-4">
      <div className="poke-panel flex max-h-[96dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        {/* Top Battle Bar */}
        <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900/90 px-4 py-2.5">
          <div>
            <p className="font-display text-sm font-bold text-amber-300">
              {config.kind === 'wild'
                ? 'Solo Pokémon Hoang Dã'
                : config.kind === 'boss'
                  ? 'Săn Boss Farm Tiền'
                  : config.kind === 'stage'
                    ? `${STAGES.find((s) => s.id === config.stageId)?.name} (${waveIdx + 1}/${STAGES.find((s) => s.id === config.stageId)?.waves.length})`
                    : 'Đấu Trường Solo'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-semibold text-slate-200"
          >
            Thoát
          </button>
        </div>

        {/* Pixel Arena Viewport */}
        <div className="relative flex flex-col justify-between bg-gradient-to-b from-[#162742] via-[#1c3932] to-[#132920] px-4 py-4 sm:px-6 sm:py-5">
          {/* Enemy Status + Sprite */}
          <div className="flex items-start justify-between gap-3">
            <div className="w-52 rounded-xl border border-slate-600/80 bg-slate-950/85 p-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate text-white">{enemy.name}</span>
                <span className="font-mono-num text-amber-300">Lv.{enemy.level}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px]">
                <span style={{ color: ELEMENT_LABELS[enemySpecies.type].color }}>
                  {ELEMENT_LABELS[enemySpecies.type].name}
                </span>
                {enemy.burnTurns > 0 && <span className="text-orange-400">· Bỏng</span>}
                {enemy.stunTurns > 0 && <span className="text-yellow-300">· Choáng</span>}
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-200 ${
                    enemyHpPct > 50 ? 'bg-emerald-400' : enemyHpPct > 22 ? 'bg-amber-400' : 'bg-rose-500'
                  }`}
                  style={{ width: `${enemyHpPct}%` }}
                />
              </div>
              <div className="font-mono-num mt-1 flex justify-between text-[11px] text-slate-300">
                <span>HP {enemy.hp}/{enemy.maxHp}</span>
                {config.kind === 'wild' && !enemy.isBoss && (
                  <span className="text-emerald-300">Bắt: {catchRatePokeball}%</span>
                )}
              </div>
            </div>

            <div className={`relative transition-transform duration-150 ${shakeEnemy ? 'translate-x-2 scale-95 brightness-150' : ''}`}>
              {ballAnim ? (
                <div className="flex h-24 w-24 flex-col items-center justify-center">
                  <div
                    className={`h-12 w-12 rounded-full border-4 border-slate-950 ${
                      ballAnim.status === 'caught' ? 'bg-emerald-400' : 'animate-bounce bg-rose-500'
                    }`}
                  />
                  <span className="mt-1 text-xs font-bold text-amber-300">
                    {ballAnim.status === 'throwing' ? 'Đang thu phục...' : ballAnim.status === 'caught' ? 'Thành công!' : 'Thoát mất!'}
                  </span>
                </div>
              ) : (
                <PokemonPixelImg speciesId={enemy.speciesId} frame={0} size={96} flipX alt={enemy.name} />
              )}
            </div>
          </div>

          {/* Ally Sprite + Status */}
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className={`transition-transform duration-150 ${shakeAlly ? '-translate-x-2 scale-95 brightness-150' : ''}`}>
              <PokemonPixelImg speciesId={allySpecies.id} frame={1} size={92} alt={allySpecies.name} />
            </div>

            {activeAlly && (
              <div className="w-56 rounded-xl border border-slate-600/80 bg-slate-950/85 p-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="truncate text-white">{allySpecies.name}</span>
                  <span className="font-mono-num text-amber-300">Lv.{activeAlly.level}</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-200 ${
                      allyHpPct > 50 ? 'bg-emerald-400' : allyHpPct > 22 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${allyHpPct}%` }}
                  />
                </div>
                <div className="font-mono-num mt-1 flex justify-between text-[11px] text-slate-300">
                  <span>HP {activeAlly.hp}/{activeAlly.maxHp}</span>
                  {shield > 0 && <span className="text-sky-300">Khiên +{shield}</span>}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Combat Log Strip */}
        <div className="border-y border-slate-700 bg-slate-950/90 px-4 py-2 text-xs text-slate-200">
          {logs[logs.length - 1]}
        </div>

        {/* Bottom Controls or End State */}
        <div className="overflow-y-auto p-3 sm:p-4">
          {battleOutcome !== 'fighting' ? (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <h3 className="font-display text-2xl font-bold text-amber-300">
                {battleOutcome === 'caught'
                  ? `Đã Thu Phục ${enemy.name}!`
                  : battleOutcome === 'victory'
                    ? 'Chiến Thắng Rực Rỡ!'
                    : 'Đội Hình Đã Gục Ngã'}
              </h3>
              {rewardBanner && <p className="font-mono-num text-sm font-semibold text-emerald-300">{rewardBanner}</p>}
              <div className="flex flex-wrap justify-center gap-2">
                {battleOutcome === 'defeat' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoNurseHouse();
                    }}
                    className="poke-btn min-h-[46px] rounded-xl border-2 border-rose-200 bg-rose-500 px-5 py-2.5 font-display text-sm font-bold text-white"
                  >
                    Về Nhà Y Tá Joy Chữa Lành
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="poke-btn min-h-[46px] rounded-xl border-2 border-emerald-200 bg-emerald-500 px-6 py-2.5 font-display text-sm font-bold text-slate-950"
                >
                  Quay Lại Bản Đồ
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Action Tabs */}
              <div className="mb-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('skills')}
                  className={`min-h-[42px] rounded-lg border text-xs font-bold ${
                    subTab === 'skills'
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  Chiến Đấu
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('bag')}
                  className={`min-h-[42px] rounded-lg border text-xs font-bold ${
                    subTab === 'bag'
                      ? 'border-sky-300 bg-sky-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  Túi Đồ &amp; Bóng
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('switch')}
                  className={`min-h-[42px] rounded-lg border text-xs font-bold ${
                    subTab === 'switch'
                      ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  Đổi Pokémon ({party.filter((p) => p.hp > 0).length}/{party.length})
                </button>
              </div>

              {subTab === 'skills' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {allySpecies.skills.map((sk) => {
                    const cd = cooldowns[sk.id] ?? 0;
                    const el = ELEMENT_LABELS[sk.type];
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={busy || cd > 0 || !activeAlly || activeAlly.hp <= 0}
                        onClick={() => handleCastSkill(sk)}
                        className="poke-btn flex min-h-[54px] flex-col items-start justify-between rounded-xl border border-slate-600 bg-slate-800/95 p-2.5 text-left"
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="font-display text-sm font-bold text-white">{sk.name}</span>
                          <span className="text-[11px] font-bold" style={{ color: el.color }}>
                            {cd > 0 ? `Hồi ${cd}L` : el.name}
                          </span>
                        </div>
                        <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-300">{sk.description}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {subTab === 'bag' && (
                <div className="space-y-3">
                  {config.kind === 'wild' && !enemy.isBoss && (
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'pokeball' as const, rate: catchRatePokeball },
                          { id: 'greatball' as const, rate: catchRateGreat },
                          { id: 'ultraball' as const, rate: catchRateUltra },
                        ] as const
                      ).map((b) => {
                        const def = SHOP_ITEMS.find((s) => s.id === b.id)!;
                        const qty = save.bag[b.id] ?? 0;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            disabled={busy || qty <= 0}
                            onClick={() => handleUseBagItem(b.id, activeIdx)}
                            className="poke-btn flex min-h-[54px] flex-col items-center justify-center rounded-xl border border-rose-400/70 bg-rose-950/60 p-2 text-center"
                          >
                            <span className="text-xs font-bold text-white">{def.name} ({qty})</span>
                            <span className="font-mono-num text-[11px] font-semibold text-emerald-300">
                              Tỉ lệ: {b.rate}%
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(['potion', 'hyper_potion', 'revive_stone', 'max_revive'] as ItemId[]).map((itemId) => {
                      const def = SHOP_ITEMS.find((s) => s.id === itemId)!;
                      const qty = save.bag[itemId] ?? 0;
                      const isRevive = itemId === 'revive_stone' || itemId === 'max_revive';
                      const targetIndex = isRevive
                        ? party.findIndex((p) => p.hp <= 0)
                        : activeIdx;
                      return (
                        <button
                          key={itemId}
                          type="button"
                          disabled={busy || qty <= 0 || targetIndex < 0}
                          onClick={() => handleUseBagItem(itemId, Math.max(0, targetIndex))}
                          className="poke-btn flex min-h-[52px] flex-col items-start justify-center rounded-xl border border-slate-600 bg-slate-800 p-2 text-left"
                        >
                          <span className="text-xs font-bold text-white">{def.name}</span>
                          <span className="font-mono-num text-[11px]" style={{ color: def.color }}>
                            Còn: {qty}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {subTab === 'switch' && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {party.map((p, idx) => {
                    const sp = getSpecies(p.speciesId);
                    const isCurrent = idx === activeIdx;
                    return (
                      <button
                        key={p.uid}
                        type="button"
                        disabled={busy || p.hp <= 0 || isCurrent}
                        onClick={() => {
                          setActiveIdx(idx);
                          setShield(0);
                          setSubTab('skills');
                          pushLog(`Tung ${sp.name} ra chiến đấu!`);
                        }}
                        className={`flex min-h-[54px] items-center gap-2 rounded-xl border p-2 text-left ${
                          isCurrent
                            ? 'border-amber-400 bg-amber-950/50'
                            : 'border-slate-700 bg-slate-800/90'
                        }`}
                      >
                        <PokemonPixelImg speciesId={p.speciesId} size={36} alt={sp.name} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-white">{sp.name}</div>
                          <div className="font-mono-num text-[11px] text-slate-300">
                            {p.hp > 0 ? `${p.hp}/${p.maxHp}` : 'Gục ngã'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
