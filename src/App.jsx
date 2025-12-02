import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Home,
  Search,
  User,
  Play,
  Pause,
  LogOut,
  Music2,
  Star,
  Clock,
  ListMusic,
  ChevronLeft,
  Wand2,
  Heart,
  SlidersHorizontal,
  Plus,
  Minus,
  Edit3,
  Mail,
  ArrowRight,
  Sparkles,
} from "lucide-react";

// ---------------------- MOCK DATA ----------------------

const MOCK_DATA = {
  user: {
    id: "1",
    name: "Alexandre",
    email: "alexandre@example.com",
  },
  songs: [
    {
      id: "1",
      title: "Oceano Sereno",
      artist: "Banda Horizonte Azul",
      difficulty: "intermediate",
      defaultKey: "C",
      tempo: 72,
      tags: ["worship", "calm"],
      chordsUsed: ["C", "G", "Am", "F", "Em", "Dm"],
      chordSimplifyMap: {
        Cmaj7: "C",
        "G/B": "G",
        Am7: "Am",
        F2: "F",
        Em7: "Em",
        Dm9: "Dm",
      },
      sections: [
        {
          name: "Intro",
          lines: ["[C] [G] [Am] [F]"],
        },
        {
          name: "Verso 1",
          lines: [
            "[C]Quando o mar não [G]ces[Am]sar",
            "[F]E o medo insistir em [C]ficar",
            "[Dm]Eu me lembro da Tua [Am]voz",
            "[F]Que acalma o ven[Gsus]to em nós",
          ],
        },
        {
          name: "Refrão",
          lines: [
            "[Cmaj7]Oceano se a[Em7]bre quando [Am7]olho pra Você",
            "[F2]Todo o meu temor des[G]faz em Teu poder",
            "[Cmaj7]Mesmo se eu me a[Em7]fogar, Tua [Am7]graça vai além",
            "[F2]Eu descanso em Teus [G]braços, meu [Am]bem",
          ],
        },
      ],
    },
    {
      id: "2",
      title: "Estrada de Luz",
      artist: "Grupo Aurora",
      difficulty: "beginner",
      defaultKey: "G",
      tempo: 96,
      tags: ["joy", "road"],
      chordsUsed: ["G", "D", "Em", "C", "Bm"],
      chordSimplifyMap: {
        Dsus4: "D",
        Bm7: "Bm",
        Gadd9: "G",
      },
      sections: [
        {
          name: "Intro",
          lines: ["[G] [D] [Em] [C]"],
        },
        {
          name: "Verso",
          lines: [
            "[G]Pela estrada eu [D]vou cantar",
            "[Em]Mesmo se a noite [C]demorar",
            "[Gadd9]Vejo um farol ao [D]me gui[Em]ar",
            "[C]Tua alegria vem me a[Bm7]braçar",
          ],
        },
        {
          name: "Refrão",
          lines: [
            "[G]Luz que brilha em [D]meu camin[Em]har",
            "[C]Não há medo que vá [G]me parar",
            "[G]Se o futuro eu [D]não enxer[Em]gar",
            "[C]Sei que em Ti posso con[Bm]fiar",
          ],
        },
      ],
    },
  ],
  playlists: [
    {
      id: "p1",
      name: "Louvor da Manhã",
      songIds: ["1"],
    },
    {
      id: "p2",
      name: "Estrada & Viagem",
      songIds: ["2"],
    },
  ],
};

// --------------- UTIL: CHORD TRANSPOSITION ---------------

const CHORD_SEQUENCE_SHARPS = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const ENHARMONIC_EQUIV = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
};

function normalizeRoot(root) {
  if (ENHARMONIC_EQUIV[root]) return ENHARMONIC_EQUIV[root];
  return root;
}

function extractRoot(chord) {
  const match = chord.match(/^[A-G](#|b)?/);
  return match ? match[0] : chord;
}

function transposeChord(chord, semitones) {
  if (!chord || semitones === 0) return chord;
  const root = extractRoot(chord);
  const suffix = chord.slice(root.length);
  const normalizedRoot = normalizeRoot(root);
  const idx = CHORD_SEQUENCE_SHARPS.indexOf(normalizedRoot);
  if (idx === -1) return chord;
  let newIndex = (idx + semitones) % CHORD_SEQUENCE_SHARPS.length;
  if (newIndex < 0) newIndex += CHORD_SEQUENCE_SHARPS.length;
  const newRoot = CHORD_SEQUENCE_SHARPS[newIndex];
  return newRoot + suffix;
}

function transposeLine(line, semitones, simplifyMap, mode) {
  if (!line) return line;
  return line.replace(/\[([^\]]+)\]/g, (match, chord) => {
    let baseChord = chord.trim();
    if (mode === "simplified" && simplifyMap && simplifyMap[baseChord]) {
      baseChord = simplifyMap[baseChord];
    }
    const transposed = transposeChord(baseChord, semitones);
    return `[${transposed}]`;
  });
}

// Constrói uma linha de acordes em cima da linha de letra
function buildChordLyricLines(line) {
  if (!line) return { chords: "", lyrics: "" };
  let lyrics = "";
  const chordsArr = [];
  let i = 0;

  while (i < line.length) {
    const char = line[i];
    if (char === "[") {
      const end = line.indexOf("]", i);
      if (end === -1) {
        // sem fechamento, trata como texto normal
        lyrics += char;
        if (chordsArr.length < lyrics.length) chordsArr.push(" ");
        i++;
      } else {
        const chord = line.slice(i + 1, end);
        const start = lyrics.length;
        while (chordsArr.length < start) chordsArr.push(" ");
        for (let k = 0; k < chord.length; k++) {
          chordsArr[start + k] = chord[k];
        }
        i = end + 1;
      }
    } else {
      lyrics += char;
      if (chordsArr.length < lyrics.length) chordsArr.push(" ");
      i++;
    }
  }

  return {
    chords: chordsArr.join("").replace(/\s+$/, ""),
    lyrics: lyrics.replace(/\s+$/, ""),
  };
}

// --------------- CHORD DIAGRAMS (FIGURINHAS) ---------------

const CHORD_SHAPES = {
  C: { baseFret: 1, strings: ["x", 3, 2, 0, 1, 0] },
  G: { baseFret: 1, strings: [3, 2, 0, 0, 0, 3] },
  Am: { baseFret: 1, strings: ["x", 0, 2, 2, 1, 0] },
  F: { baseFret: 1, strings: [1, 3, 3, 2, 1, 1] },
  Em: { baseFret: 1, strings: [0, 2, 2, 0, 0, 0] },
  Dm: { baseFret: 1, strings: ["x", "x", 0, 2, 3, 1] },
  D: { baseFret: 1, strings: ["x", "x", 0, 2, 3, 2] },
  Bm: { baseFret: 2, strings: ["x", 2, 4, 4, 3, 2] },
};

function getChordShapeKey(chordName) {
  const m = chordName.match(/^([A-G](#|b)?)(.*)$/);
  if (!m) return null;
  const root = m[1];
  const rest = m[3] || "";
  const isMinor = /^m(?!aj)/.test(rest);
  const key = root + (isMinor ? "m" : "");
  if (CHORD_SHAPES[key]) return key;
  if (CHORD_SHAPES[root]) return root;
  return null;
}

function ChordDiagram({ name }) {
  const shapeKey = getChordShapeKey(name);
  const shape = shapeKey ? CHORD_SHAPES[shapeKey] : null;

  if (!shape) {
    return (
      <div className="min-w-[70px] rounded-2xl bg-white border border-slate-200 px-2 py-1 flex flex-col items-center justify-center shadow-sm">
        <span className="text-[11px] font-semibold mb-1 text-slate-800">
          {name}
        </span>
        <div className="w-full h-8 rounded-xl border border-slate-200 flex items-center justify-center text-[9px] text-slate-400 bg-slate-50">
          sem diagrama
        </div>
      </div>
    );
  }

  const strings = shape.strings;
  const fretsToShow = 4;
  const fretNumbers = Array.from(
    { length: fretsToShow },
    (_, i) => shape.baseFret + i
  );

  return (
    <div className="min-w-[72px] rounded-2xl bg-white border border-slate-200 px-2.5 py-1.5 flex flex-col items-center shadow-sm">
      <span className="text-[11px] font-semibold mb-1 text-slate-800">
        {name}
      </span>
      <div className="flex justify-between w-full text-[9px] text-slate-500 mb-0.5">
        {strings.map((v, idx) => (
          <span key={idx} className="w-2 text-center">
            {v === "x" ? "x" : v === 0 ? "o" : ""}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-px w-full h-10 mb-0.5">
        {fretNumbers.map((fret) =>
          strings.map((v, idx) => {
            const hasFinger = typeof v === "number" && v === fret;
            return (
              <div
                key={`${fret}-${idx}`}
                className="border border-slate-200 bg-slate-50 flex items-center justify-center"
              >
                {hasFinger && (
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                )}
              </div>
            );
          })
        )}
      </div>
      {shape.baseFret > 1 && (
        <div className="text-[9px] text-slate-400 self-end">
          traste {shape.baseFret}
        </div>
      )}
    </div>
  );
}

// --------------- SMALL UI COMPONENTS ---------------

const Pill = ({ children }) => (
  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-600">
    {children}
  </span>
);

const IconButton = ({ icon: Icon, label, onClick, active = false }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1 text-[10px] font-medium transition-all active:scale-95 ${
      active
        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm"
        : "text-slate-600 border border-transparent hover:border-slate-200"
    }`}
  >
    <Icon className="h-4 w-4" />
    <span>{label}</span>
  </button>
);

const BottomNavItem = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs font-medium transition ${
      active ? "text-emerald-600" : "text-slate-500"
    }`}
  >
    <Icon className="h-5 w-5" />
    <span>{label}</span>
  </button>
);

// --------------- AUTH / LOGIN ---------------

function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("Alexandre");
  const [email, setEmail] = useState("alexandre@example.com");

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin({ name, email });
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-slate-50 p-4">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-200/40 blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-teal-200/40 blur-[100px]" />

      <div className="w-full max-w-[400px] relative z-10">
        {/* Header / Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/30 mb-4 transform transition-transform hover:scale-105 duration-500">
            <Music2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Cifras Pocket
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Seu repertório, em qualquer lugar.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-8 shadow-2xl ring-1 ring-slate-900/5">
          {/* Toggle */}
          <div className="flex p-1 bg-slate-100 rounded-full mb-8 relative">
            <div
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-white rounded-full shadow-sm transition-all duration-300 ease-spring ${
                mode === "login" ? "left-1" : "left-[calc(50%+4px)]"
              }`}
            />
            <button
              onClick={() => setMode("login")}
              className={`flex-1 relative z-10 text-sm font-medium py-2 rounded-full transition-colors duration-200 ${
                mode === "login" ? "text-slate-900" : "text-slate-500"
              }`}
            >
              Entrar
            </button>
            <button
              onClick={() => setMode("signup")}
              className={`flex-1 relative z-10 text-sm font-medium py-2 rounded-full transition-colors duration-200 ${
                mode === "signup" ? "text-slate-900" : "text-slate-500"
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <label className="text-xs font-semibold text-slate-700 ml-1">
                  Nome
                </label>
                <div className="relative group">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                  <input
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-3 pl-10 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all placeholder:text-slate-400"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Como quer ser chamado?"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 ml-1">
                E-mail
              </label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                <input
                  type="email"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-3 pl-10 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all placeholder:text-slate-400"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full group mt-6 bg-slate-900 hover:bg-emerald-600 text-white rounded-2xl px-4 py-3.5 text-sm font-semibold shadow-lg shadow-slate-900/20 hover:shadow-emerald-600/30 active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2"
            >
              <span>{mode === "login" ? "Acessar sistema" : "Criar minha conta"}</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
             <div className="inline-flex items-center gap-1.5 text-[10px] text-emerald-600 font-medium bg-emerald-50 px-3 py-1 rounded-full">
               <Sparkles className="h-3 w-3" />
               <span>Login simulado • Dados locais</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --------------- DASHBOARD (INÍCIO) ---------------

function Dashboard({
  songs,
  playlists,
  onOpenSong,
  recentSongIds,
  favoriteIds,
}) {
  const favoriteSongs = songs.filter((s) => favoriteIds.includes(s.id));
  const recentSongs = songs.filter((s) => recentSongIds.includes(s.id));

  const getPlaylistSongs = (playlist) =>
    playlist.songIds
      .map((id) => songs.find((s) => s.id === id))
      .filter(Boolean);

  return (
    <div className="flex-1 overflow-y-auto pb-20 bg-slate-50">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.17em] text-slate-500">
            Início
          </p>
          <h2 className="text-lg font-semibold mt-1 tracking-tight">
            Suas cifras
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <Pill>Beta</Pill>
        </div>
      </div>

      <div className="px-4 space-y-6 pb-4">
        {/* Favoritas */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1">
              <Star className="h-3.5 w-3.5" /> Favoritas
            </h3>
            <span className="text-[11px] text-slate-500">
              Toque para abrir
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {(favoriteSongs.length ? favoriteSongs : songs).map((song) => (
              <button
                key={song.id}
                onClick={() => onOpenSong(song)}
                className="min-w-[180px] rounded-2xl bg-white p-3 text-left border border-slate-200 active:scale-[0.97] flex flex-col justify-between shadow-sm"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="text-xs font-semibold truncate max-w-[130px]">
                      {song.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate max-w-[130px]">
                      {song.artist}
                    </p>
                  </div>
                  <Heart className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                  <span>Tom original: {song.defaultKey}</span>
                  <span>{song.tempo} bpm</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Playlists */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1">
              <ListMusic className="h-3.5 w-3.5" /> Playlists
            </h3>
          </div>
          <div className="space-y-2">
            {playlists.map((pl) => {
              const songsInPlaylist = getPlaylistSongs(pl);
              return (
                <div
                  key={pl.id}
                  className="rounded-2xl bg-white px-3 py-2 border border-slate-200 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div>
                      <p className="text-xs font-semibold">{pl.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {songsInPlaylist.length} música(s)
                      </p>
                    </div>
                    <Music2 className="h-4 w-4 text-slate-500" />
                  </div>
                  <div className="flex gap-1 overflow-x-auto pb-0.5">
                    {songsInPlaylist.map((song) => (
                      <button
                        key={song.id}
                        onClick={() => onOpenSong(song)}
                        className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700 active:scale-95"
                      >
                        {song.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recentes */}
        <section className="pb-16">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Recentes
            </h3>
          </div>
          <div className="space-y-1.5">
            {recentSongs.length === 0 && (
              <p className="text-[11px] text-slate-500">
                Toque alguma música para construirmos o seu histórico.
              </p>
            )}
            {recentSongs.map((song) => (
              <button
                key={song.id}
                onClick={() => onOpenSong(song)}
                className="flex w-full items-center justify-between rounded-2xl bg-white px-3 py-2 border border-slate-200 active:scale-[0.99] shadow-sm"
              >
                <div className="flex flex-col text-left">
                  <span className="text-xs font-medium">{song.title}</span>
                  <span className="text-[11px] text-slate-500">
                    {song.artist}
                  </span>
                </div>
                <div className="flex flex-col items-end text-[10px] text-slate-500">
                  <span>Tom {song.defaultKey}</span>
                  <span>{song.tempo} bpm</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

// --------------- SEARCH SCREEN ---------------

function SearchScreen({ songs, onOpenSong }) {
  const [query, setQuery] = useState("");
  const [useAI, setUseAI] = useState(false);

  const filteredSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    if (!useAI) {
      return songs.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q)
      );
    }

    // Busca "inteligente" simulada: título + artista + tags + letras
    return songs.filter((song) => {
      const inTitle = song.title.toLowerCase().includes(q);
      const inArtist = song.artist.toLowerCase().includes(q);
      const inTags = song.tags.some((t) => t.toLowerCase().includes(q));
      const inLyrics = song.sections.some((section) =>
        section.lines.some((line) => line.toLowerCase().includes(q))
      );
      return inTitle || inArtist || inTags || inLyrics;
    });
  }, [query, useAI, songs]);

  return (
    <div className="flex-1 overflow-y-auto pb-20 bg-slate-50">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.17em] text-slate-500">
            Buscar
          </p>
          <h2 className="text-lg font-semibold mt-1 tracking-tight">
            Encontre uma música
          </h2>
        </div>
      </div>

      <div className="px-4 pb-4 space-y-4">
        <div className="rounded-2xl bg-white p-2.5 border border-slate-200 flex items-center gap-2 shadow-sm">
          <Search className="h-4 w-4 text-slate-500 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              useAI
                ? "Digite um trecho da letra ou sentimento (ex: mar calmo, estrada, alegria)..."
                : "Nome da música ou artista"
            }
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setUseAI(false)}
              className={`rounded-full px-3 py-1 border text-[11px] transition ${
                !useAI
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 text-slate-600 bg-white"
              }`}
            >
              Busca padrão
            </button>
            <button
              onClick={() => setUseAI(true)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 border text-[11px] transition ${
                useAI
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 text-slate-600 bg-white"
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" /> IA inspirada
            </button>
          </div>
          <span className="text-[10px] text-slate-500">
            Resultados em tempo real
          </span>
        </div>

        <div className="space-y-2 pb-16">
          {query && filteredSongs.length === 0 && (
            <p className="text-[12px] text-slate-500 pt-4">
              Nenhum resultado encontrado. Tente outra palavra, artista ou um
              trecho diferente da letra.
            </p>
          )}
          {filteredSongs.map((song) => (
            <button
              key={song.id}
              onClick={() => onOpenSong(song)}
              className="flex w-full items-center justify-between rounded-2xl bg-white px-3 py-2 border border-slate-200 active:scale-[0.99] shadow-sm"
            >
              <div className="flex flex-col text-left">
                <span className="text-xs font-medium">{song.title}</span>
                <span className="text-[11px] text-slate-500">
                  {song.artist}
                </span>
              </div>
              <div className="flex flex-col items-end text-[10px] text-slate-500">
                <span>Tom {song.defaultKey}</span>
                <span>{song.tempo} bpm</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// --------------- SONG SCREEN ---------------

function SongScreen({
  song,
  onBack,
  onAddRecent,
  onToggleFavorite,
  isFavorite,
}) {
  const [transposeSteps, setTransposeSteps] = useState(0);
  const [mode, setMode] = useState("simplified");
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(25); // px/segundo

  const scrollRef = useRef(null);

  useEffect(() => {
    onAddRecent(song.id);
  }, [song.id, onAddRecent]);

  useEffect(() => {
    if (!autoScroll || !scrollRef.current || scrollSpeed === 0) return;

    const container = scrollRef.current;
    let last = performance.now();

    const step = (now) => {
      const delta = now - last;
      last = now;
      const distance = (scrollSpeed / 1000) * delta;
      container.scrollTop += distance;

      const reachedBottom =
        container.scrollTop + container.clientHeight >= container.scrollHeight;

      if (reachedBottom) {
        return;
      }
      if (autoScroll) requestAnimationFrame(step);
    };

    const id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [autoScroll, scrollSpeed]);

  const semitones = transposeSteps;

  const transposedSections = useMemo(() => {
    return song.sections.map((section) => ({
      ...section,
      lines: section.lines.map((line) =>
        transposeLine(line, semitones, song.chordSimplifyMap, mode)
      ),
    }));
  }, [song, semitones, mode]);

  const allChords = useMemo(() => {
    const set = new Set();
    transposedSections.forEach((section) => {
      section.lines.forEach((line) => {
        const matches = line.match(/\[([^\]]+)\]/g) || [];
        matches.forEach((m) => set.add(m.slice(1, -1)));
      });
    });
    return Array.from(set);
  }, [transposedSections]);

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-slate-200 bg-white/95 sticky top-0 z-20 shadow-sm">
        <button
          onClick={onBack}
          className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-700 border border-slate-200 active:scale-95"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Início
        </button>
        <div className="flex flex-col items-center">
          <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
            Tocando
          </p>
          <p className="text-xs font-semibold max-w-[180px] text-center truncate">
            {song.title}
          </p>
          <p className="text-[10px] text-slate-500 -mt-0.5">{song.artist}</p>
        </div>
        <button
          onClick={() => onToggleFavorite(song.id)}
          className={`rounded-full p-1.5 border active:scale-95 ${
            isFavorite
              ? "border-emerald-300 bg-emerald-50 text-emerald-600"
              : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          <Heart className="h-4 w-4" />
        </button>
      </div>

      {/* Tools */}
      <div className="px-4 pt-2 pb-2 border-b border-slate-200 bg-white/95 sticky top-[52px] z-10">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-[11px] text-slate-600">
            <Pill>Tom base {song.defaultKey}</Pill>
            <span>
              Tom atual: {transposeChord(song.defaultKey, semitones)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span>{song.tempo} bpm</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <IconButton
              icon={SlidersHorizontal}
              label={mode === "simplified" ? "Simples" : "Avançado"}
              active={mode === "advanced"}
              onClick={() =>
                setMode((m) => (m === "simplified" ? "advanced" : "simplified"))
              }
            />
            <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1 text-[10px]">
              <button
                onClick={() => setTransposeSteps((s) => s - 1)}
                className="rounded-xl border border-slate-200 bg-slate-50 p-1 active:scale-95"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setTransposeSteps((s) => s + 1)}
                className="rounded-xl border border-slate-200 bg-slate-50 p-1 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoScroll((s) => !s)}
              className={`flex items-center gap-1 rounded-2xl px-2 py-1 text-[10px] border active:scale-95 ${
                autoScroll
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {autoScroll ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Auto scroll
            </button>
            <div className="flex flex-col items-end text-[9px] text-slate-500">
              <span>Velocidade</span>
              <input
                type="range"
                min={5}
                max={60}
                value={scrollSpeed}
                onChange={(e) => setScrollSpeed(Number(e.target.value))}
                className="w-24 accent-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main scrollable content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 pt-3 pb-24 relative"
      >
        {transposedSections.map((section) => (
          <div key={section.name} className="mb-5">
            <p className="mb-1 text-[10px] uppercase tracking-[0.16em] text-slate-500">
              {section.name}
            </p>
            <div className="space-y-1.5 rounded-2xl bg-white px-3 py-2 border border-slate-200 shadow-sm">
              {section.lines.map((line, idx) => {
                const { chords, lyrics } = buildChordLyricLines(line);
                return (
                  <pre
                    key={idx}
                    className="whitespace-pre text-[13px] leading-relaxed font-mono text-slate-900"
                  >
                    {chords && (
                      <>
                        <span className="text-emerald-600 font-semibold">
                          {chords}
                        </span>
                        {"\n"}
                      </>
                    )}
                    {lyrics || " "}
                  </pre>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Chord diagrams footer */}
      <div className="fixed bottom-14 left-0 right-0 border-t border-slate-200 bg-white/95 backdrop-blur-sm shadow-[0_-4px_12px_rgba(15,23,42,0.06)]">
        <div className="max-w-md mx-auto px-4 py-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
              Acordes usados
            </span>
            <span className="text-[10px] text-slate-500">
              Figurinhas ilustrativas
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {allChords.map((chord) => (
              <ChordDiagram key={chord} name={chord} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// --------------- PROFILE SCREEN ---------------

function ProfileScreen({ user, onUpdateUser, onLogout }) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateUser({ name, email });
  };

  return (
    <div className="flex-1 overflow-y-auto pb-20 bg-slate-50">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.17em] text-slate-500">
            Perfil
          </p>
          <h2 className="text-lg font-semibold mt-1 tracking-tight">
            Sua conta
          </h2>
        </div>
      </div>

      <div className="px-4 pb-4 space-y-6">
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-3xl bg-white p-4 border border-slate-200 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 text-sm font-semibold">
              {name?.[0]?.toUpperCase() || "U"}
            </div>
            <div>
              <p className="text-xs font-semibold">{name || "Usuário"}</p>
              <p className="text-[11px] text-slate-500">Conta demo</p>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-700 flex items-center gap-1">
              <Edit3 className="h-3.5 w-3.5" /> Nome
            </label>
            <input
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-300"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-700">E-mail</label>
            <input
              type="email"
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-300"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
          </div>

          <button
            type="submit"
            className="mt-2 w-full rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-500/30 active:scale-[0.98]"
          >
            Salvar alterações
          </button>
        </form>

        <div className="rounded-3xl bg-white p-4 border border-slate-200 space-y-3 shadow-sm">
          <p className="text-xs font-semibold text-slate-800 mb-1">Sessão</p>
          <button
            onClick={onLogout}
            className="flex w-full items-center justify-between rounded-2xl bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200 active:scale-[0.98]"
          >
            <span className="flex items-center gap-2">
              <LogOut className="h-4 w-4" />
              Sair da conta
            </span>
            <span className="text-[10px] text-red-500">Demo segura</span>
          </button>
          <p className="text-[10px] text-slate-500">
            Este protótipo é apenas uma simulação local. Nenhum dado é enviado
            para servidores.
          </p>
        </div>
      </div>
    </div>
  );
}

// --------------- ROOT APP ---------------

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem("cifras_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [screen, setScreen] = useState(() => {
    try {
      return localStorage.getItem("cifras_user") ? "home" : "login";
    } catch {
      return "login";
    }
  });

  const [currentSong, setCurrentSong] = useState(null);

  const [favorites, setFavorites] = useState(() => {
    try {
      const stored = localStorage.getItem("cifras_favorites");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [recent, setRecent] = useState(() => {
    try {
      const stored = localStorage.getItem("cifras_recent");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("cifras_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("cifras_user");
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem("cifras_favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("cifras_recent", JSON.stringify(recent));
  }, [recent]);

  const handleLogin = (userData) => {
    setCurrentUser(userData);
    setScreen("home");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setScreen("login");
  };

  const handleOpenSong = (song) => {
    setCurrentSong(song);
    setScreen("song");
  };

  const handleAddRecent = (songId) => {
    setRecent((prev) => {
      const newList = [songId, ...prev.filter((id) => id !== songId)].slice(
        0,
        10
      );
      return newList;
    });
  };

  const handleToggleFavorite = (songId) => {
    setFavorites((prev) => {
      if (prev.includes(songId)) return prev.filter((id) => id !== songId);
      return [...prev, songId];
    });
  };

  const updateUser = (data) => {
    setCurrentUser((prev) => ({ ...prev, ...data }));
  };

  if (!currentUser || screen === "login") {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col items-center">
      <div className="w-full max-w-md flex-1 flex flex-col bg-slate-50 relative">
        {screen === "home" && (
          <Dashboard
            songs={MOCK_DATA.songs}
            playlists={MOCK_DATA.playlists}
            onOpenSong={handleOpenSong}
            recentSongIds={recent}
            favoriteIds={favorites}
          />
        )}
        {screen === "search" && (
          <SearchScreen songs={MOCK_DATA.songs} onOpenSong={handleOpenSong} />
        )}
        {screen === "song" && currentSong && (
          <SongScreen
            song={currentSong}
            onBack={() => setScreen("home")}
            onAddRecent={handleAddRecent}
            onToggleFavorite={handleToggleFavorite}
            isFavorite={favorites.includes(currentSong.id)}
          />
        )}
        {screen === "profile" && (
          <ProfileScreen
            user={currentUser}
            onUpdateUser={updateUser}
            onLogout={handleLogout}
          />
        )}

        {/* Bottom navigation */}
        <nav className="fixed bottom-0 left-0 right-0 border-t border-slate-200 bg-white/95 backdrop-blur-sm shadow-[0_-4px_12px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex max-w-md items-center justify-between px-6">
            <BottomNavItem
              icon={Home}
              label="Início"
              active={screen === "home"}
              onClick={() => setScreen("home")}
            />
            <BottomNavItem
              icon={Search}
              label="Buscar"
              active={screen === "search"}
              onClick={() => setScreen("search")}
            />
            <BottomNavItem
              icon={Music2}
              label="Tocando"
              active={screen === "song"}
              onClick={() => currentSong && setScreen("song")}
            />
            <BottomNavItem
              icon={User}
              label="Perfil"
              active={screen === "profile"}
              onClick={() => setScreen("profile")}
            />
          </div>
        </nav>
      </div>
    </div>
  );
}
