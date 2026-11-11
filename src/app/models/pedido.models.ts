import { Idioma } from './carta.models';
import { LineaCesta } from './cesta.models';

/** Forma de pago elegida al finalizar. */
export type FormaPago = 'efectivo' | 'tarjeta' | 'habitacion';

/**
 * Pedido que se envía a la API: se hace **desde** `codtpv` con productos del
 * menú `tmenu`, y se entrega en el punto de pedido `codpunto`.
 */
export interface Pedido {
  codtpv: string;
  tmenu: number;
  /** Nombre del local, resuelto al crear el pedido (para el historial). */
  localNombre?: string;
  /** Nombre de la carta en el idioma del pedido, al crearlo (para el historial). */
  cartaNombre?: string;
  /** Zona de entrega (`codigo` de zona, ≤4 caracteres). */
  codzona?: string;
  /** Punto de entrega dentro de la zona (`codigo` de punto, 3 dígitos). */
  codpunto?: string;
  lineas: LineaCesta[];
  total: number;
  formaPago: FormaPago;
  /** Presente solo si formaPago === 'habitacion'. */
  codigoCliente?: string;
  idioma: Idioma;
  /** ISO 8601. */
  creadoEn: string;
}

/** Respuesta de la API al crear un pedido. */
export interface PedidoConfirmado {
  id: string;
  estado: 'recibido';
  pedido: Pedido;
  /** Nº de mesa asignado por el backend (≥ 1000). Es el nº de pedido consultable. */
  mesa?: string;
  /** Código de cabecera del pedido. */
  codenl?: number;
  /** Nº de líneas grabadas. */
  nlineas?: number;
}

/**
 * Estado de un pedido en cocina/pase (solo consultable el mismo día):
 * - `pendiente`    → aún no visto.
 * - `preparacion`  → visto, en preparación.
 * - `listo`        → listo para entregar (proforma emitida).
 * - `finalizado`   → entregado y facturado (factura emitida).
 */
export type EstadoPedido = 'pendiente' | 'preparacion' | 'listo' | 'finalizado';

/** Resultado de consultar el estado de un pedido del día. */
export interface EstadoConsulta {
  estado: EstadoPedido;
  /** El local ha marcado un aviso para el cliente. */
  aviso: boolean;
  /** Nº de proforma (presente desde el estado `listo`). */
  nproforma?: number;
  /** Nº de factura (presente en estado `finalizado`). */
  nfactura?: number;
}

/** Traduce el código de estado de la API ("0".."3") al estado interno. */
export function aEstadoPedido(valor: string | undefined): EstadoPedido {
  switch ((valor ?? '').trim()) {
    case '1':
      return 'preparacion';
    case '2':
      return 'listo';
    case '3':
      return 'finalizado';
    default:
      return 'pendiente'; // "0" o valor desconocido
  }
}
