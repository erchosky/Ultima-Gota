import { useCallback, useEffect, useRef, useState } from "react";
import type { WorldRoomId, WorldStateResponse } from "../../../shared/types";
import { api } from "./api";
import {
  buildDialogue,
  buildSliceOfLifeDialogue,
  variantLabel,
  type DialogueAction,
  type DialogueBeat,
  type DialogueSession,
  type SceneBannerId,
} from "./world/dialogue";
import {
  entitiesForRoom,
  preloadRoomImages,
  ROOM_ORDER,
  ROOMS,
  type InteractableId,
  type RoomEntityDef,
} from "./world/rooms";
import {
  getOriginalApprenticePortrait,
  loadApprenticePortrait,
  npcPortraitUrl,
  portraitForSpeaker,
} from "./world/portraits";
import mostradorInicioImg from "./assets/scenes/mostrador-inicio.webp";
import albaMostradorImg from "./assets/scenes/alba-mostrador.webp";
import revisionPrecioImg from "./assets/scenes/revision-precio.webp";
import almacenRevisionImg from "./assets/scenes/almacen-revision.webp";
import obradorEquipoImg from "./assets/scenes/obrador-equipo.webp";
import gestoriaRevisionImg from "./assets/scenes/gestoria-revision.webp";
import { shopAudio } from "./world/sound";
import "./shop-preview.css";

type NavDestination =
  | "case"
  | "notebook"
  | "glossary"
  | "recovery"
  | "season2"
  | "season3"
  | "season4"
  | "season5"
  | "season6";

const SCENE_BANNERS: Record<SceneBannerId, { src: string; alt: string }> = {
  "mostrador-inicio": {
    src: mostradorInicioImg,
    alt: "Mostrador de Última Gota por la mañana: Sam y Alba miran el móvil mientras Mara y Lara hablan tras la barra.",
  },
  "alba-mostrador": {
    src: albaMostradorImg,
    alt: "Alba enseña el pedido en el móvil a Vera en el mostrador.",
  },
  "revision-precio": {
    src: revisionPrecioImg,
    alt: "Sam, Nico, Vera y Lara revisan juntos el precio de la pera frente al ordenador del mostrador.",
  },
  "almacen-revision": {
    src: almacenRevisionImg,
    alt: "Sam y Nico examinan la impresora de etiquetas y el lector de códigos en el almacén.",
  },
  "obrador-equipo": {
    src: obradorEquipoImg,
    alt: "Nico trabaja en el ordenador del obrador mientras Irene observa junto a la mesa central.",
  },
  "gestoria-revision": {
    src: gestoriaRevisionImg,
    alt: "Doña Carmen revisa su libreta mientras Lara inspecciona los equipos en red de la gestoría.",
  },
};

const WALL_SHORT_LABEL: Record<string, string> = {
  "mapa-red-t2": "Mapa a boli",
  "norma-mara-t3": "Regla de Mara",
  "hoja-cuatro-lineas-t4": "4 líneas + pósit",
  "segunda-calle-t5": "Segunda calle",
  "frase-irene-t6": "Primero mira...",
  "parte-copias-sam-t6": "Parte plastificado",
  "ultima-hoja-lara-t6": "Lo que se prueba",
};

export default function ShopPreview({
  campaignKey,
  onOpenDestination,
  onSaveAlias,
}: {
  campaignKey: string;
  onOpenDestination: (view: NavDestination, chapter?: number) => void;
  onSaveAlias?: (alias: string) => Promise<boolean>;
}) {
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const seasonsDialogRef = useRef<HTMLDialogElement>(null);
  const backpackDialogRef = useRef<HTMLDialogElement>(null);

  const [worldData, setWorldData] = useState<WorldStateResponse | null>(null);
  const [loadError, setLoadError] = useState("");
  const [dialogue, setDialogue] = useState<DialogueSession | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [branchReply, setBranchReply] = useState<DialogueBeat | null>(null);
  const [dockOpen, setDockOpen] = useState(false);
  const [momentIndex, setMomentIndex] = useState(0);
  const [openWallMemoryId, setOpenWallMemoryId] = useState<string | null>(null);
  const [aliasInput, setAliasInput] = useState("");
  const [aliasBusy, setAliasBusy] = useState(false);
  const [aliasSaved, setAliasSaved] = useState(false);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [apprenticePortraitUrl, setApprenticePortraitUrl] = useState(
    () => getOriginalApprenticePortrait(),
  );

  const worldRef = useRef<WorldStateResponse | null>(null);
  worldRef.current = worldData;
  const destinationRef = useRef(onOpenDestination);
  destinationRef.current = onOpenDestination;

  const currentVariant = worldData?.world.styleVariant;
  useEffect(() => {
    if (!currentVariant) return;
    let alive = true;
    void loadApprenticePortrait(currentVariant).then((url) => {
      if (alive) setApprenticePortraitUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [currentVariant]);

  useEffect(() => {
    return () => {
      shopAudio.stopRadio();
    };
  }, []);

  const persistWorld = useCallback(async (patch: Record<string, unknown>) => {
    try {
      const updated = await api<WorldStateResponse>("/api/world", patch);
      setWorldData(updated);
      shopAudio.setMuted(updated.world.muted);
      if (updated.world.muted) setRadioPlaying(false);
      return updated;
    } catch (e) {
      setLoadError((e as Error).message);
      return null;
    }
  }, []);

  const openInteraction = useCallback(
    (id: InteractableId) => {
      const current = worldRef.current;
      if (!current) return;
      const session = buildDialogue(id, current.summary, current.world);
      setDialogue(session);
      setBeatIndex(0);
      setBranchReply(null);
      setOpenWallMemoryId(null);
      if (session.seenKey && !current.world.seenEvents.includes(session.seenKey)) {
        void persistWorld({ markSeen: session.seenKey });
      }
    },
    [persistWorld],
  );

  useEffect(() => {
    let active = true;
    setLoadError("");
    void api<WorldStateResponse>("/api/world")
      .then((res) => {
        if (!active) return;
        setWorldData(res);
        shopAudio.setMuted(res.world.muted);
        setTimeout(() => {
          if (active) preloadRoomImages();
        }, 120);

        const lastNum = res.summary.t1.lastCompleted?.number;
        const ackKey = lastNum ? `ack-t1-${lastNum}` : "";
        const shouldAutoGreet =
          !res.world.seenEvents.includes("intro-lara-1") ||
          (ackKey !== "" && !res.world.seenEvents.includes(ackKey));
        if (shouldAutoGreet && res.world.room === "tienda") {
          const autoSession = buildDialogue("lara", res.summary, res.world);
          setDialogue(autoSession);
          setBeatIndex(0);
          setBranchReply(null);
          setOpenWallMemoryId(null);
          if (ackKey) {
            void persistWorld({ markSeen: ackKey });
          } else if (autoSession.seenKey) {
            void persistWorld({ markSeen: autoSession.seenKey });
          }
        }
      })
      .catch((e) => {
        if (active) setLoadError((e as Error).message);
      });
    return () => {
      active = false;
    };
  }, [campaignKey, persistWorld]);

  useEffect(() => {
    const onFocus = () => {
      void api<WorldStateResponse>("/api/world")
        .then((res) => {
          setWorldData(res);
        })
        .catch(() => {});
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  useEffect(() => {
    const previous = window.render_game_to_text;
    window.render_game_to_text = () => {
      const current = worldRef.current;
      const summary = current?.summary;
      const room = current?.world.room ?? "tienda";
      const entities = summary ? entitiesForRoom(room, summary).map((e) => e.id) : [];
      return JSON.stringify({
        mode: "shop-scenes",
        room,
        variant: current?.world.styleVariant ?? "verde",
        entitiesPresent: entities,
        wallCount: summary?.milestones.wallItems.length ?? 0,
        dialogueOpen: dialogue !== null,
        dialogueSpeaker: dialogue ? (branchReply?.speaker ?? dialogue.beats[beatIndex]?.speaker) : null,
        dialogueTitle: dialogue?.title ?? null,
        t1Active: summary?.t1.active ?? 1,
        t1Completed: summary?.t1.completed ?? 0,
        pricePatched: summary?.milestones.pricePatched ?? false,
        totalCompleted: summary?.totalCompleted ?? 0,
        totalMissions: summary?.totalMissions ?? 117,
      });
    };
    return () => {
      window.render_game_to_text = previous;
    };
  }, [dialogue, beatIndex, branchReply]);

  useEffect(() => {
    if (!dialogue) return;
    const onKey = (e: KeyboardEvent) => {
      if (seasonsDialogRef.current?.open || backpackDialogRef.current?.open) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setDialogue(null);
        setBranchReply(null);
        stageWrapRef.current?.focus();
        return;
      }
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (
        (e.key === " " || e.key === "Enter") &&
        activeTag !== "button" &&
        activeTag !== "a" &&
        activeTag !== "input" &&
        !branchReply &&
        beatIndex < dialogue.beats.length - 1
      ) {
        e.preventDefault();
        shopAudio.playDialogueAdvance();
        setBeatIndex((i) => Math.min(dialogue.beats.length - 1, i + 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogue, beatIndex, branchReply]);

  const dialogueOpen = dialogue !== null;
  useEffect(() => {
    if (!dialogueOpen) return;
    const frame = requestAnimationFrame(() => {
      const wrap = stageWrapRef.current;
      if (!wrap) return;
      const box = wrap.getBoundingClientRect();
      if (box.top >= 0 && box.bottom <= window.innerHeight) return;
      wrap.scrollIntoView({
        block: box.height > window.innerHeight ? "end" : "nearest",
        behavior: "smooth",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [dialogueOpen]);

  const jumpRoom = useCallback(
    (room: WorldRoomId) => {
      setDialogue(null);
      setBranchReply(null);
      shopAudio.playDoor();
      void persistWorld({ room });
    },
    [persistWorld],
  );

  // Atajos directos 1-6 para cambiar de estancia ilustrada cuando no hay diálogos o campos activos
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (seasonsDialogRef.current?.open || backpackDialogRef.current?.open || dialogueOpen) return;
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag && ["input", "select", "textarea"].includes(activeTag)) return;
      if (e.key >= "1" && e.key <= "6") {
        const room = ROOM_ORDER[Number(e.key) - 1];
        if (room) {
          e.preventDefault();
          jumpRoom(room);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogueOpen, jumpRoom]);

  function triggerDialogueAction(action: DialogueAction) {
    if (action.kind === "open-mission") {
      shopAudio.playMissionLaunch();
      destinationRef.current(action.view, action.chapter);
      return;
    }
    if (action.kind === "open-view") {
      shopAudio.playInteract();
      destinationRef.current(action.view);
      return;
    }
    if (action.kind === "open-seasons") {
      setDialogue(null);
      seasonsDialogRef.current?.showModal();
      return;
    }
    if (action.kind === "change-room") {
      jumpRoom(action.room);
      return;
    }
    if (action.kind === "toggle-radio" && worldData) {
      if (worldData.world.muted) {
        void persistWorld({ muted: false }).then((res) => {
          if (res) {
            shopAudio.setMuted(false);
            setRadioPlaying(shopAudio.toggleRadio());
            setDialogue(buildDialogue("radio", res.summary, res.world));
          }
        });
      } else {
        setRadioPlaying(shopAudio.toggleRadio());
      }
      return;
    }
    if (action.kind === "toggle-sound" && worldData) {
      const nextMuted = !worldData.world.muted;
      void persistWorld({ muted: nextMuted }).then((res) => {
        if (res && !nextMuted) shopAudio.playInteract();
        if (res) {
          setDialogue(buildDialogue("radio", res.summary, res.world));
        }
      });
      return;
    }
    if (action.kind === "cycle-variant") {
      void persistWorld({ styleVariant: action.nextVariant }).then((res) => {
        if (res) {
          shopAudio.playInteract();
          setDialogue(buildDialogue("perchero", res.summary, res.world));
        }
      });
    }
  }

  function activateEntity(item: RoomEntityDef) {
    if (item.doorTo) {
      jumpRoom(item.doorTo);
      return;
    }
    shopAudio.playInteract();
    openInteraction(item.id);
  }

  if (loadError && !worldData) {
    return (
      <section className="shop-preview">
        <div role="alert" className="toast error">
          {loadError}
        </div>
        <div className="shop-actions">
          <button type="button" onClick={() => onOpenDestination("case")}>
            Abrir buzón de expedientes
          </button>
        </div>
      </section>
    );
  }

  if (!worldData) {
    return (
      <section className="shop-preview">
        <p className="shop-eyebrow">ÚLTIMA GOTA · EL BARRIO</p>
        <h1>Preparando el barrio…</h1>
        <p>Cargando el estado de tu partida.</p>
      </section>
    );
  }

  const { world, summary } = worldData;
  const roomMeta = ROOMS[world.room];
  const roomEntities = entitiesForRoom(world.room, summary);
  const activeBeat = branchReply ?? dialogue?.beats[beatIndex];
  const recommendedSeason =
    summary.seasons.find((s) => s.recommended) ?? summary.seasons[0];
  const currentBannerText =
    !summary.t1.finished && summary.t1.current
      ? `Expediente ${String(summary.t1.current.number).padStart(2, "0")}: ${summary.t1.current.title} (${summary.t1.current.sender})`
      : `Temporada ${recommendedSeason.number}: ${recommendedSeason.title} · nivel ${Math.min(recommendedSeason.active, recommendedSeason.total)}/${recommendedSeason.total}`;

  const activePortrait = activeBeat
    ? portraitForSpeaker(activeBeat.speaker, summary.alias, apprenticePortraitUrl)
    : null;
  const activeBanner =
    dialogue?.sceneBanner && !branchReply && beatIndex === 0
      ? SCENE_BANNERS[dialogue.sceneBanner]
      : null;

  const artifacts = summary.milestones.earnedArtifacts ?? [];
  const bagCount = artifacts.length + summary.milestones.wallItems.length;

  const isCh1 = !summary.t1.finished && summary.t1.current?.number === 1;
  const resumeSpeaker =
    !summary.t1.finished && summary.t1.current
      ? summary.t1.current.sender
      : recommendedSeason.number === 2
        ? "Nico"
        : recommendedSeason.number === 6
          ? "Irene"
          : "Lara";
  const resumePortrait = portraitForSpeaker(
    resumeSpeaker,
    summary.alias,
    apprenticePortraitUrl,
  );
  const resumeKicker = isCh1
    ? summary.t1.current?.hasRun
      ? "RETOMAR EL HILO · TIENDA ABIERTA"
      : "PRIMER ENCARGO · MOSTRADOR"
    : !summary.t1.finished && summary.t1.current
      ? summary.t1.current.hasRun
        ? "RETOMAR EL HILO · TIENDA ABIERTA"
        : `EXPEDIENTE ${String(summary.t1.current.number).padStart(2, "0")}`
      : "RETOMAR EL HILO";
  const resumeHeadline = isCh1
    ? summary.t1.current?.hasRun
      ? "Sam necesita la ficha de pera. Dejaste la tienda abierta."
      : "Ayuda a Sam a encontrar la ficha correcta"
    : !summary.t1.finished && summary.t1.current
      ? summary.t1.current.hasRun
        ? `${summary.t1.current.sender}: dejaste la tienda abierta en «${summary.t1.current.title}».`
        : `${summary.t1.current.sender} · ${summary.t1.current.title}`
      : `Temporada ${recommendedSeason.number}: ${recommendedSeason.title}${recommendedSeason.currentTitle ? ` · ${recommendedSeason.currentTitle}` : ""}`;

  const canTalkToSamFirst =
    isCh1 &&
    !summary.t1.current?.hasRun &&
    !world.seenEvents.includes("talked-sam-1") &&
    dialogue === null;
  const primaryLabel = canTalkToSamFirst
    ? "Hablar con Sam"
    : isCh1
      ? summary.t1.current?.hasRun
        ? "Continuar en el expediente 01"
        : "Abrir expediente 01"
      : !summary.t1.finished && summary.t1.current
        ? `Continuar expediente ${String(summary.t1.current.number).padStart(2, "0")}`
        : `Continuar en T${recommendedSeason.number}`;

  const questNpcKey =
    !summary.t1.finished && summary.t1.current
      ? summary.t1.current.sender.toLowerCase()
      : recommendedSeason.number === 2
        ? "nico"
        : recommendedSeason.number === 3
          ? "tere"
          : recommendedSeason.number === 5
            ? "carmen"
            : recommendedSeason.number === 6
              ? "irene"
              : "lara";

  function handlePrimaryResume() {
    if (canTalkToSamFirst) {
      shopAudio.playInteract();
      const samSession = buildDialogue("sam", summary, world);
      setDialogue(samSession);
      setBeatIndex(0);
      setBranchReply(null);
      setOpenWallMemoryId(null);
      void persistWorld({ markSeen: "talked-sam-1" });
      return;
    }
    if (!summary.t1.finished && summary.t1.current) {
      shopAudio.playMissionLaunch();
      onOpenDestination("case", summary.t1.current.number);
      return;
    }
    shopAudio.playMissionLaunch();
    onOpenDestination(recommendedSeason.view);
  }

  function handleReplayConversation() {
    shopAudio.playInteract();
    if (!summary.t1.finished && summary.t1.current) {
      openInteraction(summary.t1.current.number === 1 ? "sam" : "lara");
      return;
    }
    openInteraction("lara");
  }

  function handleSliceOfLife() {
    shopAudio.playInteract();
    const next = momentIndex + 1;
    setMomentIndex(next);
    setDialogue(buildSliceOfLifeDialogue(momentIndex));
    setBeatIndex(0);
    setBranchReply(null);
    setOpenWallMemoryId(null);
  }

  async function handleSaveOptionalAlias(e: React.FormEvent) {
    e.preventDefault();
    const clean = aliasInput.trim();
    if (!clean || !onSaveAlias) return;
    setAliasBusy(true);
    try {
      const ok = await onSaveAlias(clean);
      if (ok) {
        setAliasSaved(true);
        setAliasInput("");
        const updated = await api<WorldStateResponse>("/api/world");
        setWorldData(updated);
      }
    } finally {
      setAliasBusy(false);
    }
  }

  return (
    <section className="shop-preview">
      <div className="shop-header">
        <div className="shop-header-identity">
          <button
            type="button"
            className="shop-avatar-btn"
            aria-label={`${variantLabel(world.styleVariant)}: cambiar de delantal`}
            title="Cambiar de delantal"
            onClick={() => openInteraction("perchero")}
          >
            <img
              src={apprenticePortraitUrl}
              alt=""
              className="shop-avatar-img"
              width={48}
              height={48}
            />
            <span className="shop-avatar-tag">{variantLabel(world.styleVariant)}</span>
          </button>
          <div>
            <h1>{roomMeta.title}</h1>
            <p className="shop-mission-banner">
              <span className="shop-progress-count">
                {summary.totalCompleted} de {summary.totalMissions} misiones
              </span>
              <span className="shop-progress-current"> · {currentBannerText}</span>
            </p>
          </div>
        </div>
        <div className="shop-toolbar" role="toolbar" aria-label="Atajos del barrio">
          <button
            type="button"
            className="shop-btn-subtle"
            onClick={() => backpackDialogRef.current?.showModal()}
          >
            Mochila ({bagCount})
          </button>
          <button
            type="button"
            className="shop-btn-subtle"
            onClick={() => seasonsDialogRef.current?.showModal()}
          >
            Temporadas (1–6)
          </button>
        </div>
      </div>

      <div className="shop-resume-bar" role="region" aria-label="Siguiente paso recomendado">
        <div className="shop-resume-lead">
          {resumePortrait && (
            <img
              src={resumePortrait.src}
              alt=""
              className="shop-resume-portrait"
              width={52}
              height={52}
            />
          )}
          <div>
            <p className="shop-resume-kicker">{resumeKicker}</p>
            <p className="shop-resume-text">{resumeHeadline}</p>
          </div>
        </div>
        <div className="shop-resume-actions">
          <button
            type="button"
            className="shop-btn-primary"
            onClick={handlePrimaryResume}
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            className="shop-btn-subtle"
            onClick={handleReplayConversation}
          >
            Releer la conversación
          </button>
          <button
            type="button"
            className="shop-btn-subtle"
            onClick={handleSliceOfLife}
          >
            Momento en la tienda
          </button>
        </div>
      </div>

      <nav className="shop-rooms" aria-label="Estancias del barrio">
        {ROOM_ORDER.map((rId, idx) => {
          const meta = ROOMS[rId];
          const isCurrent = world.room === rId;
          return (
            <button
              key={rId}
              type="button"
              className="shop-room-btn"
              aria-current={isCurrent ? "location" : undefined}
              onClick={() => jumpRoom(rId)}
            >
              <span className="room-num">{idx + 1}</span>
              <span>{meta.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {loadError && (
        <div role="alert" className="toast error">
          {loadError}
        </div>
      )}

      <div
        ref={stageWrapRef}
        tabIndex={0}
        role="region"
        aria-label={`${roomMeta.title}. ${roomMeta.subtitle}`}
        className={"shop-stage-wrap" + (dialogue ? " has-overlay" : "")}
      >
        <div className="shop-scene-stage">
          <img
            src={roomMeta.image}
            alt={roomMeta.imageAlt}
            className="shop-scene-img"
            width={1000}
            height={563}
          />

          {world.room === "tienda" && (
            <span
              className={"shop-scene-tag " + (summary.milestones.pricePatched ? "ok" : "warn")}
              style={{ left: "76%", top: "67%" }}
              aria-hidden="true"
            >
              {summary.milestones.pricePatched ? "Pera 2,10 € ✓" : "Pera 2,40 € ?"}
            </span>
          )}

          {world.room === "almacen" && (
            <span
              className={"shop-scene-tag " + (summary.milestones.t6ScannerFixed ? "ok" : "warn")}
              style={{ left: "65%", top: "33%" }}
              aria-hidden="true"
            >
              {summary.milestones.t6ScannerFixed ? "Cable sano ✓" : "Ruido de cable"}
            </span>
          )}

          {world.room === "obrador" && (
            <button
              type="button"
              className="shop-wall-board"
              onClick={() => {
                shopAudio.playPaperPin();
                openInteraction("pared-obrador");
              }}
            >
              <span className="shop-wall-title">
                Pared del obrador · {summary.milestones.wallItems.length}/7
              </span>
              {summary.milestones.wallItems.length === 0 ? (
                <span className="shop-wall-empty">
                  Se irá llenando según lo que demuestres
                </span>
              ) : (
                <span className="shop-wall-grid">
                  {summary.milestones.wallItems.map((item) => (
                    <span key={item.id} className="shop-wall-note">
                      <strong>T{item.season} · {item.author}</strong>
                      <small>{WALL_SHORT_LABEL[item.id] ?? item.title}</small>
                    </span>
                  ))}
                </span>
              )}
            </button>
          )}

          <div className="shop-hotspots" aria-label={`Elementos interactivos en ${roomMeta.shortLabel}`}>
            {roomEntities.map((item) => {
              if (world.room === "obrador" && item.id === "pared-obrador") {
                return null;
              }
              if (item.kind === "npc" && item.npcKey) {
                const isQuest = item.npcKey === questNpcKey;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={"shop-hotspot hotspot-npc" + (isQuest ? " is-quest" : "")}
                    style={{ left: `${item.xPct}%`, top: `${item.yPct}%` }}
                    aria-label={`${item.label} · ${item.shortPrompt}`}
                    onClick={() => activateEntity(item)}
                  >
                    <span className="hotspot-avatar-wrap" aria-hidden="true">
                      <img
                        src={npcPortraitUrl(item.npcKey)}
                        alt=""
                        className="hotspot-avatar"
                        width={42}
                        height={42}
                      />
                      {isQuest && <span className="hotspot-quest-dot">!</span>}
                    </span>
                    <span className="hotspot-label">{item.label}</span>
                  </button>
                );
              }
              if (item.kind === "door") {
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="shop-hotspot hotspot-door"
                    style={{ left: `${item.xPct}%`, top: `${item.yPct}%` }}
                    aria-label={`${item.label} · ${item.shortPrompt}`}
                    onClick={() => activateEntity(item)}
                  >
                    <span className="hotspot-door-arrow" aria-hidden="true">→</span>
                    <span className="hotspot-label">{item.label}</span>
                  </button>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  className="shop-hotspot hotspot-object"
                  style={{ left: `${item.xPct}%`, top: `${item.yPct}%` }}
                  aria-label={`${item.label} · ${item.shortPrompt}`}
                  onClick={() => activateEntity(item)}
                >
                  <span className="hotspot-pin" aria-hidden="true">●</span>
                  <span className="hotspot-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {dialogue && activeBeat && (
          <section
            className="shop-dialogue"
            aria-live="polite"
            aria-label={dialogue.title}
          >
            {activeBanner && (
              <img
                src={activeBanner.src}
                alt={activeBanner.alt}
                className="scene-banner"
              />
            )}
            <div className="shop-dialogue-body">
              {activePortrait && (
                <div className="shop-dialogue-portrait-wrap" aria-hidden="true">
                  <img
                    key={activePortrait.src}
                    src={activePortrait.src}
                    alt=""
                    className="shop-dialogue-portrait"
                    width={84}
                    height={84}
                  />
                </div>
              )}
              <div className="shop-dialogue-content">
                <div className="shop-dialogue-head">
                  <div>
                    <span className="shop-speaker">{activeBeat.speaker}</span>
                    <span className="shop-role"> · {activeBeat.role}</span>
                  </div>
                  <span className="shop-badge">{dialogue.badge}</span>
                </div>
                <p className="shop-dialogue-text">{activeBeat.text}</p>
                {dialogue.confusionCard && !branchReply && beatIndex >= 1 && (
                  <div className="ch1-confusion-card" aria-label="Lo que abre el enlace ahora frente a lo que espera Sam">
                    <div className="conf-box">
                      <small>Lo que busca Sam</small>
                      <strong>{dialogue.confusionCard.expectedTitle}</strong>
                      <span>{dialogue.confusionCard.expectedNote}</span>
                    </div>
                    <span className="conf-arrow" aria-hidden="true">→</span>
                    <div className="conf-box wrong">
                      <small>Lo que abre {dialogue.confusionCard.actualUrl}</small>
                      <strong>{dialogue.confusionCard.actualTitle}</strong>
                      <span>Por eso la clienta ve otro zumo.</span>
                    </div>
                  </div>
                )}
                {dialogue.wallMemories?.[beatIndex]?.memoryScene?.length && !branchReply && (
                  <div className="shop-wall-memories">
                    <div className="shop-wall-chip-row">
                      <button
                        type="button"
                        className="shop-btn-secondary"
                        onClick={() => {
                          const targetId = dialogue.wallMemories![beatIndex].id;
                          setOpenWallMemoryId((cur) => (cur === targetId ? null : targetId));
                        }}
                      >
                        {openWallMemoryId === dialogue.wallMemories[beatIndex].id
                          ? "Cerrar recuerdo"
                          : "Recordar esa escena"}
                      </button>
                    </div>
                    {openWallMemoryId === dialogue.wallMemories[beatIndex].id && (
                      <div className="shop-wall-flashback">
                        {dialogue.wallMemories[beatIndex].memoryScene!.map((line, i) => {
                          const p = portraitForSpeaker(
                            line.speaker,
                            summary.alias,
                            apprenticePortraitUrl,
                          );
                          return (
                            <div className="shop-wall-flashback-line" key={i}>
                              <img src={p.src} alt="" width={34} height={34} />
                              <p>
                                <strong>{line.speaker}:</strong> {line.text}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
                {dialogue.inspection && !branchReply && beatIndex === 0 && (
                  <div className="shop-inspection">
                    <strong>{dialogue.inspection.title}</strong>
                    <ul>
                      {dialogue.inspection.rows.map((row) => (
                        <li key={row.label} className={"tone-" + (row.tone ?? "note")}>
                          <span>{row.label}:</span> <strong>{row.value}</strong>
                        </li>
                      ))}
                    </ul>
                    {dialogue.inspection.note && <small>{dialogue.inspection.note}</small>}
                  </div>
                )}
              </div>
            </div>

            <div className="shop-dialogue-controls">
              {activeBeat.action && (
                <button
                  type="button"
                  className="shop-btn-primary"
                  onClick={() => triggerDialogueAction(activeBeat.action!)}
                >
                  {activeBeat.action.label}
                </button>
              )}
              {!branchReply && beatIndex > 0 && (
                <button
                  type="button"
                  className="shop-btn-secondary"
                  onClick={() => {
                    shopAudio.playDialogueAdvance();
                    setBeatIndex((i) => Math.max(0, i - 1));
                  }}
                >
                  Anterior
                </button>
              )}
              {!branchReply && beatIndex < dialogue.beats.length - 1 && (
                <button
                  type="button"
                  className="shop-btn-secondary"
                  onClick={() => {
                    shopAudio.playDialogueAdvance();
                    setBeatIndex((i) => Math.min(dialogue.beats.length - 1, i + 1));
                  }}
                >
                  Siguiente ({beatIndex + 1}/{dialogue.beats.length})
                </button>
              )}
              {!branchReply &&
                beatIndex === 0 &&
                dialogue.beats.length > 1 &&
                dialogue.id === "lara" && (
                  <button
                    type="button"
                    className="shop-btn-subtle"
                    onClick={() => {
                      shopAudio.playDialogueAdvance();
                      setBeatIndex(dialogue.beats.length - 1);
                    }}
                  >
                    Saltar al recado
                  </button>
                )}
              {dialogue.branchQuestion && !branchReply && (
                <button
                  type="button"
                  className="shop-btn-subtle"
                  onClick={() => {
                    shopAudio.playDialogueAdvance();
                    setBranchReply(dialogue.branchQuestion!.reply);
                  }}
                >
                  {dialogue.branchQuestion.label}
                </button>
              )}
              {branchReply && (
                <button
                  type="button"
                  className="shop-btn-secondary"
                  onClick={() => setBranchReply(null)}
                >
                  Volver a la conversación
                </button>
              )}
              <button
                type="button"
                className="shop-btn-subtle"
                onClick={() => {
                  setDialogue(null);
                  setBranchReply(null);
                  stageWrapRef.current?.focus();
                }}
              >
                Cerrar (Esc)
              </button>
            </div>
          </section>
        )}
      </div>

      {isCh1 && !summary.t1.current?.hasRun && world.room === "tienda" && (
        <div className="shop-morning-tour" role="region" aria-label="Presentaciones de tu primer día">
          <span className="shop-morning-label">Tu primer turno (opcional):</span>
          {(
            [
              ["mara", "Mara (dueña)", "met-mara"],
              ["vera", "Vera (recados)", "met-vera"],
              ["estanteria-precios", "Estante (precios)", "met-estante"],
              ["ordenador", "Ordenador (práctica)", "met-ordenador"],
            ] as const
          ).map(([id, label, seenKey]) => {
            const met = world.seenEvents.includes(seenKey);
            return (
              <button
                key={id}
                type="button"
                className={"shop-tour-chip" + (met ? " met" : "")}
                onClick={() => {
                  shopAudio.playInteract();
                  openInteraction(id);
                }}
              >
                {met ? "✓ " : ""}{label}
              </button>
            );
          })}
        </div>
      )}

      <div className="shop-status-strip">
        <div className="shop-hint-row">
          <p className="shop-hint" role="status" aria-live="polite">
            {dialogue
              ? "Conversación abierta. Intro o Espacio avanzan; Esc la cierra."
              : `${roomMeta.subtitle} Pulsa cualquier persona, objeto o puerta en la escena (atajos 1–6).`}
          </p>
        </div>
        <div className="shop-status-actions">
          <button
            type="button"
            className="shop-btn-subtle"
            aria-pressed={!world.muted}
            onClick={() => {
              const nextMuted = !world.muted;
              void persistWorld({ muted: nextMuted }).then((res) => {
                if (res && !nextMuted) shopAudio.playInteract();
              });
            }}
          >
            Sonido: {world.muted ? "Silenciado" : radioPlaying ? "Radio" : "Suave"}
          </button>
          <button
            type="button"
            className="shop-btn-subtle"
            aria-expanded={dockOpen}
            onClick={() => setDockOpen((v) => !v)}
          >
            {dockOpen ? "Ocultar lista de sala" : `Accesos de sala (${roomEntities.length})`}
          </button>
        </div>
      </div>

      {dockOpen && (
        <div className="shop-dock" role="group" aria-label={`Personas y objetos en ${roomMeta.shortLabel}`}>
          <div className="shop-dock-main">
            {roomEntities
              .filter((item) => item.kind !== "door")
              .map((item) => {
                const kindTag =
                  item.kind === "npc"
                    ? "Personaje"
                    : item.id === "pared-obrador"
                      ? "Pared"
                      : item.id === "libreta"
                        ? "Cuaderno"
                        : "Lugar";
                const extra =
                  item.id === "perchero"
                    ? ` · ${variantLabel(world.styleVariant)}`
                    : item.id === "pared-obrador"
                      ? ` · ${summary.milestones.wallItems.length}/7`
                      : "";
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="shop-dock-btn"
                    onClick={() => activateEntity(item)}
                  >
                    <span className="dock-kind">{kindTag}</span>
                    <span>
                      {item.label}
                      {extra}
                    </span>
                  </button>
                );
              })}
          </div>
          {roomEntities.some((item) => item.kind === "door") && (
            <div className="shop-dock-exits">
              <span className="dock-group-label">Salidas</span>
              {roomEntities
                .filter((item) => item.kind === "door")
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="shop-dock-exit"
                    onClick={() => activateEntity(item)}
                  >
                    <span aria-hidden="true">→</span>
                    <span>{item.label}</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}

      <dialog
        ref={backpackDialogRef}
        className="shop-dialog"
        aria-labelledby="shop-backpack-title"
      >
        <div className="shop-dialog-head">
          <h2 id="shop-backpack-title">Mochila del aprendiz ({summary.alias})</h2>
          <form method="dialog">
            <button type="submit" className="shop-btn-secondary" autoFocus>
              Cerrar
            </button>
          </form>
        </div>
        <p>
          Lo que has reunido investigando en el barrio: objetos de mostrador, hojas colgadas en la pared del obrador y apuntes del cuaderno.
        </p>
        <h3>Objetos del mostrador · T1 ({artifacts.length}/20)</h3>
        {artifacts.length === 0 ? (
          <p className="shop-empty-bag">
            Todavía no hay objetos en tu mochila. Cada expediente resuelto en el ordenador guarda aquí un objeto real de la tienda.
          </p>
        ) : (
          <ul className="shop-bag-grid">
            {artifacts.map((item) => (
              <li key={item.id} className="shop-bag-card">
                <span className="shop-bag-code">EXP. {String(item.chapter).padStart(2, "0")}</span>
                <strong>{item.artifact}</strong>
                <small>{item.title}</small>
              </li>
            ))}
          </ul>
        )}
        <h3>Pared del obrador · T2–T6 ({summary.milestones.wallItems.length}/7)</h3>
        <ul className="shop-bag-grid">
          {summary.milestones.wallItems.map((w) => (
            <li key={w.id} className="shop-bag-card wall">
              <span className="shop-bag-code">T{w.season} · {w.author}</span>
              <strong>{w.title}</strong>
              <small>{w.caption}</small>
            </li>
          ))}
          {Array.from({ length: Math.max(0, 7 - summary.milestones.wallItems.length) }, (_, idx) => (
            <li key={"empty-" + idx} className="shop-bag-card locked">
              <span className="shop-bag-code">Hito pendiente</span>
              <strong>Espacio libre en la pared</strong>
              <small>Se colgará al demostrar avances en T2–T6.</small>
            </li>
          ))}
        </ul>
        <div className="shop-dialog-utilities">
          <button
            type="button"
            className="shop-btn-primary"
            onClick={() => {
              backpackDialogRef.current?.close();
              onOpenDestination("notebook");
            }}
          >
            Abrir cuaderno completo ({summary.milestones.totalNotes})
          </button>
          <button
            type="button"
            className="shop-btn-secondary"
            onClick={() => {
              backpackDialogRef.current?.close();
              jumpRoom("obrador");
            }}
          >
            Ir al obrador
          </button>
        </div>
        {onSaveAlias && (
          <form className="shop-alias-form" onSubmit={(e) => void handleSaveOptionalAlias(e)}>
            <label>
              ¿Cómo prefieres que te llamen en la tienda?
              <input
                name="alias"
                maxLength={40}
                autoComplete="off"
                value={aliasInput}
                onChange={(e) => {
                  setAliasSaved(false);
                  setAliasInput(e.target.value);
                }}
                placeholder={summary.alias || "Aprendiz"}
              />
            </label>
            <button type="submit" className="shop-btn-secondary" disabled={aliasBusy || !aliasInput.trim()}>
              Guardar apodo
            </button>
            {aliasSaved && <span role="status" className="muted">Guardado.</span>}
          </form>
        )}
      </dialog>

      <dialog
        ref={seasonsDialogRef}
        className="shop-dialog"
        aria-labelledby="shop-seasons-title"
      >
        <div className="shop-dialog-head">
          <h2 id="shop-seasons-title">Todas las temporadas (117 misiones)</h2>
          <form method="dialog">
            <button type="submit" className="shop-btn-secondary" autoFocus>
              Cerrar
            </button>
          </form>
        </div>
        <p>
          Puedes moverte por las estancias del barrio o abrir cualquier temporada directamente cuando quieras. Tu progreso real queda guardado en la misma partida ({summary.alias}) · Pared del obrador: {summary.milestones.wallItems.length}/7 elementos.
        </p>
        <ul className="shop-seasons-list">
          {summary.seasons.map((s) => (
            <li key={s.number} className={s.recommended ? "recommended" : ""}>
              <div>
                <strong>
                  Temporada {s.number} · {s.title}
                </strong>
                <p>
                  {s.completed}/{s.total} completadas
                  {s.currentTitle ? ` · Siguiente: ${s.currentTitle}` : " · Temporada completa"}
                  {s.recommended ? " · Recomendada ahora" : ""}
                </p>
              </div>
              <button
                type="button"
                className="shop-btn-primary"
                onClick={() => {
                  seasonsDialogRef.current?.close();
                  onOpenDestination(
                    s.view,
                    s.number === 1 ? Math.min(s.active, 20) : undefined,
                  );
                }}
              >
                Abrir T{s.number}
              </button>
            </li>
          ))}
        </ul>
        <div className="shop-dialog-utilities">
          <button
            type="button"
            className="shop-btn-secondary"
            onClick={() => {
              seasonsDialogRef.current?.close();
              jumpRoom("obrador");
            }}
          >
            Ver pared del obrador ({summary.milestones.wallItems.length}/7)
          </button>
          <button
            type="button"
            className="shop-btn-secondary"
            onClick={() => {
              seasonsDialogRef.current?.close();
              onOpenDestination("notebook");
            }}
          >
            Cuaderno ({summary.milestones.totalNotes})
          </button>
          <button
            type="button"
            className="shop-btn-secondary"
            onClick={() => {
              seasonsDialogRef.current?.close();
              onOpenDestination("glossary");
            }}
          >
            Glosario
          </button>
          <button
            type="button"
            className="shop-btn-secondary"
            onClick={() => {
              seasonsDialogRef.current?.close();
              onOpenDestination("recovery");
            }}
          >
            Guardar y exportar
          </button>
        </div>
      </dialog>
    </section>
  );
}
