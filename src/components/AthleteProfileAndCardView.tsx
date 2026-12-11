import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  Camera,
  Check,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Share2,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { useLeague } from '../lib/store/LeagueContext';
import { PlayerRatingModal } from './PlayerRatingModal';
import { ShareCardModal } from './ShareCardModal';
import { TeamCrestBadge } from './TeamCrestBadge';
import { getStoredSumulas } from './SumulaPeladaView';
import { supabase, isSupabaseConfigured } from '../lib/supabase/client';
import { supabaseService } from '../lib/supabase/supabaseService';
import { getSkillDefinitions } from '../lib/utils/skillDefinitions';
import {
  DominantFoot,
  PlayerPosition,
  ProfileVisibility,
} from '../types/league';

interface AthleteProfileAndCardViewProps {
  initialPlayerId?: string;
  onBack?: () => void;
}

type SumulaPointHistoryItem = {
  id: string;
  matchDate: string;
  lastUpdated: string;
  teamName?: string;
  goals: number;
  isSuperCapa: boolean;
  yellowCards: number;
  blueCards: number;
  redCards: number;
  points: number;
};

function formatSumulaDateLabel(matchDate?: string, lastUpdated?: string): string {
  const raw = (matchDate || '').trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  if (raw) return raw;
  if (lastUpdated) {
    const parsed = new Date(lastUpdated);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('pt-BR');
    }
  }
  return 'Súmula Oficial';
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Foto de perfil ultra leve (JPEG 160x160, qualidade 60%) para não pesar o tráfego do Supabase (< 15 KB)
        const size = 160;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        // Fundo branco: JPEG não tem transparência
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const AthleteProfileAndCardView: React.FC<
  AthleteProfileAndCardViewProps
> = ({ initialPlayerId, onBack }) => {
  const {
    profiles,
    seasonEntries,
    cities,
    pointTransactions,
    playerAdjustments,
    currentUser,
    currentPlayerProfile,
    selectedSeasonId,
    selectedCityId,
    peladaSumulas,
    updateOwnProfile,
    deleteUserAccount,
    updatePlayerSkills,
    recordAuditLog,
  } = useLeague();

  const [inspectedPlayerId, setInspectedPlayerId] = useState<string>(
    initialPlayerId || currentPlayerProfile?.id || ''
  );

  useEffect(() => {
    if (initialPlayerId) {
      setInspectedPlayerId(initialPlayerId);
    } else if (currentPlayerProfile?.id) {
      setInspectedPlayerId(currentPlayerProfile.id);
    }
  }, [initialPlayerId, currentPlayerProfile?.id]);

  const [copiedCard, setCopiedCard] = useState<boolean>(false);
  const [showRatingModal, setShowRatingModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'card' | 'edit_self'>('card');

  const targetProfile =
    (inspectedPlayerId ? profiles.find((p) => p.id === inspectedPlayerId) : undefined) ||
    currentPlayerProfile ||
    profiles[0];

  const isOwnProfile = currentPlayerProfile?.id === targetProfile.id;

  const [editName, setEditName] = useState(
    currentPlayerProfile?.displayName || ''
  );
  const [editNeighborhood, setEditNeighborhood] = useState(
    currentPlayerProfile?.neighborhood || ''
  );
  const [editPos, setEditPos] = useState<PlayerPosition>(
    currentPlayerProfile?.position || 'atacante'
  );
  const [editFoot, setEditFoot] = useState<DominantFoot>(
    currentPlayerProfile?.dominantFoot || 'direito'
  );
  const [editVis, setEditVis] = useState<ProfileVisibility>(
    currentPlayerProfile?.profileVisibility || 'publico'
  );
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | undefined>(
    currentPlayerProfile?.avatarUrl
  );
  const [changePassword, setChangePassword] = useState<boolean>(false);
  const [currentPass, setCurrentPass] = useState<string>('');
  const [newPass, setNewPass] = useState<string>('');
  const [confirmPass, setConfirmPass] = useState<string>('');
  const [showCurrentPass, setShowCurrentPass] = useState<boolean>(false);
  const [showNewPass, setShowNewPass] = useState<boolean>(false);
  const [editError, setEditError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [registeredBirthDate, setRegisteredBirthDate] = useState<string | null>(null);
  const [isLoadingBirthDate, setIsLoadingBirthDate] = useState<boolean>(false);
  const [editBirthDate, setEditBirthDate] = useState<string>('');
  const [showAvatarMenu, setShowAvatarMenu] = useState<boolean>(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showAvatarMenu) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target as Node)) {
        setShowAvatarMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAvatarMenu]);

  useEffect(() => {
    if (activeSubTab !== 'edit_self' || !isOwnProfile || !isSupabaseConfigured()) {
      return;
    }
    let cancelled = false;
    setIsLoadingBirthDate(true);
    supabaseService
      .getMyBirthDate()
      .then((dateStr) => {
        if (!cancelled) {
          setRegisteredBirthDate(dateStr);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingBirthDate(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeSubTab, isOwnProfile, currentUser?.id]);

  useEffect(() => {
    if (isOwnProfile && currentPlayerProfile) {
      setEditName(currentPlayerProfile.displayName);
      setEditNeighborhood(currentPlayerProfile.neighborhood);
      setEditPos(currentPlayerProfile.position);
      setEditFoot(currentPlayerProfile.dominantFoot);
      setEditVis(currentPlayerProfile.profileVisibility);
      setEditAvatarUrl(currentPlayerProfile.avatarUrl);
    }
  }, [isOwnProfile, currentPlayerProfile]);

  const targetCity =
    cities.find((c) => c.id === targetProfile.cityId) || cities[0];
  const teamCityDisplay =
    targetProfile.teamCity ||
    (isOwnProfile ? currentUser?.teamCity : undefined) ||
    `${targetCity.name}/${targetCity.stateCode}`;

  const userTeamName =
    targetProfile.teamName ||
    (isOwnProfile ? currentUser?.teamName : undefined) ||
    'Meu Time';

  const userTeamCrest =
    targetProfile.teamCrestUrl ||
    (isOwnProfile ? currentUser?.teamCrestUrl : undefined) ||
    profiles.find((p) => p.teamName === userTeamName && p.teamCrestUrl)?.teamCrestUrl;

  const overallStars =
    targetProfile.overallStars ??
    (targetProfile.skills
      ? (targetProfile.skills.finalizacao +
          targetProfile.skills.marcacao +
          targetProfile.skills.passe +
          targetProfile.skills.raca +
          targetProfile.skills.drible) /
        5
      : 0);

  const skills = targetProfile.skills || {
    finalizacao: 0,
    marcacao: 0,
    passe: 0,
    raca: 0,
    drible: 0,
  };

  const baseEntry =
    seasonEntries.find(
      (se) =>
        se.seasonId === selectedSeasonId && se.playerId === targetProfile.id
    ) ||
    seasonEntries.find((se) => se.playerId === targetProfile.id);

  const [sumulasVersion, setSumulasVersion] = useState<number>(0);

  useEffect(() => {
    const onSumulasChanged = () => setSumulasVersion((v) => v + 1);
    window.addEventListener('futplay_sumulas_changed', onSumulasChanged);
    return () => window.removeEventListener('futplay_sumulas_changed', onSumulasChanged);
  }, []);

  // Consolida também com súmulas finalizadas para garantir que o card e o histórico sempre reflitam a súmula homologada
  const sumulaAgg = useMemo(() => {
    const res = {
      hasFinalizedSumulas: false,
      matchesPlayed: 0,
      goals: 0,
      superCapas: 0,
      yellowCards: 0,
      blueCards: 0,
      redCards: 0,
      history: [] as SumulaPointHistoryItem[],
    };
    try {
      const pKey = targetProfile.displayName.trim().toLowerCase();
      if (!pKey) return res;
      const targetTeamNorm = (targetProfile.teamName || '').trim().toLowerCase();
      const sourceSumulas = peladaSumulas.length > 0 ? peladaSumulas : getStoredSumulas();
      const sumulas = sourceSumulas.filter((s) => {
        if (s.status !== 'finalizada') return false;
        if (!targetTeamNorm || targetTeamNorm === 'meu time' || targetTeamNorm === 'sem time') return true;
        const sTeam = (s.teamName || '').trim().toLowerCase();
        return !sTeam || sTeam === 'meu time' || sTeam === targetTeamNorm;
      });
      res.hasFinalizedSumulas = sumulas.length > 0;
      for (const s of sumulas) {
        const arrived = (s.arrivalList || []).some(
          (a) => a.confirmed && (a.playerName || '').trim().toLowerCase() === pKey
        );
        let inLineup = false;
        let roundGoals = 0;
        Object.values(s.teamLineups || {}).forEach((lineup) => {
          (lineup || []).forEach((item) => {
            if ((item.player || '').trim().toLowerCase() === pKey) {
              inLineup = true;
              roundGoals += Number(item.goals) || 0;
            }
          });
        });
        const participated = arrived || inLineup;
        if (participated) res.matchesPlayed += 1;
        res.goals += roundGoals;

        const roundYellow = (s.yellowCards || []).filter(
          (n) => (n || '').trim().toLowerCase() === pKey
        ).length;
        const roundBlue = (s.blueCards || []).filter(
          (n) => (n || '').trim().toLowerCase() === pKey
        ).length;
        const roundRed = (s.redCards || []).filter(
          (n) => (n || '').trim().toLowerCase() === pKey
        ).length;

        res.yellowCards += roundYellow;
        res.blueCards += roundBlue;
        res.redCards += roundRed;

        let champTeam = '';
        let maxW = -1;
        let maxD = -1;
        let maxG = -1;
        (s.teamsGrid || []).forEach((row) => {
          const w = (row.matches || []).filter((m) => m === 'V').length;
          const d = (row.matches || []).filter((m) => m === 'E').length;
          const pts = w * 3 + d;
          const bestPts = maxW * 3 + maxD;
          const lineup = s.teamLineups?.[row.teamName] || [];
          const tg = lineup.reduce((acc, p) => acc + (Number(p.goals) || 0), 0);
          if ((w > 0 || d > 0) && (pts > bestPts || (pts === bestPts && tg > maxG))) {
            maxW = w;
            maxD = d;
            maxG = tg;
            champTeam = row.teamName;
          }
        });
        const roundSuperCapa = Boolean(
          champTeam &&
            (s.teamLineups?.[champTeam] || []).some(
              (p) => (p.player || '').trim().toLowerCase() === pKey
            )
        );
        if (roundSuperCapa) {
          res.superCapas += 1;
        }

        if (participated || roundGoals > 0 || roundYellow > 0 || roundBlue > 0 || roundRed > 0) {
          const roundPoints = roundSuperCapa ? 3 : participated ? 1 : 0;
          res.history.push({
            id: s.id,
            matchDate: s.matchDate || '',
            lastUpdated: s.lastUpdated || '',
            teamName: s.teamName,
            goals: roundGoals,
            isSuperCapa: roundSuperCapa,
            yellowCards: roundYellow,
            blueCards: roundBlue,
            redCards: roundRed,
            points: roundPoints,
          });
        }
      }

      res.history.sort((a, b) =>
        (b.matchDate || b.lastUpdated || '').localeCompare(a.matchDate || a.lastUpdated || '')
      );
    } catch {}
    return res;
  }, [targetProfile.displayName, targetProfile.teamName, seasonEntries, peladaSumulas, sumulasVersion]);

  const useSumulaTruth = sumulaAgg.hasFinalizedSumulas;
  const targetEntry = {
    seasonPoints: baseEntry?.seasonPoints || 0,
    pendingPoints: baseEntry?.pendingPoints || 0,
    matchesPlayed: useSumulaTruth ? sumulaAgg.matchesPlayed : baseEntry?.matchesPlayed || 0,
    wins: useSumulaTruth ? sumulaAgg.superCapas : baseEntry?.wins || 0,
    draws: baseEntry?.draws || 0,
    losses: baseEntry?.losses || 0,
    goals: useSumulaTruth ? sumulaAgg.goals : baseEntry?.goals || 0,
    assists: baseEntry?.assists || 0,
    mvpCount: useSumulaTruth ? sumulaAgg.superCapas : baseEntry?.mvpCount || 0,
    superCapas: useSumulaTruth
      ? sumulaAgg.superCapas
      : baseEntry?.superCapas ?? baseEntry?.mvpCount ?? 0,
    goalkeeperCapas: useSumulaTruth
      ? targetProfile.position === 'goleiro'
        ? sumulaAgg.superCapas
        : 0
      : baseEntry?.goalkeeperCapas ?? 0,
    capaEfficiencyPct: baseEntry?.capaEfficiencyPct,
    yellowCards: useSumulaTruth ? sumulaAgg.yellowCards : baseEntry?.yellowCards ?? 0,
    blueCards: useSumulaTruth ? sumulaAgg.blueCards : baseEntry?.blueCards ?? 0,
    redCards: useSumulaTruth ? sumulaAgg.redCards : baseEntry?.redCards ?? 0,
    cleanSheets: baseEntry?.cleanSheets || 0,
    defensiveActions: baseEntry?.defensiveActions || 0,
  };

  const myPointTx = pointTransactions.filter(
    (pt) => pt.playerId === targetProfile.id
  );

  const superCapasVal = targetEntry.superCapas ?? targetEntry.mvpCount ?? 0;
  const gkCapasVal = targetEntry.goalkeeperCapas ?? 0;
  const capaEfficiencyVal =
    targetEntry.matchesPlayed > 0
      ? Math.round((superCapasVal / targetEntry.matchesPlayed) * 100)
      : targetEntry.capaEfficiencyPct ?? 0;
  const yellowCardsVal = targetEntry.yellowCards ?? 0;
  const blueCardsVal = targetEntry.blueCards ?? 0;
  const redCardsVal = targetEntry.redCards ?? 0;

  const goalsAvgVal =
    targetEntry.matchesPlayed > 0
      ? (targetEntry.goals / targetEntry.matchesPlayed)
          .toFixed(2)
          .replace('.', ',')
      : '0,00';

  const handleCopyShareCard = () => {
    const shareText = `🏆 FUTPLAY LITE · CARTÃO OFICIAL\nAtleta: ${targetProfile.displayName} (${targetProfile.position.toUpperCase()})\nMunicípio: ${teamCityDisplay}\n⚽ Artilharia: ${targetEntry.goals} gols (Média ${goalsAvgVal}/jogo)\n📅 Presenças: ${targetEntry.matchesPlayed} jogos\n⭐ Super Capas: ${superCapasVal} (${capaEfficiencyVal}% aprov.)\n🟨 Amarelos: ${yellowCardsVal} | 🟦 Azul: ${blueCardsVal} | 🟥 Vermelhos: ${redCardsVal}`;
    navigator.clipboard?.writeText(shareText);
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 3000);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setEditAvatarUrl(dataUrl);
    } catch {
      alert('Falha ao processar a foto. Tente outra imagem.');
    }
  };

  const handleSaveSelfProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');

    const trimmedName = editName.trim();
    if (trimmedName.length < 2) {
      setEditError('O apelido esportivo deve ter pelo menos 2 caracteres.');
      return;
    }

    // 1. Validação de Unicidade de Apelido (Não permitir apelido que já existe)
    const nameUpper = trimmedName.toUpperCase();
    const currentUpper = (currentPlayerProfile?.displayName || '').trim().toUpperCase();

    if (nameUpper !== currentUpper) {
      const isConflictLocal = profiles.some(
        (p) =>
          p.id !== currentPlayerProfile?.id &&
          p.displayName.trim().toUpperCase() === nameUpper
      );

      if (isConflictLocal) {
        setEditError(
          `O apelido "${trimmedName}" já está cadastrado por outro atleta na liga. Por favor, escolha outro apelido ou adicione seu sobrenome.`
        );
        return;
      }

      if (isSupabaseConfigured() && supabase) {
        try {
          const { data: nickMatches } = await supabase
            .from('player_profiles')
            .select('id, user_id')
            .ilike('display_name', trimmedName)
            .neq('user_id', currentUser.id)
            .limit(1);

          if (nickMatches && nickMatches.length > 0) {
            setEditError(
              `O apelido "${trimmedName}" já está cadastrado no banco de dados da liga. Por favor, escolha outro apelido.`
            );
            return;
          }
        } catch {
          // Ignora erro de rede
        }
      }
    }

    // 2. Validação e Troca de Senha (com confirmação da senha anterior)
    if (changePassword || currentPass.trim() || newPass.trim() || confirmPass.trim()) {
      if (!currentPass.trim()) {
        setEditError('Informe sua senha atual para confirmar a alteração de segurança.');
        return;
      }

      if (newPass.trim().length < 6) {
        setEditError('A nova senha deve ter no mínimo 6 dígitos.');
        return;
      }

      if (newPass.trim() !== confirmPass.trim()) {
        setEditError('A confirmação da nova senha não confere com a nova senha digitada.');
        return;
      }

      setIsSaving(true);

      const userEmail =
        currentUser.email ||
        (currentUser.whatsappNumber
          ? `${currentUser.whatsappNumber.replace(/\D/g, '')}@celular.futplay.com`
          : '');

      if (isSupabaseConfigured() && userEmail) {
        const updateRes = await supabaseService.updatePassword({
          userId: currentUser.id,
          newPassword: newPass.trim(),
          currentPassword: currentPass.trim(),
          userEmail,
        });

        if (!updateRes.success) {
          setIsSaving(false);
          setEditError(updateRes.error || 'A senha atual informada está incorreta.');
          return;
        }
        recordAuditLog({
          actionType: 'SENHA_ALTERADA',
          entityType: 'users',
          entityId: currentUser.id,
          reason: `Senha de acesso alterada pelo próprio usuário (${targetProfile.displayName || currentUser.email}).`,
        });
      }
    }

    // 2.5. Registro de data de nascimento para recuperação (apenas se ainda não cadastrada)
    if (!registeredBirthDate && editBirthDate.trim()) {
      const birthDateStr = editBirthDate.trim();
      const birthDateObj = new Date(`${birthDateStr}T00:00:00`);
      const today = new Date();
      let age = today.getFullYear() - birthDateObj.getFullYear();
      const m = today.getMonth() - birthDateObj.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDateObj.getDate())) {
        age--;
      }
      if (isNaN(birthDateObj.getTime()) || birthDateObj >= today || age < 5 || age > 120) {
        setEditError('Data de nascimento inválida (idade deve estar entre 5 e 120 anos).');
        return;
      }

      if (isSupabaseConfigured()) {
        setIsSaving(true);
        const birthRes = await supabaseService.setUserBirthDate(
          birthDateStr,
          currentUser.whatsappNumber
        );
        if (!birthRes.success) {
          setIsSaving(false);
          setEditError(birthRes.error || 'Não foi possível salvar a data de nascimento.');
          return;
        }
        setRegisteredBirthDate(birthDateStr);
        setEditBirthDate('');
      }
    }

    // 3. Salva os dados do perfil (apelido, bairro, posição, pé dominante, foto, visibilidade)
    setIsSaving(true);
    const ok = updateOwnProfile({
      displayName: trimmedName,
      neighborhood: editNeighborhood.trim(),
      position: editPos,
      dominantFoot: editFoot,
      profileVisibility: editVis,
      avatarUrl: editAvatarUrl,
    });

    setIsSaving(false);
    if (ok) {
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setChangePassword(false);
      setActiveSubTab('card');
    }
  };

  return (
    <div className="space-y-4">
      {/* ABA: EDITAR PERFIL */}
      {activeSubTab === 'edit_self' && (
        <form
          onSubmit={handleSaveSelfProfile}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4"
        >
          {/* Topo do Formulário */}
          <div className="border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-bold text-slate-900">
              Editar Meu Perfil
            </h2>
            <p className="text-[11px] text-slate-500">
              Atualize sua foto, dados esportivos e senha de acesso
            </p>
          </div>

          {editError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          {/* 1. Foto de Perfil */}
          <div ref={avatarMenuRef} className="relative flex flex-col items-center justify-center py-1">
            <div className="relative group shrink-0">
              {editAvatarUrl ? (
                <img
                  src={editAvatarUrl}
                  alt={editName}
                  className="h-20 w-20 rounded-full object-cover border-2 border-blue-600 shadow-xs"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-white font-extrabold text-xl shadow-xs">
                  {editName.slice(0, 2).toUpperCase() || 'FP'}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (editAvatarUrl) {
                    setShowAvatarMenu((prev) => !prev);
                  } else {
                    avatarInputRef.current?.click();
                  }
                }}
                title={editAvatarUrl ? 'Opções da foto' : 'Escolher foto'}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
              >
                <Camera className="h-5 w-5" />
              </button>
            </div>

            <input
              type="file"
              ref={avatarInputRef}
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                setShowAvatarMenu(false);
                handleAvatarFile(e);
              }}
            />

            {showAvatarMenu && editAvatarUrl && (
              <div className="mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-lg z-20 flex flex-col">
                <button
                  type="button"
                  onClick={() => {
                    setShowAvatarMenu(false);
                    avatarInputRef.current?.click();
                  }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer text-left"
                >
                  <Camera className="h-3.5 w-3.5 shrink-0" />
                  <span>Trocar foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAvatarMenu(false);
                    setEditAvatarUrl(undefined);
                  }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer text-left"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Remover foto</span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Dados Esportivos */}
          <div className="space-y-3">
            {/* Apelido Público */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Apelido Público (Único na Liga)
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Ex: JÚNIOR, NEYMAR, PAULINHO..."
                className="w-full uppercase font-bold rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                required
              />
              <span className="text-[9px] text-slate-400 mt-0.5 block">
                Nome oficial exibido no cartão, escalações e súmulas.
              </span>
            </div>

            {/* Data de Nascimento (exibe input se ainda não cadastrada) */}
            {isSupabaseConfigured() && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Data de Nascimento
                </label>
                {isLoadingBirthDate ? (
                  <p className="text-[11px] text-slate-400 py-1">Verificando...</p>
                ) : registeredBirthDate ? (
                  <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Data de nascimento cadastrada.</span>
                  </div>
                ) : (
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={editBirthDate}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setEditBirthDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Bairro */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Bairro / Comunidade
              </label>
              <input
                type="text"
                value={editNeighborhood}
                onChange={(e) => setEditNeighborhood(e.target.value)}
                placeholder="Ex: Centro, Vila Nova, Umbuzeiro..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            {/* Posição em Campo & Pé Dominante em Grid 2 Colunas */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Posição em Campo
                </label>
                <select
                  value={editPos}
                  onChange={(e) => setEditPos(e.target.value as PlayerPosition)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  <option value="goleiro">🧤 Goleiro</option>
                  <option value="atacante">⚡ Atacante</option>
                  <option value="meio-campista">🎯 Meio-campista</option>
                  <option value="defensor">🛡️ Defensor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pé Dominante
                </label>
                <select
                  value={editFoot}
                  onChange={(e) => setEditFoot(e.target.value as DominantFoot)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  <option value="direito">👟 Destro (Direito)</option>
                  <option value="esquerdo">👟 Canhoto (Esquerdo)</option>
                  <option value="ambos">👟 Ambidestro (Ambos)</option>
                </select>
              </div>
            </div>

            {/* Visibilidade do Perfil */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Visibilidade na Liga (LGPD)
              </label>
              <select
                value={editVis}
                onChange={(e) => setEditVis(e.target.value as ProfileVisibility)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-blue-700 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="publico">Visibilidade: Público (Visível a todos)</option>
                <option value="restrito">Visibilidade: Restrito (Apenas membros da liga)</option>
                <option value="privado">Visibilidade: Privado (Apenas comissão)</option>
              </select>
            </div>
          </div>

          {/* 3. Seção: Alterar Senha (com confirmação da anterior) */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                <span>Segurança e Senha</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setChangePassword((prev) => !prev);
                  setEditError('');
                }}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 transition cursor-pointer"
              >
                {changePassword ? 'Cancelar troca de senha' : '+ Alterar Senha'}
              </button>
            </div>

            {changePassword && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 animate-in fade-in duration-150">
                <span className="block text-[10px] text-slate-500 font-medium">
                  Para alterar sua senha, confirme a senha atual antes de definir a nova.
                </span>

                {/* Senha Atual */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Senha Atual
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      value={currentPass}
                      onChange={(e) => setCurrentPass(e.target.value)}
                      placeholder="Digite sua senha atual..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 pr-8 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showCurrentPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Nova Senha */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Nova Senha (mín. 6 dígitos)
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      minLength={6}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Mínimo 6 dígitos..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 pr-8 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {newPass.length > 0 && newPass.trim().length < 6 && (
                    <p className="mt-0.5 text-[10px] font-semibold text-amber-600">
                      Faltam {6 - newPass.trim().length} dígito(s) (mínimo 6).
                    </p>
                  )}
                </div>

                {/* Confirmar Nova Senha */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Confirmar Nova Senha
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Repita a nova senha..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditError('');
                setActiveSubTab('card');
              }}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition cursor-pointer text-center"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 active:scale-98 transition cursor-pointer disabled:opacity-50 text-center"
            >
              {isSaving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      )}

      {/* ABA: CARTÃO DIGITAL DE ATLETA (PADRÃO OFICIAL COM ESTÁDIO E TIME) */}
      {activeSubTab === 'card' && (
        <div className="space-y-4">
          <div className="w-full rounded-2xl border border-blue-200/80 bg-gradient-to-b from-blue-700 via-blue-800 to-blue-950 p-4 text-white shadow-md relative overflow-hidden">
            {/* Imagem de Fundo Oficial do Estádio com Refletores */}
            <div
              className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat pointer-events-none opacity-80"
              style={{
                backgroundImage: "url('/images/stadium-super-capas.jpg')",
              }}
            />
            <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#0a1435]/70 via-[#07112c]/80 to-[#030612]/92 pointer-events-none" />
            <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-blue-500/20 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

            {/* Topo do Cartão: Título, Voltar e Ações */}
            <div className="relative z-10 flex items-center justify-between border-b border-white/15 pb-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-blue-100 uppercase">
                {onBack && !isOwnProfile && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="flex items-center gap-1 rounded-md bg-white/20 hover:bg-white/30 px-2 py-0.5 text-[10px] font-bold text-white transition active:scale-95 cursor-pointer mr-1"
                    title="Voltar ao elenco"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>Voltar</span>
                  </button>
                )}
                <Award className="h-3.5 w-3.5 text-amber-300" />
                <span>Cartão Oficial de Atleta</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      if (currentPlayerProfile) {
                        setEditName(currentPlayerProfile.displayName);
                        setEditNeighborhood(currentPlayerProfile.neighborhood);
                        setEditPos(currentPlayerProfile.position);
                        setEditFoot(currentPlayerProfile.dominantFoot);
                        setEditVis(currentPlayerProfile.profileVisibility);
                      }
                      setActiveSubTab('edit_self');
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white shadow-xs transition active:scale-90 cursor-pointer"
                    title="Editar Meu Perfil"
                    aria-label="Editar Perfil"
                  >
                    <Edit2 className="h-3.5 w-3.5 text-blue-200" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-amber-300 shadow-xs transition active:scale-90 cursor-pointer"
                  title="Compartilhar Cartão Oficial (Imagem 9:16)"
                  aria-label="Compartilhar Cartão Oficial"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Corpo do Cartão */}
            <div className="relative z-10 mt-3 text-center">
              {/* Jogador e Time Lado a Lado (Foto/Brasão e Nomes do Mesmo Tamanho) */}
              <div className="grid grid-cols-2 gap-3 items-start">
                {/* Coluna do Atleta */}
                <div className="flex flex-col items-center">
                  <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-white text-2xl font-black text-blue-900 shadow-md border-2 border-amber-300/80 font-display shrink-0">
                    {targetProfile.avatarUrl ? (
                      <img
                        src={targetProfile.avatarUrl}
                        alt={targetProfile.displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      targetProfile.displayName.slice(0, 2).toUpperCase()
                    )}
                  </div>

                  {/* Nome do Atleta */}
                  <h1
                    className="mt-1.5 w-full text-center text-sm sm:text-base font-black tracking-wide text-white uppercase font-display leading-tight line-clamp-2 px-1 min-h-[2.4rem] flex items-center justify-center"
                    title={targetProfile.displayName}
                  >
                    {targetProfile.displayName}
                  </h1>
                </div>

                {/* Coluna do Time */}
                <div className="flex flex-col items-center">
                  <div
                    className="relative flex h-16 w-16 items-center justify-center shrink-0"
                    title={`Time: ${userTeamName}`}
                  >
                    <TeamCrestBadge
                      name={userTeamName}
                      crestUrl={userTeamCrest}
                      size={60}
                      className="drop-shadow-lg"
                    />
                  </div>

                  {/* Nome do Time */}
                  <div
                    className="mt-1.5 w-full text-center text-sm sm:text-base font-black tracking-wide text-amber-300 uppercase font-display leading-tight line-clamp-2 px-1 min-h-[2.4rem] flex items-center justify-center"
                    title={userTeamName}
                  >
                    {userTeamName}
                  </div>
                </div>
              </div>

              {/* Posição, Pé Dominante e Cidade em Linha Compacta */}
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-blue-200">
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase flex items-center gap-0.5">
                  {targetProfile.position === 'goleiro' ? '🧤 Goleiro' : `🏃 ${targetProfile.position}`}
                </span>
                <span>·</span>
                <span>Pé {targetProfile.dominantFoot}</span>
                <span>·</span>
                <span className="text-white/90 font-medium">
                  {teamCityDisplay}
                </span>
              </div>

              {/* Avaliação em Estrelas (0 a 5 ⭐) */}
              <div className="mt-2 flex flex-col items-center justify-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setShowRatingModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 px-3 py-1 text-[11px] font-bold text-amber-200 transition active:scale-95 cursor-pointer"
                  title="Clique para ver ou classificar habilidades"
                >
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => {
                      const isFilled = overallStars > 0 && s <= Math.round(overallStars);
                      return (
                        <Star
                          key={s}
                          className={`h-3 w-3 ${
                            isFilled
                              ? 'fill-amber-400 text-amber-300'
                              : 'fill-white/10 text-white/30'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono text-xs font-black text-amber-300">
                    {overallStars > 0 ? overallStars.toFixed(1) : '0.0'} ⭐
                  </span>
                  {targetProfile.skills?.totalVotes ? (
                    <span className="text-[9.5px] font-semibold text-amber-200/90">
                      ({targetProfile.skills.totalVotes} {targetProfile.skills.totalVotes === 1 ? 'voto' : 'votos'})
                    </span>
                  ) : null}
                  {overallStars > 0 && (
                    <span className="inline-flex items-center gap-0.5 font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-400/40 rounded px-1 py-0.2 text-[9px]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
                <span className="text-[8.5px] text-blue-200/70 font-medium">
                  {targetProfile.skills?.totalVotes
                    ? `Média geral de ${targetProfile.skills.totalVotes} jogador(es)`
                    : 'Ainda sem classificações'}
                </span>
              </div>

              {/* Quesitos de Habilidade (Se já avaliado) */}
              {overallStars > 0 && (
                <div className="mt-2 grid grid-cols-5 gap-1 text-center text-[9px] font-bold text-blue-100/90 bg-white/10 border border-white/15 rounded-lg p-1.5">
                  {getSkillDefinitions(targetProfile.position).map((def) => (
                    <div key={def.key} title={def.label}>
                      <span className="block text-[8px] text-blue-300 uppercase">{def.shortLabel}</span>
                      <span className="font-mono text-amber-300">{skills[def.key]}★</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Métricas Oficiais da Planilha no Cartão */}
              <div className="mt-2 grid grid-cols-3 divide-x divide-white/10 rounded-xl bg-white/10 border border-white/15 px-1.5 py-1.5 text-center font-mono">
                <div className="px-1">
                  <div className="text-[8px] sm:text-[9px] text-blue-200 uppercase tracking-tight font-sans whitespace-nowrap">
                    Gols (Média)
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5 whitespace-nowrap">
                    {targetEntry.goals}{' '}
                    <span className="text-[9px] sm:text-[10px] font-bold text-blue-200">
                      ({goalsAvgVal})
                    </span>
                  </div>
                </div>
                <div className="px-1">
                  <div className="text-[8px] sm:text-[9px] text-blue-200 uppercase tracking-tight font-sans whitespace-nowrap">
                    Presenças
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5 whitespace-nowrap">
                    {targetEntry.matchesPlayed}J
                  </div>
                </div>
                <div className="px-1">
                  <div className="text-[8px] sm:text-[9px] text-blue-200 uppercase tracking-tight font-sans whitespace-nowrap">
                    {targetProfile.position === 'goleiro' ? 'Capas GK' : 'Super Capas'}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5 whitespace-nowrap">
                    {targetProfile.position === 'goleiro'
                      ? gkCapasVal
                      : `${superCapasVal} (${capaEfficiencyVal}%)`}
                  </div>
                </div>
              </div>

              {/* Cartões Disciplinares */}
              <div className="mt-2 grid grid-cols-3 gap-1.5 font-mono">
                <span className="flex items-center justify-center gap-1 rounded-lg bg-amber-400/20 border border-amber-300/40 px-1 py-1 text-[9px] sm:text-[10px] font-bold text-amber-100 whitespace-nowrap">
                  <span>🟨</span>
                  <span>{yellowCardsVal} Amarelos</span>
                </span>
                <span className="flex items-center justify-center gap-1 rounded-lg bg-blue-400/25 border border-blue-200/40 px-1 py-1 text-[9px] sm:text-[10px] font-bold text-white whitespace-nowrap">
                  <span>🟦</span>
                  <span>{blueCardsVal} Azuis</span>
                </span>
                <span className="flex items-center justify-center gap-1 rounded-lg bg-red-500/25 border border-red-300/40 px-1 py-1 text-[9px] sm:text-[10px] font-bold text-red-200 whitespace-nowrap">
                  <span>🟥</span>
                  <span>{redCardsVal} Vermelhos</span>
                </span>
              </div>
            </div>
          </div>

          {/* Histórico de Pontos do Atleta */}
          {targetProfile.profileVisibility === 'privado' &&
          !isOwnProfile &&
          currentUser.role === 'player' ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
              <Lock className="mx-auto h-5 w-5 text-slate-400" />
              <p className="mt-1 text-xs font-semibold text-slate-600">
                Histórico detalhado configurado como privado.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  Histórico de Pontos Recebidos
                </h3>
                {sumulaAgg.history.length > 0 && (
                  <span className="text-[10px] font-bold text-slate-500">
                    {sumulaAgg.history.length}{' '}
                    {sumulaAgg.history.length === 1 ? 'súmula' : 'súmulas'}
                  </span>
                )}
              </div>
              {sumulaAgg.history.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {sumulaAgg.history.map((item) => (
                    <div
                      key={item.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800 block truncate">
                          Súmula · {formatSumulaDateLabel(item.matchDate, item.lastUpdated)}
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {item.isSuperCapa
                            ? targetProfile.position === 'goleiro'
                              ? '🧤 Capa GK'
                              : '🏆 Super Capa'
                            : 'Presença'}
                          {item.yellowCards > 0 ? ` · 🟨${item.yellowCards}` : ''}
                          {item.blueCards > 0 ? ` · 🟦${item.blueCards}` : ''}
                          {item.redCards > 0 ? ` · 🟥${item.redCards}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono">
                        <span className="rounded-lg bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          ⚽ {item.goals} {item.goals === 1 ? 'gol' : 'gols'}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold border ${
                            item.isSuperCapa
                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                              : 'bg-blue-50 border-blue-200 text-blue-700'
                          }`}
                        >
                          +{item.points} {item.points === 1 ? 'pt' : 'pts'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : myPointTx.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Nenhuma partida processada neste período.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myPointTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">
                          Partida #{tx.matchId.slice(-4)}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {tx.breakdown.goalsCount}G ·{' '}
                          {tx.breakdown.assistsCount}A
                          {tx.breakdown.isMvp ? ' · ⭐ MVP' : ''}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold ${
                          tx.pointsDelta >= 0
                            ? 'text-blue-600'
                            : 'text-red-600'
                        }`}
                      >
                        {tx.pointsDelta >= 0
                          ? `+${tx.pointsDelta}`
                          : tx.pointsDelta}{' '}
                        pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Histórico Privado de Ajustes da Moderação / Admin */}
          {(() => {
            const myAdjustments = (playerAdjustments || []).filter(
              (a) =>
                a.playerId === targetProfile.id ||
                a.playerId === targetProfile.userId
            );

            if (myAdjustments.length === 0 && !isOwnProfile && currentUser.role !== 'admin') {
              return null;
            }

            return (
              <div className="rounded-2xl border border-blue-200/90 bg-white p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-950">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    <span>Histórico de Ajustes da Moderação / Admin</span>
                  </div>
                  <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                    {myAdjustments.length} {myAdjustments.length === 1 ? 'registro' : 'registros'}
                  </span>
                </div>

                {myAdjustments.length === 0 ? (
                  <p className="text-xs text-slate-400 py-1">
                    Nenhum ajuste manual da administração neste perfil. Seus dados refletem fielmente as súmulas e partidas oficiais da Liga.
                  </p>
                ) : (
                  <div className="space-y-3 divide-y divide-slate-100">
                    {myAdjustments.map((adj) => (
                      <div key={adj.id} className="pt-3 first:pt-0 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-800 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-blue-600" />
                            Ajuste Oficial por {adj.actorName}
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">
                            {new Date(adj.createdAt).toLocaleString('pt-BR', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>

                        {adj.reason && (
                          <div className="text-[11px] text-slate-600 italic bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                            <strong>Motivo:</strong> "{adj.reason}"
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {adj.diffs.map((diff, dIdx) => {
                            const isPositive = (diff.delta ?? 0) > 0;
                            const isNegative = (diff.delta ?? 0) < 0;
                            return (
                              <span
                                key={dIdx}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[10px] font-bold border ${
                                  isPositive
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : isNegative
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-blue-50 text-blue-800 border-blue-200'
                                }`}
                              >
                                <span>{diff.label}:</span>
                                <span className="line-through opacity-60">{diff.before}</span>
                                <span>➔</span>
                                <span className="font-extrabold">{diff.after}</span>
                                {diff.delta !== undefined && (
                                  <span className="font-extrabold">
                                    ({diff.delta > 0 ? `+${diff.delta}` : diff.delta})
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {isOwnProfile && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-red-600 transition cursor-pointer py-1.5 px-3 rounded-lg hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Excluir Minha Conta</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal de Avaliação dos 5 Quesitos */}
      {showRatingModal && (() => {
        const isSelf = Boolean(
          isOwnProfile ||
            (currentUser?.id && (targetProfile.userId === currentUser.id || targetProfile.id === currentUser.id)) ||
            (currentPlayerProfile?.userId && targetProfile.userId === currentPlayerProfile.userId)
        );
        const isSelfReadOnly = isSelf;

        const myTeam = (currentUser?.teamName || currentPlayerProfile?.teamName || '').trim().toLowerCase();
        const myCode = (currentUser?.teamInviteCode || currentPlayerProfile?.teamInviteCode || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const playerTeam = (targetProfile?.teamName || '').trim().toLowerCase();
        const playerCode = (targetProfile?.teamInviteCode || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

        const isSameTeam =
          Boolean(playerTeam) &&
          playerTeam !== 'sem time' &&
          playerTeam !== 'meu time' &&
          (playerTeam === myTeam || (Boolean(playerCode) && playerCode === myCode));

        const isDifferentTeam = !isSelf && !isSameTeam && currentUser.role !== 'admin';

        const readOnly = isSelfReadOnly || isDifferentTeam;
        const readOnlyMessage = isSelfReadOnly
          ? 'Você não pode classificar a si mesmo. Suas estrelas são avaliadas pelos companheiros do seu time.'
          : isDifferentTeam
          ? 'Jogadores de times diferentes não podem avaliar jogadores de outros times, apenas do seu mesmo time.'
          : undefined;

        return (
          <PlayerRatingModal
            player={targetProfile}
            isOpen={true}
            readOnly={readOnly}
            readOnlyMessage={readOnlyMessage}
            onClose={() => setShowRatingModal(false)}
            onSave={(playerId, skills) => {
              if (readOnly) return;
              updatePlayerSkills(playerId, skills);
            }}
          />
        );
      })()}
      {/* Modal de Compartilhamento em Imagem 9:16 */}
      <ShareCardModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        cardData={{
          displayName: targetProfile.displayName,
          position: targetProfile.position,
          dominantFoot: targetProfile.dominantFoot,
          avatarUrl: targetProfile.avatarUrl,
          teamName: userTeamName,
          teamCrestUrl: userTeamCrest,
          cityName: `${targetCity.name}/${targetCity.stateCode}`,
          overallStars: overallStars,
          skills: skills,
          goals: targetEntry.goals || 0,
          goalsAvg: goalsAvgVal,
          matchesPlayed: targetEntry.matchesPlayed || 0,
          superCapas: superCapasVal,
          capaLabel: targetProfile.position === 'goleiro' ? 'Capas GK' : 'Super Capas',
          capaPct: capaEfficiencyVal,
          yellowCards: yellowCardsVal,
          blueCards: blueCardsVal,
          redCards: redCardsVal,
        }}
      />

      {/* Modal de Confirmação de Exclusão de Conta */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Excluir Conta Definitivamente?
                </h3>
                <p className="text-xs text-slate-500">
                  Esta ação é irreversível.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-red-100 bg-red-50/70 p-3 text-xs text-red-900 space-y-1.5">
              <p className="font-semibold text-slate-700">
                Você está prestes a excluir:
              </p>
              <p className="font-extrabold text-red-700 text-sm">
                {targetProfile.displayName}
              </p>
              <p className="text-[11px] text-red-700/80 leading-relaxed">
                Seu cartão oficial de atleta, estatísticas e dados de acesso serão apagados da liga FUTPLAY LITE.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 active:scale-98 transition cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  await deleteUserAccount(targetProfile.userId || currentUser.id);
                  setShowDeleteModal(false);
                  setIsDeleting(false);
                  window.location.reload();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-red-700 active:scale-98 transition cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isDeleting ? 'Excluindo...' : 'Sim, Excluir'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
