/**
 * Modelos de la carta. Reflejan lo que devuelve `getCarta`, más una versión
 * normalizada para la app.
 *
 * Los textos de familias y productos llegan en 4 slots (`nombre1..4`,
 * `descripcion1..4`). El idioma de cada slot lo define el orden del array
 * `idiomas` de `getLocales` (slot 1 = idiomas[0], etc.).
 */

/**
 * Idiomas para los que la app tiene interfaz y traducciones (alérgenos, textos
 * de UI). **Fuente única**: para añadir/cambiar un idioma se edita solo esta
 * lista; el tipo `Idioma` se deriva de ella y TypeScript marcará en compilación
 * los diccionarios (`Record<Idioma, …>`) que falte traducir.
 */
export const IDIOMAS_SOPORTADOS = ['es', 'en', 'fr', 'de'] as const;

/** Idioma soportado por la interfaz de la app. */
export type Idioma = (typeof IDIOMAS_SOPORTADOS)[number];

/** Texto traducido a los idiomas soportados (interfaz y alérgenos). */
export type TextoLocalizado = Record<Idioma, string>;

/**
 * Grupo tal cual llega de `getCarta`. Las familias de una carta se reparten en
 * grupos: carta → grupos → familias.
 */
export interface GrupoApi {
  codgrupo: number;
  nombre1: string;
  nombre2: string;
  nombre3: string;
  nombre4: string;
}

/** Grupo normalizado: nombre por slot de idioma e imagen. */
export interface Grupo {
  codgrupo: number;
  /** Nombre en los 4 slots de idioma (índice 0 = slot 1). */
  nombres: string[];
  /** Ruta de la imagen (`img/grupos/grupo-{codgrupo}.webp`). */
  imagen: string;
}

/** Familia tal cual llega de la API. */
export interface FamiliaApi {
  codfamilia: number;
  nombre1: string;
  nombre2: string;
  nombre3: string;
  nombre4: string;
}

/** Familia normalizada: nombre por slot e imagen. */
export interface Familia {
  codfamilia: number;
  /** Nombre en los 4 slots de idioma (índice 0 = slot 1). */
  nombres: string[];
  /** Ruta de la imagen (`img/familias/familia-{codfamilia}.webp`). */
  imagen: string;
}

/** Producto tal cual llega de la API (campos en texto). */
export interface ProductoApi {
  /** Código de producto, con ceros a la izquierda (p. ej. "0015"). */
  codmenu: string;
  tmenu: string;
  /** Enlace a la familia: coincide con `FamiliaApi.codfamilia`. */
  codfam: string;
  /** Precio como texto, p. ej. "4.00". */
  euros: string;
  /**
   * Precio en régimen de pensión, como texto. Lo usan solo las cartas con
   * `precio_pension = "S"`. Opcional: los backends anteriores no lo envían.
   */
  euros_pension?: string;
  /** Códigos de alérgeno entre pipes, p. ej. "|1|3|7|". */
  alergenos: string;
  orden: number;
  /**
   * Regímenes de pensión en los que entra el producto. Vacío = no entra en
   * pensión, y entonces se cobra al precio normal aunque la carta sea de
   * pensión. Ver {@link precioEnCarta}.
   */
  pensiones: string;
  /** Subfamilia (determinará qué extras admite el producto). */
  codsub: string;
  /** "S" si el producto puede usarse como extra de otro. */
  es_extra: string;
  /** Solo aplica a los extras: "S" si además se vende suelto en su familia. */
  ver_extra: string;
  nombre1: string;
  nombre2: string;
  nombre3: string;
  nombre4: string;
  descripcion1: string;
  descripcion2: string;
  descripcion3: string;
  descripcion4: string;
}

/** Producto normalizado para uso interno. */
export interface Producto {
  /** Código de producto (el `codmenu` de la API, tal cual: "0015"). */
  codigo: string;
  /**
   * Familias a las que pertenece (`codfam`, que puede venir multivalor como
   * "|1|5|"). Un producto puede salir en varias familias/cartas.
   */
  codfamilias: number[];
  /** Nombre en los 4 slots de idioma. */
  nombres: string[];
  /** Descripción en los 4 slots de idioma. */
  descripciones: string[];
  /** Precio normal (`euros`). */
  precio: number;
  /** Precio en pensión (`euros_pension`); 0 si el backend no lo envía. */
  precioPension: number;
  /**
   * Regímenes de pensión del producto, ya recortado. Vacío = no entra en
   * pensión. Decide, junto al `precioPension` de la carta, cuál de los dos
   * precios se muestra: ver {@link precioEnCarta}.
   */
  pensiones: string;
  /** Códigos de alérgeno. */
  alergenos: number[];
  orden: number;
  codsub: string;
  esExtra: boolean;
  /** Ruta de la imagen (`img/platos/plato-{tmenu}-{codigo}.webp`). */
  imagen: string;
  /**
   * Se muestra en la carta al huésped: los productos normales siempre, y los
   * extras solo si además se venden sueltos (`ver_extra = "S"`).
   */
  visible: boolean;
}

/** Subfamilia tal cual llega de la API (gestiona los extras de un producto). */
export interface SubfamiliaApi {
  /** Numérico en la subfamilia, texto en el producto: se normaliza a string. */
  codsub: string | number;
  descripcion: string;
  /** Códigos de producto-extra concatenados entre pipes: "|0277|0278|". */
  extras: string;
}

/** Subfamilia normalizada: `extras` ya separado en array de códigos. */
export interface Subfamilia {
  codsub: string;
  descripcion: string;
  /** Códigos de producto disponibles como extra. */
  extras: string[];
}

/** Alérgeno tal cual llega de la API (descripción en un solo idioma). */
export interface Alergeno {
  codigo: number;
  descripcion: string;
}

/** Alérgeno listo para mostrar: nombre traducido e icono resuelto. */
export interface AlergenoResuelto {
  codigo: number;
  nombre: TextoLocalizado;
  /** Ruta relativa al icono (`img/alergenos/aler{codigo}.svg`). */
  icono: string;
}

/**
 * Producto con sus familias y sus alérgenos ya resueltos, y con **el precio ya
 * decidido** para la carta en la que se está viendo (ver {@link precioEnCarta}):
 * su `precio` es el que hay que mostrar y cobrar. Por eso no arrastra
 * `precioPension` ni `pensiones`, para que nadie vuelva a decidir por su cuenta.
 */
export interface ProductoResuelto
  extends Omit<Producto, 'alergenos' | 'precioPension' | 'pensiones'> {
  /** Familias a las que pertenece (resueltas). Puede ser más de una. */
  familias: Familia[];
  alergenos: AlergenoResuelto[];
}

// --- Rutas de imagen ---

export function imagenProducto(tmenu: string | number, codigo: string): string {
  return `img/platos/plato-${tmenu}-${codigo}.webp`;
}
export const IMAGEN_PRODUCTO_GENERICA = 'img/platos/plato-0-0.svg';

export function imagenGrupo(codgrupo: number): string {
  return `img/grupos/grupo-${codgrupo}.webp`;
}
export const IMAGEN_GRUPO_GENERICA = 'img/grupos/grupo-0.svg';

export function imagenFamilia(codfamilia: number): string {
  return `img/familias/familia-${codfamilia}.webp`;
}
export const IMAGEN_FAMILIA_GENERICA = 'img/familias/familia-0.svg';

// --- Normalización ---

/** Convierte el precio en texto de la API a número. */
export function aPrecio(euros: string): number {
  const n = Number.parseFloat((euros ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Precio a mostrar (y a cobrar) de un producto, según la carta en la que se ve.
 *
 * Manda la carta: con `precio_pension = "N"` siempre el precio normal. Con
 * `"S"` se cobra el precio de pensión, pero solo a los productos que entran en
 * pensión (`pensiones` con algo); los que no entran siguen al precio normal.
 */
export function precioEnCarta(p: Producto, cartaDePension: boolean): number {
  return cartaDePension && p.pensiones !== '' ? p.precioPension : p.precio;
}

/** Convierte "|1|3|7|" en [1, 3, 7]. */
export function aCodigosAlergeno(alergenos: string): number[] {
  return (alergenos ?? '')
    .split('|')
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n));
}

/**
 * Convierte el `codfam` (una o varias familias) en un array de códigos.
 * Acepta simple ("1") o multivalor ("|1|5|").
 */
export function aCodigosFamilia(codfam: string): number[] {
  return (codfam ?? '')
    .split('|')
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n));
}

/** Convierte "|0277|0278|" en ["0277", "0278"] (códigos de producto en texto). */
export function aCodigosExtra(extras: string): string[] {
  return (extras ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Normaliza una subfamilia de la API (codsub a string, extras a array). */
export function normalizarSubfamilia(s: SubfamiliaApi): Subfamilia {
  return {
    codsub: String(s.codsub),
    descripcion: s.descripcion ?? '',
    extras: aCodigosExtra(s.extras),
  };
}

export function normalizarGrupo(g: GrupoApi): Grupo {
  return {
    codgrupo: Number(g.codgrupo),
    nombres: [g.nombre1, g.nombre2, g.nombre3, g.nombre4].map((s) => s ?? ''),
    imagen: imagenGrupo(Number(g.codgrupo)),
  };
}

export function normalizarFamilia(f: FamiliaApi): Familia {
  return {
    codfamilia: Number(f.codfamilia),
    nombres: [f.nombre1, f.nombre2, f.nombre3, f.nombre4].map((s) => s ?? ''),
    imagen: imagenFamilia(Number(f.codfamilia)),
  };
}

export function normalizarProducto(p: ProductoApi): Producto {
  const esExtra = p.es_extra === 'S';
  return {
    codigo: p.codmenu,
    codfamilias: aCodigosFamilia(p.codfam),
    nombres: [p.nombre1, p.nombre2, p.nombre3, p.nombre4].map((s) => s ?? ''),
    descripciones: [
      p.descripcion1,
      p.descripcion2,
      p.descripcion3,
      p.descripcion4,
    ].map((s) => s ?? ''),
    precio: aPrecio(p.euros),
    precioPension: aPrecio(p.euros_pension ?? ''),
    pensiones: (p.pensiones ?? '').trim(),
    alergenos: aCodigosAlergeno(p.alergenos),
    orden: p.orden ?? 0,
    codsub: p.codsub ?? '',
    esExtra,
    imagen: imagenProducto(p.tmenu, p.codmenu),
    // Los normales se muestran siempre; los extras, solo si se venden sueltos.
    visible: !esExtra || p.ver_extra === 'S',
  };
}
