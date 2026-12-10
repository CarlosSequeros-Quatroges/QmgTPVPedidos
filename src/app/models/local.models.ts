import { aCodigosFamilia } from './carta.models';

/** Servicio que se presta en una franja: Desayuno, Almuerzo o Cena. */
export type TipoServicio = 'D' | 'A' | 'C';

/**
 * Franja horaria de pedidos, en formato "HH:mm".
 * Si `hasta` <= `desde`, la franja salta al día siguiente (cruza medianoche).
 */
export interface FranjaHoraria {
  desde: string;
  hasta: string;
  tipo: TipoServicio;
  /**
   * **Una sola** carta (`codcarta`). La API puede mandar varias por franja; al
   * normalizar el local se desdobla en una franja por carta
   * ({@link normalizarLocal}), así que aquí siempre hay como mucho una. Un
   * local ofrece las cartas referidas por sus franjas.
   */
  codcarta?: string;
}

/**
 * Franja tal cual llega de `getLocales`. Puede servir **varias cartas**, que
 * vienen en `codcartas` concatenadas entre pipes.
 */
export interface FranjaHorariaApi {
  desde: string;
  hasta: string;
  tipo: TipoServicio;
  /** Cartas de la franja, multivalor: "|1|3|". */
  codcartas?: string;
  /**
   * Formato anterior: una sola carta por franja. Se sigue aceptando para no
   * depender de que todos los backends estén actualizados.
   */
  codcarta?: string | number;
}

/** Horario tal cual llega de la API, con las franjas sin desdoblar. */
export interface HorarioPedidosApi {
  dias: Record<number, FranjaHorariaApi[]>;
}

/** Local tal cual llega de `getLocales` (su horario, sin desdoblar). */
export interface LocalApi extends Omit<Local, 'horario'> {
  horario: HorarioPedidosApi;
}

/**
 * Horario de pedidos por día de la semana, tal cual lo envía la API:
 * clave 0 = lunes … 6 = domingo. Un día sin franjas = cerrado ese día.
 */
export interface HorarioPedidos {
  dias: Record<number, FranjaHoraria[]>;
}

/**
 * Carta tal cual llega de la API. `getLocales` trae un catálogo de cartas a
 * nivel raíz (compartido por todos los locales); cada local usa las que
 * referencian sus franjas por `codcarta`.
 */
/** Grupo de una carta tal cual llega en `getLocales`. */
export interface GrupoCartaApi {
  codgrupo: number;
  /** Familias del grupo, multivalor entre pipes: "|22|24|". */
  familias: string;
}

export interface CartaApi {
  codcarta: string;
  /**
   * "S" = los platos de esta carta se muestran al precio de pensión
   * (`euros_pension`); "N" o ausente = al precio normal (`euros`).
   */
  precio_pension?: string;
  /**
   * Grupos en los que se reparten las familias de la carta, en orden.
   * Opcional: los backends anteriores enviaban `familias` directamente.
   */
  grupos?: GrupoCartaApi[];
  /** Descripción en los 4 slots de idioma. */
  nombre1: string;
  nombre2: string;
  nombre3: string;
  nombre4: string;
}

/** Carta normalizada: nombre por slot, familias e imagen. */
/** Grupo de una carta ya normalizado. */
export interface GrupoCarta {
  codgrupo: number;
  /** Familias (`codfamilia`) del grupo, en orden. */
  codfamilias: number[];
}

export interface Carta {
  codcarta: string;
  /** Nombre en los 4 slots de idioma (índice 0 = slot 1). */
  nombres: string[];
  /**
   * La carta se cobra a precio de pensión (`precio_pension = "S"`). Decide qué
   * precio se muestra en sus platos: ver `precioEnCarta` en `carta.models`.
   */
  precioPension: boolean;
  /** Grupos de la carta, en orden; cada uno con sus familias. */
  grupos: GrupoCarta[];
  /**
   * Todas las familias de la carta, en orden de grupo y sin repetir.
   * Derivado de `grupos`: evita recorrerlos cuando solo interesa saber si la
   * carta tiene algo que mostrar o listar sus familias en plano.
   */
  codfamilias: number[];
  /** Ruta de la imagen (`img/cartas/carta-{codcarta}.webp`). */
  imagen: string;
}

/**
 * Local (punto de venta) devuelto por `getLocales`.
 * `codtpv` es la identidad única del local; `tmenu` indica qué carta de
 * productos usa (varios locales pueden compartir el mismo `tmenu`).
 *
 * Un local puede ofrecer **varias cartas** según la hora del día: son las
 * cartas referidas por los `codcarta` de sus franjas horarias.
 */
export interface Local {
  codtpv: string;
  nombre: string;
  tmenu: number;
  horario: HorarioPedidos;
}

/**
 * Clave con la que se identifica una carta dentro de la app.
 *
 * Se normaliza a texto sin ceros a la izquierda porque el código llega por dos
 * vías —el `codcarta` del catálogo de cartas y los `codcartas` de las franjas—
 * y basta con que una mande "01" y la otra "1" para que la carta no se
 * encuentre: el local se quedaría sin ella y sin ningún error visible.
 */
export function claveCarta(codcarta: string | number | null | undefined): string {
  const s = String(codcarta ?? '').trim();
  return /^\d+$/.test(s) ? String(Number(s)) : s;
}

/** Convierte "|1|3|" (o "1") en ["1", "3"]: las cartas que sirve una franja. */
export function aCodigosCarta(codcartas: string): string[] {
  return (codcartas ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map(claveCarta);
}

/** Ruta de la imagen de una carta (recurso público, nombrado por `codcarta`). */
export function imagenCarta(codcarta: string): string {
  return `img/cartas/carta-${codcarta}.webp`;
}
export const IMAGEN_CARTA_GENERICA = 'img/cartas/carta-0.svg';

/** Normaliza una carta de la API (nombres a slots, familias e imagen). */
export function normalizarCarta(c: CartaApi): Carta {
  const grupos = (c.grupos ?? []).map((g) => ({
    codgrupo: Number(g.codgrupo),
    codfamilias: aCodigosFamilia(g.familias),
  }));
  // Una sola forma del código para todo (clave e imagen), para que no haya dos
  // convenios: "03" en el nombre del fichero y "3" al buscar la carta.
  const codcarta = claveCarta(c.codcarta);
  return {
    codcarta,
    nombres: [c.nombre1, c.nombre2, c.nombre3, c.nombre4].map((s) => s ?? ''),
    precioPension: (c.precio_pension ?? '').trim().toUpperCase() === 'S',
    grupos,
    // Una familia podría estar en más de un grupo: se deja sin repetir.
    codfamilias: [...new Set(grupos.flatMap((g) => g.codfamilias))],
    imagen: imagenCarta(codcarta),
  };
}

/**
 * Normaliza un local. Lo único que cambia es el horario: cada franja se
 * **desdobla en una franja por carta**.
 *
 * La API manda en `codcartas` todas las cartas que se sirven en esa franja
 * ("|1|3|"), de modo que un mismo tramo horario puede ofrecer varias. Dentro de
 * la app cada franja tiene una sola carta, así que al desdoblarla aquí el resto
 * del código —cartas del local, franjas de una carta, abierto/cerrado por
 * carta— sigue funcionando sin saber nada del multivalor.
 */
export function normalizarLocal(l: LocalApi): Local {
  const dias: Record<number, FranjaHoraria[]> = {};
  for (const [dia, franjas] of Object.entries(l.horario?.dias ?? {})) {
    dias[Number(dia)] = (franjas ?? []).flatMap(desdoblarFranja);
  }
  return {
    ...l,
    codtpv: String(l.codtpv),
    tmenu: Number(l.tmenu),
    horario: { dias },
  };
}

/**
 * Una franja de la API → una franja por cada carta que sirve.
 *
 * Sin cartas se deja la franja tal cual: hay locales que no presentan carta al
 * huésped (el buffet de desayuno, p. ej.) y su horario sigue valiendo.
 */
function desdoblarFranja(f: FranjaHorariaApi): FranjaHoraria[] {
  const base: FranjaHoraria = { desde: f.desde, hasta: f.hasta, tipo: f.tipo };
  const codigos = cartasDeFranja(f);
  return codigos.length
    ? codigos.map((codcarta) => ({ ...base, codcarta }))
    : [base];
}

/** Cartas de una franja: `codcartas` multivalor o el `codcarta` antiguo. */
function cartasDeFranja(f: FranjaHorariaApi): string[] {
  if (f.codcartas) return aCodigosCarta(f.codcartas);
  const unica = claveCarta(f.codcarta);
  return unica === '' ? [] : [unica];
}

/**
 * Códigos de carta (`codcarta`) que ofrece un local, deducidos de sus franjas
 * horarias (ya desdobladas), en orden de primera aparición y sin repetir.
 */
export function codcartasDeLocal(local: Local): string[] {
  const vistos = new Set<string>();
  for (const franjas of Object.values(local.horario.dias)) {
    for (const f of franjas) {
      if (f.codcarta != null) vistos.add(f.codcarta);
    }
  }
  return [...vistos];
}
