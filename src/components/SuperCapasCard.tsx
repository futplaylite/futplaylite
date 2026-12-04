import React from 'react';
import {
  Camera,
  Crown,
  Handshake,
  Share2,
  Trophy,
} from 'lucide-react';

export const STADIUM_SUPER_CAPAS_BG = '/images/stadium-super-capas.jpg';

export interface SuperCapasPlayer {
  name: string;
  goals: number;
  isSub?: boolean;
  wins: number;
  draws: number;
  yellowCards?: number;
  blueCards?: number;
  redCards?: number;
}

export interface SuperCapasData {
  sumulaId?: string;
  matchDate: string;
  teamName: string;
  wins: number;
  draws: number;
  totalGoals: number;
  venueName?: string;
  players: SuperCapasPlayer[];
  isActive?: boolean;
}

interface SuperCapasCardProps {
  data: SuperCapasData;
  photoUrl: string;
  onPhotoUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onShare: () => void;
  onToggleActive?: () => void;
  isCoachOrAdmin?: boolean;
}

/**
 * Ícone 3D em SVG do Troféu Dourado com Coroa (Idêntico ao card de referência)
 */
export const Trophy3DIcon: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16 sm:w-20 sm:h-20',
}) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} shrink-0 drop-shadow-[0_0_15px_rgba(250,204,21,0.65)]`}
  >
    <defs>
      <linearGradient id="goldCupGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="35%" stopColor="#FACC15" />
        <stop offset="70%" stopColor="#EAB308" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="goldShineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="45%" stopColor="#FEF08A" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#CA8A04" stopOpacity="0.8" />
      </linearGradient>
    </defs>
    {/* Coroa no topo do troféu */}
    <path
      d="M38 18L44 26L50 16L56 26L62 18L60 30H40L38 18Z"
      fill="url(#goldCupGrad)"
      stroke="#FEF08A"
      strokeWidth="1.2"
    />
    {/* Alça Esquerda */}
    <path
      d="M35 38C22 38 20 54 34 60L36 55C26 51 27 42 36 42V38Z"
      fill="url(#goldCupGrad)"
    />
    {/* Alça Direita */}
    <path
      d="M65 38C78 38 80 54 66 60L64 55C74 51 73 42 64 42V38Z"
      fill="url(#goldCupGrad)"
    />
    {/* Corpo do Cálice */}
    <path
      d="M34 32H66V46C66 58 56 64 50 64C44 64 34 58 34 46V32Z"
      fill="url(#goldCupGrad)"
    />
    {/* Borda superior do cálice */}
    <rect x="32" y="30" width="36" height="4" rx="2" fill="#FEF08A" />
    {/* Brilho do cálice */}
    <path
      d="M38 34H43C42 45 44 56 46 62C42 60 38 54 38 46V34Z"
      fill="url(#goldShineGrad)"
    />
    {/* Haste Central */}
    <path d="M47 64H53V74H47V64Z" fill="url(#goldCupGrad)" />
    <rect x="44" y="72" width="12" height="3" rx="1.5" fill="#FEF08A" />
    {/* Base do Troféu */}
    <path d="M40 75H60L65 84H35L40 75Z" fill="url(#goldCupGrad)" />
    <rect
      x="32"
      y="84"
      width="36"
      height="5"
      rx="2"
      fill="#78350F"
      stroke="#FEF08A"
      strokeWidth="1"
    />
    {/* Estrelas de Brilho */}
    <circle cx="28" cy="22" r="1.5" fill="#FFFFFF" />
    <circle cx="72" cy="26" r="1.5" fill="#FFFFFF" />
    <circle cx="68" cy="68" r="1.5" fill="#FEF08A" />
  </svg>
);

/**
 * Ícone em SVG da Camisa de Futebol (Amarela para artilheiro, Azul para elenco)
 */
export const SoccerJerseyIcon: React.FC<{
  type: 'yellow' | 'blue';
  className?: string;
}> = ({ type, className = 'w-7 h-7 sm:w-8 sm:h-8' }) => {
  const isYellow = type === 'yellow';
  const mainColor = isYellow ? '#FACC15' : '#2563EB';
  const darkTrim = isYellow ? '#0F172A' : '#FFFFFF';
  const shadowColor = isYellow ? '#CA8A04' : '#1D4ED8';
  const highlightColor = isYellow ? '#FEF08A' : '#60A5FA';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-md`}
    >
      {/* Corpo e mangas da camisa */}
      <path
        d="M20 14L8 23C7 24 7 26 8 27L14 34C15 35 17 35 18 34L22 30V52C22 53.5 23.5 55 25 55H39C40.5 55 42 53.5 42 52V30L46 34C47 35 49 35 50 34L56 27C57 26 57 24 56 23L44 14C41 19 23 19 20 14Z"
        fill={mainColor}
      />
      {/* Sombreamento lateral */}
      <path
        d="M22 30V52C22 53.5 23.5 55 25 55H28V30H22Z"
        fill={shadowColor}
        opacity="0.35"
      />
      <path
        d="M42 30V52C42 53.5 40.5 55 39 55H36V30H42Z"
        fill={shadowColor}
        opacity="0.35"
      />
      {/* Brilho no ombro esquerdo */}
      <path
        d="M20 14L10 22L13 25L21 17L20 14Z"
        fill={highlightColor}
        opacity="0.45"
      />
      {/* Gola da Camisa */}
      <path
        d="M26 14C26 20 38 20 38 14C35 17 29 17 26 14Z"
        fill={darkTrim}
      />
      <path
        d="M28 14C28 18 36 18 36 14C34 16 30 16 28 14Z"
        fill={isYellow ? '#0F172A' : '#1E3A8A'}
      />
      {/* Punhos das Mangas */}
      <path
        d="M8 27L14 34L16 32L10 25L8 27Z"
        fill={darkTrim}
        opacity="0.9"
      />
      <path
        d="M56 27L50 34L48 32L54 25L56 27Z"
        fill={darkTrim}
        opacity="0.9"
      />
    </svg>
  );
};

/**
 * Ramo de Louro Dourado em SVG (usado em par simétrico ladeando o título)
 */
const LaurelBranchIcon: React.FC<{
  side: 'left' | 'right';
  className?: string;
}> = ({ side, className = 'w-10 h-16 sm:w-14 sm:h-22' }) => (
  <svg
    viewBox="0 0 76 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} shrink-0 drop-shadow-[0_0_8px_rgba(250,204,21,0.55)] ${
      side === 'right' ? '-scale-x-100' : ''
    }`}
  >
    <defs>
      <linearGradient id={`laurelGold-${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="45%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#CA8A04" />
      </linearGradient>
    </defs>
    {/* Haste principal curvada */}
    <path
      d="M62 118 C28 104 14 76 18 42 C20 26 28 14 40 6"
      stroke={`url(#laurelGold-${side})`}
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Folha da ponta */}
    <path d="M40 6 C46 1 54 1 56 4 C51 9 44 10 40 6 Z" fill={`url(#laurelGold-${side})`} />
    {/* Pares de folhas externas e internas ao longo da curva */}
    <path d="M31 15 C24 8 24 2 29 0 C34 5 35 11 31 15 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M33 17 C41 13 48 15 51 19 C44 22 37 21 33 17 Z" fill={`url(#laurelGold-${side})`} />

    <path d="M23 29 C14 23 12 16 17 12 C23 17 26 23 23 29 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M25 32 C34 27 42 29 46 34 C38 38 30 37 25 32 Z" fill={`url(#laurelGold-${side})`} />

    <path d="M18 45 C8 40 5 33 10 28 C16 32 20 39 18 45 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M20 48 C30 43 38 45 43 50 C35 54 26 53 20 48 Z" fill={`url(#laurelGold-${side})`} />

    <path d="M17 63 C7 59 3 52 7 46 C14 50 18 56 17 63 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M20 65 C30 60 39 62 44 67 C36 71 27 71 20 65 Z" fill={`url(#laurelGold-${side})`} />

    <path d="M21 80 C11 78 6 72 9 66 C16 68 21 74 21 80 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M24 81 C34 77 43 79 49 84 C40 88 31 87 24 81 Z" fill={`url(#laurelGold-${side})`} />

    <path d="M30 96 C20 96 14 91 16 85 C23 86 29 90 30 96 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M34 97 C44 93 53 95 59 100 C50 104 41 103 34 97 Z" fill={`url(#laurelGold-${side})`} />

    <path d="M44 109 C34 111 27 108 28 102 C35 102 41 104 44 109 Z" fill={`url(#laurelGold-${side})`} />
    <path d="M47 110 C56 107 64 109 69 114 C61 117 53 116 47 110 Z" fill={`url(#laurelGold-${side})`} />
  </svg>
);

/**
 * Estrela Dourada 5 pontas para o pill Equipe Campeã
 */
const GoldStarIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5 sm:w-4 sm:h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} shrink-0 drop-shadow-[0_0_6px_rgba(250,204,21,0.75)]`}>
    <path
      d="M12 2L14.9 8.6L22 9.3L16.6 14L18.2 21L12 17.3L5.8 21L7.4 14L2 9.3L9.1 8.6L12 2Z"
      fill="#FACC15"
      stroke="#FEF08A"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Mini ícone de calendário com topo vermelho e dia dinâmico da rodada
 */
const CalendarDayBadge: React.FC<{ day: string }> = ({ day }) => (
  <span className="inline-flex flex-col items-center justify-between w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-[3px] overflow-hidden bg-white shadow-sm shrink-0 border border-slate-300/80">
    <span className="w-full h-[5px] sm:h-[6px] bg-red-600 flex items-center justify-around px-[2px]">
      <span className="w-[2px] h-[2px] rounded-full bg-white/90" />
      <span className="w-[2px] h-[2px] rounded-full bg-white/90" />
    </span>
    <span className="flex-1 flex items-center justify-center text-[8px] sm:text-[9px] font-black text-slate-900 leading-none tracking-tighter">
      {day}
    </span>
  </span>
);

export const SuperCapasCard: React.FC<SuperCapasCardProps> = ({
  data,
  photoUrl,
  onPhotoUpload,
  onShare,
}) => {
  const matchDay = (() => {
    const raw = (data.matchDate || '').trim();
    const brMatch = raw.match(/^(\d{1,2})\//);
    if (brMatch) return brMatch[1].padStart(2, '0');
    const isoMatch = raw.match(/^\d{4}-\d{2}-(\d{1,2})/);
    if (isoMatch) return isoMatch[1].padStart(2, '0');
    return String(new Date().getDate()).padStart(2, '0');
  })();

  return (
    <div className="w-full rounded-3xl border-2 border-blue-500/80 bg-gradient-to-b from-[#0a1435] via-[#07112c] to-[#040817] p-3.5 sm:p-5 text-white shadow-[0_0_25px_rgba(37,99,235,0.4)] relative overflow-hidden">
      {/* Imagem de Fundo Oficial do Estádio com Refletores */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-top bg-no-repeat pointer-events-none opacity-85"
        style={{
          backgroundImage: `url(${STADIUM_SUPER_CAPAS_BG})`,
        }}
      />
      {/* Camada Noturna com Gradiente Translúcido para Máxima Legibilidade */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#0a1435]/70 via-[#07112c]/80 to-[#030612]/92 pointer-events-none" />

      {/* Efeitos de Luz Estelar / Glow de Fundo */}
      <div className="absolute -top-12 -left-12 h-44 w-44 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-12 h-44 w-44 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

      {/* 2. CABEÇALHO CENTRALIZADO: Troféu 3D no topo + Feixe Ciano + Ramos de Louro + SUPER CAPAS DA SEMANA */}
      <div className="relative z-10 flex flex-col items-center text-center pt-0.5 pb-1">
        {/* Troféu centralizado no topo com feixe de luz horizontal azul-ciano */}
        <div className="relative flex flex-col items-center justify-center mb-0.5">
          <div className="pointer-events-none absolute -bottom-0.5 h-[3px] w-48 sm:w-72 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent opacity-90 blur-[1px]" />
          <div className="pointer-events-none absolute -bottom-1.5 h-3 w-36 sm:w-56 rounded-full bg-sky-400/40 blur-md" />
          <Trophy3DIcon className="relative z-10 w-12 h-12 sm:w-16 sm:h-16" />
        </div>

        {/* Título flanqueado por ramos de louro dourados simétricos */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-3 w-full">
          <LaurelBranchIcon side="left" className="w-9 h-14 sm:w-14 sm:h-20" />

          <div className="flex flex-col items-center leading-none">
            <div className="text-[23px] sm:text-[38px] font-black italic tracking-tight text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] leading-[0.95] uppercase whitespace-nowrap">
              SUPER CAPAS
            </div>
            <div className="text-[23px] sm:text-[38px] font-black italic tracking-tight bg-gradient-to-b from-yellow-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(245,158,11,0.55)] leading-[0.98] uppercase mt-0.5 whitespace-nowrap">
              DA SEMANA
            </div>
          </div>

          <LaurelBranchIcon side="right" className="w-9 h-14 sm:w-14 sm:h-20" />
        </div>
      </div>

      {/* 3. SUB-BADGES: Pills Neon Ciano Lado a Lado */}
      <div className="relative z-10 grid grid-cols-2 gap-2 mt-2">
        <div className="flex items-center justify-center gap-1.5 rounded-full bg-[#06112b]/90 border-[1.5px] border-sky-400/90 px-2.5 py-1.5 text-[9.5px] sm:text-xs font-black italic uppercase shadow-[0_0_12px_rgba(56,189,248,0.45),inset_0_0_10px_rgba(56,189,248,0.16)] truncate">
          <GoldStarIcon />
          <span className="truncate">
            <span className="text-slate-100 font-bold">EQUIPE CAMPEÃ: </span>
            <span className="text-yellow-400 font-black">{data.teamName}</span>
          </span>
        </div>

        <div className="flex items-center justify-center gap-1.5 rounded-full bg-[#06112b]/90 border-[1.5px] border-sky-400/90 px-2.5 py-1.5 text-[9.5px] sm:text-xs font-black italic uppercase text-white shadow-[0_0_12px_rgba(56,189,248,0.45),inset_0_0_10px_rgba(56,189,248,0.16)] truncate">
          <CalendarDayBadge day={matchDay} />
          <span className="truncate">SEMANA DE {data.matchDate}</span>
        </div>
      </div>

      {/* 4. FOTO EM MODO PAISAGEM COM MOLDURA DOURADA VIBRANTE (SOMENTE A FOTO, SEM ELEMENTOS POR CIMA) */}
      <div className="relative z-10 mt-3.5 w-full aspect-[16/9] sm:aspect-[21/9] rounded-2xl overflow-hidden border-2 sm:border-[2.5px] border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.55)] group">
        <img
          src={photoUrl}
          alt={`Equipe Campeã ${data.teamName}`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* Ações externas à foto: Compartilhar (+ Trocar Foto apenas para treinador/admin) */}
      <div className="relative z-10 mt-2.5 flex items-center justify-end gap-2 flex-wrap">
        {onPhotoUpload && (
          <label
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-950/90 hover:bg-blue-900/90 backdrop-blur-md px-3 py-1.5 text-[10px] sm:text-xs font-bold text-blue-100 border border-blue-400/50 cursor-pointer transition active:scale-95 shadow-sm whitespace-nowrap"
            title="Renovar foto real da equipe campeã (Exclusivo do Treinador)"
          >
            <Camera className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Trocar Foto</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPhotoUpload}
            />
          </label>
        )}

        <button
          type="button"
          onClick={onShare}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 px-3.5 py-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wide text-blue-950 border border-yellow-200/80 cursor-pointer transition active:scale-95 shadow-[0_0_12px_rgba(250,204,21,0.4)] whitespace-nowrap"
          title="Compartilhar Card Oficial dos Super Capas"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0" />
          <span>Compartilhar</span>
        </button>
      </div>

      {/* 5. PAINEL DE MÉTRICAS EM 3 CARDS NEON AZUIS */}
      <div className="relative z-10 mt-3.5 grid grid-cols-3 gap-2 sm:gap-3">
        {/* Card 1: Vitórias */}
        <div className="rounded-2xl border border-blue-400/80 bg-gradient-to-b from-blue-900/40 to-blue-950/80 p-2 sm:p-2.5 text-center flex items-center justify-center gap-2 sm:gap-3 shadow-[0_0_12px_rgba(59,130,246,0.3)]">
          <Trophy className="h-6 w-6 sm:h-7 sm:w-7 text-amber-300 shrink-0 drop-shadow" />
          <div className="text-left">
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-blue-100 font-sans">
              VITÓRIAS
            </div>
            <div className="text-xl sm:text-3xl font-black italic tracking-normal text-emerald-400 drop-shadow-[0_2px_8px_rgba(74,222,128,0.55)] leading-none mt-0.5 select-none pr-1">
              {data.wins}V
            </div>
          </div>
        </div>

        {/* Card 2: Empates */}
        <div className="rounded-2xl border border-blue-400/80 bg-gradient-to-b from-blue-900/40 to-blue-950/80 p-2 sm:p-2.5 text-center flex items-center justify-center gap-2 sm:gap-3 shadow-[0_0_12px_rgba(59,130,246,0.3)]">
          <Handshake className="h-6 w-6 sm:h-7 sm:w-7 text-amber-300 shrink-0 drop-shadow" />
          <div className="text-left">
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-blue-100 font-sans">
              EMPATES
            </div>
            <div className="text-xl sm:text-3xl font-black italic tracking-normal text-amber-300 drop-shadow-[0_2px_8px_rgba(245,158,11,0.55)] leading-none mt-0.5 select-none pr-1">
              {data.draws}E
            </div>
          </div>
        </div>

        {/* Card 3: Gols */}
        <div className="rounded-2xl border border-blue-400/80 bg-gradient-to-b from-blue-900/40 to-blue-950/80 p-2 sm:p-2.5 text-center flex items-center justify-center gap-2 sm:gap-3 shadow-[0_0_12px_rgba(59,130,246,0.3)]">
          <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-blue-600 border border-blue-300/50 flex items-center justify-center text-xs shrink-0 shadow-sm">
            ⚽
          </div>
          <div className="text-left">
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-blue-100 font-sans">
              GOLS
            </div>
            <div className="text-xl sm:text-3xl font-black italic tracking-normal text-amber-300 drop-shadow-[0_2px_8px_rgba(245,158,11,0.55)] leading-none mt-0.5 select-none pr-1">
              {data.totalGoals}
            </div>
          </div>
        </div>
      </div>

      {/* 6. CONTAINER DO ELENCO DOS ATLETAS VENCEDORES */}
      <div className="relative z-10 mt-3.5 rounded-2xl border border-blue-500/80 bg-gradient-to-b from-blue-950/90 via-blue-900/30 to-blue-950/95 p-3 sm:p-4 shadow-[0_0_15px_rgba(59,130,246,0.25)]">
        {/* Cabeçalho do Elenco */}
        <div className="flex items-center justify-between pb-2 border-b border-blue-400/20">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black uppercase tracking-wider text-white">
            <Crown className="h-4 w-4 text-amber-300 shrink-0" />
            <span>ELENCO DOS ATLETAS VENCEDORES</span>
            <span className="text-amber-300">(SUPER CAPAS)</span>
          </div>

          <div className="text-[10px] sm:text-xs font-semibold text-blue-300 shrink-0">
            {data.players.length}{' '}
            {data.players.length === 1 ? 'Atleta Campeão' : 'Atletas Campeões'}
          </div>
        </div>

        {/* Lista de Atletas com Medalha 3D + Camisa SVG + Estatísticas e Cartões */}
        <div className="mt-2.5 space-y-2">
          {data.players.map((player, idx) => {
            const isTopScorer = idx === 0 && player.goals > 0;
            const yellowCount = player.yellowCards || 0;
            const blueCount = player.blueCards || 0;
            const redCount = player.redCards || 0;
            const hasCards = yellowCount > 0 || blueCount > 0 || redCount > 0;

            // Medalha de Posição
            let rankBadgeClass =
              'bg-gradient-to-b from-slate-600 via-slate-700 to-slate-800 border-slate-500/60 text-slate-200';
            if (idx === 0) {
              rankBadgeClass =
                'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 border-yellow-200 text-blue-950 shadow-[0_0_10px_rgba(251,191,36,0.5)]';
            } else if (idx === 1) {
              rankBadgeClass =
                'bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 border-white text-slate-800 shadow-sm';
            } else if (idx === 2) {
              rankBadgeClass =
                'bg-gradient-to-b from-amber-600 via-amber-700 to-amber-800 border-amber-400/60 text-amber-100 shadow-sm';
            }

            return (
              <div
                key={player.name}
                className={`flex items-center justify-between p-2 sm:p-2.5 rounded-xl transition ${
                  isTopScorer
                    ? 'border border-amber-400/80 bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-transparent shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                    : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                {/* Lado Esquerdo: Medalha + Camisa + Nome + Artilheiro + Cartões */}
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 mr-2">
                  {/* Medalha Circular com Número */}
                  <div
                    className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full border flex items-center justify-center font-black text-xs sm:text-sm font-mono shrink-0 ${rankBadgeClass}`}
                  >
                    {idx + 1}
                  </div>

                  {/* Camisa de Futebol: Amarela para o artilheiro, Azul para os outros */}
                  <SoccerJerseyIcon
                    type={isTopScorer ? 'yellow' : 'blue'}
                    className="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
                  />

                  {/* Informações do Atleta */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-black text-white uppercase tracking-wide truncate">
                        {player.name}
                      </span>
                      {isTopScorer && (
                        <span className="rounded-full bg-amber-400 text-blue-950 px-2 py-0.5 text-[8px] sm:text-[9px] font-black uppercase tracking-wider shadow-xs shrink-0">
                          ARTILHEIRO
                        </span>
                      )}
                      {player.isSub && (
                        <span className="text-[8px] text-blue-300 font-mono shrink-0">
                          (Reserva)
                        </span>
                      )}
                    </div>

                    {/* Cartões recebidos na Súmula */}
                    <div className="mt-0.5">
                      {hasCards ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {yellowCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-400/25 border border-amber-400/60 px-1.5 py-0.5 text-[9px] font-black text-amber-200 shadow-xs">
                              <span className="w-1.5 h-2.5 rounded-[1px] bg-amber-400 shrink-0 shadow-xs" />
                              <span>{yellowCount} {yellowCount === 1 ? 'Amarelo' : 'Amarelos'}</span>
                            </span>
                          )}
                          {blueCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-blue-500/25 border border-blue-400/60 px-1.5 py-0.5 text-[9px] font-black text-blue-200 shadow-xs">
                              <span className="w-1.5 h-2.5 rounded-[1px] bg-blue-500 shrink-0 shadow-xs" />
                              <span>{blueCount} {blueCount === 1 ? 'Azul' : 'Azuis'}</span>
                            </span>
                          )}
                          {redCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-red-500/25 border border-red-400/60 px-1.5 py-0.5 text-[9px] font-black text-red-200 shadow-xs">
                              <span className="w-1.5 h-2.5 rounded-[1px] bg-red-500 shrink-0 shadow-xs" />
                              <span>{redCount} {redCount === 1 ? 'Vermelho' : 'Vermelhos'}</span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="text-[10px] sm:text-[11px] text-emerald-300 font-medium flex items-center gap-1 truncate">
                          <span className="text-[9px] font-bold text-emerald-400">✓</span>
                          <span>Nenhum cartão</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cantinho Direito: SOMENTE a Quantidade de Gols com Tipografia Bonita e Espaçamento Seguro SEM CORTAR */}
                <div className="shrink-0 text-right flex items-baseline justify-end gap-1 pl-2 pr-2 py-1 whitespace-nowrap overflow-visible">
                  <span className="inline-block text-2xl sm:text-3xl font-black italic tracking-normal text-amber-300 drop-shadow-[0_2px_8px_rgba(245,158,11,0.65)] pr-1 leading-none select-none">
                    {player.goals}
                  </span>
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-200/90 font-sans leading-none">
                    {player.goals === 1 ? 'gol' : 'gols'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. RODAPÉ DE CERTIFICAÇÃO DA LIGA */}
      <div className="relative z-10 mt-3 pt-2 text-center border-t border-white/10">
        <div className="flex items-center justify-center gap-2 mb-0.5">
          <div className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-amber-400/60" />
          <span className="text-xs text-amber-300">🏆</span>
          <div className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-amber-400/60" />
        </div>
        <div className="text-[9px] sm:text-[10px] font-black tracking-widest text-slate-300 uppercase">
          COMPARTILHADO VIA FUTPLAY LITE
        </div>
        <div className="text-[8px] tracking-wider text-blue-300/80 uppercase">
          IDENTIDADE OFICIAL DA LIGA
        </div>
      </div>
    </div>
  );
};
