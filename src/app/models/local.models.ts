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
   * Carta que se aplica en esta franja (`codcarta`, string). Un local ofrece
   * varias cartas según la hora; sus cartas son las referidas por sus franjas.
   */
  codcarta?: string;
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
  return {
    codcarta: String(c.codcarta),
    nombres: [c.nombre1, c.nombre2, c.nombre3, c.nombre4].map((s) => s ?? ''),
    grupos,
    // Una familia podría estar en más de un grupo: se deja sin repetir.
    codfamilias: [...new Set(grupos.flatMap((g) => g.codfamilias))],
    imagen: imagenCarta(String(c.codcarta)),
  };
}

/**
 * Códigos de carta (`codcarta`) que ofrece un local, deducidos de sus franjas
 * horarias, en orden de primera aparición y sin repetir.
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
