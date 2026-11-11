import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { PedidosApi } from '../../api/pedidos-api';
import { PedidoService } from '../../services/pedido.service';
import { IdiomaService } from '../../services/idioma.service';
import { EmpresaService } from '../../services/empresa.service';
import { SlotPipe } from '../../pipes/slot.pipe';
import {
  EstadoConsulta,
  EstadoPedido,
  FormaPago,
  PedidoConfirmado,
} from '../../models/pedido.models';

/** Estado consultado de un pedido en pantalla (null = consultado sin datos). */
interface EstadoVista {
  cargando: boolean;
  estado: EstadoConsulta | null;
}

/**
 * Pedidos hechos desde este dispositivo (historial cacheado). Sirve de
 * comprobante para enseñar al camarero (nº de pedido = mesa, hora y detalle)
 * si el pedido no llega.
 *
 * Para los pedidos **del día** se consulta además su estado (en preparación,
 * listo…) contra la API y se refresca mientras la pantalla está abierta.
 */
@Component({
  selector: 'app-mis-pedidos',
  imports: [RouterLink, SlotPipe],
  templateUrl: './mis-pedidos.html',
  styleUrl: './mis-pedidos.scss',
})
export class MisPedidos {
  protected readonly pedidos = inject(PedidoService);
  protected readonly idiomas = inject(IdiomaService);
  protected readonly empresa = inject(EmpresaService);
  private readonly api = inject(PedidosApi);
  private readonly destroyRef = inject(DestroyRef);

  /** Cada cuánto se refresca el estado de los pedidos del día. */
  private readonly REFRESCO_MS = 30_000;

  /** Estado por id de pedido (solo pedidos de hoy con nº de pedido). */
  protected readonly estados = signal<Record<string, EstadoVista>>({});

  constructor() {
    this.refrescar();

    const id = setInterval(() => this.refrescar(), this.REFRESCO_MS);
    // Al volver a la pestaña se refresca en el acto (los timers se ralentizan
    // en segundo plano).
    const alVolver = () => {
      if (document.visibilityState === 'visible') this.refrescar();
    };
    document.addEventListener('visibilitychange', alVolver);
    this.destroyRef.onDestroy(() => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', alVolver);
    });
  }

  /** Vuelve a consultar el estado de los pedidos del día que aún pueden cambiar. */
  refrescar(): void {
    for (const p of this.consultables()) {
      // Un pedido entregado (estado final) ya no cambia: no se vuelve a consultar.
      if (this.estados()[p.id]?.estado?.estado === 'finalizado') continue;

      const npedido = p.mesa!;
      this.estados.update((m) => ({
        ...m,
        // Se conserva el estado anterior mientras se refresca (sin parpadeo).
        [p.id]: { cargando: true, estado: m[p.id]?.estado ?? null },
      }));
      this.api
        .consultarEstadoPedido(npedido)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((estado) => {
          this.estados.update((m) => ({
            ...m,
            [p.id]: { cargando: false, estado },
          }));
        });
    }
  }

  /** Pedidos de hoy con nº de pedido asignado (los únicos con estado). */
  private consultables(): PedidoConfirmado[] {
    return this.pedidos
      .historial()
      .filter((p) => !!p.mesa && this.esDeHoy(p.pedido.creadoEn));
  }

  estadoDe(p: PedidoConfirmado): EstadoVista | undefined {
    return this.estados()[p.id];
  }

  /** Texto del estado en el idioma activo. */
  estadoTexto(estado: EstadoPedido): string {
    const t = this.idiomas.txt();
    switch (estado) {
      case 'preparacion':
        return t.estPreparacion;
      case 'listo':
        return t.estListo;
      case 'finalizado':
        return t.estFinalizado;
      default:
        return t.estPendiente;
    }
  }

  private esDeHoy(iso: string): boolean {
    const d = new Date(iso);
    const hoy = new Date();
    return (
      d.getFullYear() === hoy.getFullYear() &&
      d.getMonth() === hoy.getMonth() &&
      d.getDate() === hoy.getDate()
    );
  }

  horaDe(iso: string): string {
    return new Date(iso).toLocaleString();
  }

  formaPagoTexto(forma: FormaPago): string {
    const t = this.idiomas.txt();
    return forma === 'efectivo'
      ? t.efectivo
      : forma === 'tarjeta'
        ? t.tarjeta
        : t.cargoHabitacion;
  }
}
