/** Tipos compartidos y catálogos locales usados por el laboratorio de la Temporada 5. */

export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export type CuriosityId = "libreta" | "recibo" | "perdon" | "cafe" | "nota";

export interface Tunnel {
  id: string;
  localPort: number;
  targetHost: string;
  targetPort: number;
  via: string;
  user: string;
}

export type SubnetRole = "tienda" | "gestoria";
export type DeviceRole = "carmen-pc" | "facturas" | "copias" | "multifuncion";
export type ServiceKind = "smb" | "http" | "ssh" | "impresora";
export type LeadKey = "impresora" | "cuenta" | "puerto";
export type TriageVerdict = "util" | "descartado";
export type ScopeStep = "list-dirs" | "read-control" | "read-neighbor" | "copy-all" | "leave-note" | "exit";
export type SourceKey = "web" | "soporte" | "mercurio" | "ruta";
export type ClockSourceKey = SourceKey | "whatsapp";
export type TzKind = "UTC" | "LOCAL";
export type ThreadKey = "hilo-sesion" | "hilo-logistica" | "hilo-mercurio" | "comprobacion-alba" | "descarga-previa";
export type ClaimVerdict = "verdad" | "parcial" | "falso" | "no-demostrado";
export type DaniNoteKind = "coincidencia-sin-explicar" | "culpable" | "irrelevante";
export type ConclusionBucket = "probado" | "probable" | "no-se-sabe";
export type MeasureKind = "contiene" | "corrige";
export type MeasureOwner = "mara" | "nico";

export type VerifyPayload =
  | { kind: "map-interfaces"; assignments: Record<string, SubnetRole> }
  | { kind: "confirm-hosts"; ips: string[] }
  | { kind: "map-services"; entries: Record<string, { role: DeviceRole; service: ServiceKind }> }
  | { kind: "triage"; items: Record<LeadKey, { verdict: TriageVerdict; check: string }> }
  | { kind: "scope-action"; step: ScopeStep }
  | { kind: "board-provenance"; entries: Record<SourceKey, { source: string; author: string }> }
  | { kind: "board-clocks"; tzBySource: Record<ClockSourceKey, TzKind>; order: string[] }
  | { kind: "board-threads"; assignments: Record<string, ThreadKey> }
  | {
      kind: "board-arturo";
      claims: Record<string, { doc: string; verdict: ClaimVerdict }>;
      daniNote: DaniNoteKind;
    }
  | {
      kind: "board-closing";
      facts: Record<string, ConclusionBucket>;
      measures: { id: string; kind: MeasureKind; owner: MeasureOwner }[];
    };

export type Action =
  | { kind: "exec"; line: string }
  | { kind: "http"; url: string; method?: string; headers?: Record<string, string>; body?: string }
  | { kind: "tunnel"; op: "open"; localPort: number; targetHost: string; targetPort: number }
  | { kind: "tunnel"; op: "close"; id?: string }
  | { kind: "predict"; choice: number }
  | { kind: "verify"; payload: VerifyPayload };

export interface HttpResponseView {
  method: string;
  url: string;
  status: number;
  headers: Record<string, string>;
  body: string;
}

export interface LabStatus {
  level: LevelId;
  host: string;
  user: string;
  cwd: string;
  prompt: string;
  secretPrompt: boolean;
  tunnels: Tunnel[];
  proof: boolean;
  needsRepair: boolean;
  patched: boolean;
  blocked: boolean;
  legitimate: boolean;
  done: boolean;
  observations: string[];
  prediction?: { choice: number; feedback: string };
  boardSummary: Record<string, unknown>;
}

export interface LabResponse {
  output: string;
  prompt: string;
  secret?: boolean;
  status: LabStatus;
  http?: HttpResponseView;
  feedback?: string;
  interrupted?: boolean;
  discoveredCuriosities: CuriosityId[];
}

export interface Snapshot {
  level: LevelId;
  host: string;
  user: string;
  cwd: string;
  stack: Array<{ host: string; user: string; cwd: string }>;
  pendingPrompt?: { kind: "ssh" | "ftp" | "smb"; host: string; user: string; targetIp?: string; step?: string; tempPwd?: string };
  tunnels: Tunnel[];
  patched: boolean;
  proof: boolean;
  blocked: boolean;
  legitimate: boolean;
  observations: string[];
  curiosities: CuriosityId[];
  prediction?: number;
  checkedHosts: string[];
  scannedV: string[];
  probedLeads: LeadKey[];
  triageSeenChecks: Record<string, string[]>;
  portalAuthed: boolean;
  portalRole: "cliente" | "soporte";
  obradorEscalated: boolean;
  readFiles: string[];
  scopeListed: boolean;
  scopeControlRead: boolean;
  scopeInterruptedOnce: boolean;
  invoicesCookie?: string;
  customBoard?: Record<string, unknown>;
}

export const AVISOS_CATALOGO = [
  "=================================================================",
  "CATÁLOGO LOCAL DE AVISOS DE SEGURIDAD (SIN CONEXIÓN EXTERNA)",
  "Copia estática para revisión de taller · Última Gota",
  "=================================================================",
  "",
  "[UG-AVISO-ET-019] EtiquetaBarrio 1.2 (impresión térmica)",
  "  Estado: sin parches pendientes tras la revisión de obrador.",
  "  Nota: las etiquetas SVG se sanean antes de servir.",
  "",
  "[UG-AVISO-FB-104] FactuBarrio 2.1 (servidor de facturación local)",
  "  Componente: módulo de exportación de remesas (/api/exportar-lote)",
  "  Problema: la ruta heredada de exportación acepta la cabecera",
  "            X-Modo-Lote: gestoria o parámetro ?lote=1 sin exigir sesión.",
  "  Impacto: lectura de facturas de prueba y remesas sin iniciar sesión.",
  "  Mitigación: actualizar a 2.4 y exigir sesión de gestoría en todas las rutas.",
  "",
  "[UG-AVISO-FB-112] FactuBarrio 2.4 (servidor de facturación local)",
  "  Estado: ruta /api/exportar-lote cerrada.",
  "  Aviso abierto para implantación manual: revisar que /api/factura?id=",
  "  compruebe el propietario autenticado antes de devolver el PDF o JSON.",
  "",
  "[UG-AVISO-IMP-008] Multifuncion-Oficina firmware 1.09",
  "  Estado: solo cola de impresión y bandeja local; sin ejecución remota.",
].join("\n");
