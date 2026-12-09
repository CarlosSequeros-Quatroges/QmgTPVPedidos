import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

import { BUILD_TIMESTAMP } from '../build-info';

/** Contenido de `version.json` (lo genera `scripts/gen-build.mjs`). */
interface VersionPublicada {
  build: string;
}

/**
 * Mantiene la app actualizada con el último build publicado, por dos vías:
 *
 * 1. **Service worker**: cuando detecta una versión nueva, la activa y recarga.
 * 2. **`version.json`**: sondea un fichero suelto (generado en cada build) y lo
 *    compara con la versión compilada dentro de la app. Esta vía es la red de
 *    seguridad: no depende del SW ni de que el navegador suelte el `index.html`
 *    cacheado (a veces ni con F5), que era el problema a resolver.
 *
 * `version.json` se pide con `?t=` y `no-store`, y además no está en ningún
 * `assetGroup` del SW, así que siempre se resuelve contra la red.
 *
 * **La recarga no es inmediata**: a diferencia de la carta (dispositivos del
 * restaurante, solo consulta), aquí el cliente mira la app en su propio movil y
 * puede estar a medias de un pedido. Las dos vias solo *anotan* que hay version
 * pendiente y la aplican cuando no se pierde nada; si no, se queda esperando y
 * entra en la siguiente navegacion o en la siguiente apertura, que es lo que
 * hace el SW por su cuenta con un cliente nuevo.
 *
 * El criterio NO es "cesta vacia": la cesta se persiste en localStorage y se
 * restaura igual tras recargar, asi que no se pierde. Es mas: condicionarlo a
 * la cesta bloquearia la actualizacion al cliente que dejo algo dentro y vuelve
 * al dia siguiente, que es justo a quien hay que servirle la version nueva. Lo
 * que si se pierde es lo escrito y aun no guardado, y eso depende de la
 * pantalla.
 *
 * Nunca se activa una versión sin recargar acto seguido: la página seguiría
 * ejecutando el código viejo y los chunks diferidos que pidiera ya no estarían
 * en la caché de la versión nueva.
 */
@Injectable({ providedIn: 'root' })
export class ActualizacionService {
  private readonly sw = inject(SwUpdate);
  private readonly router = inject(Router);

  /** Cada cuánto se comprueba si hay una versión nueva. */
  private readonly INTERVALO_MS = 60_000;
  /** Ruta del fichero de versión (relativa al `base href` /pedidos/). */
  private readonly RUTA_VERSION = 'version.json';
  /** Clave en sessionStorage para no recargar en bucle por la misma versión. */
  private readonly CLAVE_RECARGA = 'pedidos.versionRecargada';

  private vigilando = false;

  /** Vía por la que se detectó la versión pendiente, si hay alguna. */
  private pendiente: 'sw' | 'version' | null = null;

  /**
   * Pantallas con datos escritos que todavía no se han guardado en ningún
   * sitio: el detalle de plato (nota, cantidad y extras elegidos antes de
   * añadir), el formulario de checkout, y la confirmación (el resultado que el
   * cliente está leyendo; además ahí la cesta acaba de vaciarse). En el resto
   * recargar no cuesta nada: la cesta sobrevive y se vuelve a la misma ruta.
   */
  private readonly RUTAS_CON_DATOS_SIN_GUARDAR = [
    '/plato/',
    '/checkout',
    '/confirmacion',
  ];

  iniciar(): void {
    if (this.vigilando) return;
    this.vigilando = true;

    // Cada navegación es otra oportunidad de aplicarla sin molestar.
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.aplicarSiProcede());

    // Vía service worker (cuando está habilitado; en desarrollo no lo está).
    if (this.sw.isEnabled) {
      this.sw.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => {
          this.pendiente = 'sw';
          this.aplicarSiProcede();
        });

      // Comprobar ya al abrir, sin esperar al primer ciclo: así la descarga en
      // segundo plano se adelanta y la versión está lista cuanto antes.
      this.comprobarSw();
      setInterval(() => this.comprobarSw(), this.INTERVALO_MS);
    }

    // Vía version.json (independiente del SW y del caché del navegador).
    this.comprobarVersion();
    setInterval(() => this.comprobarVersion(), this.INTERVALO_MS);

    // Al volver la pestaña a primer plano se comprueba en el acto: el navegador
    // ralentiza los timers en segundo plano.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.comprobarVersion();
    });
  }

  private async comprobarVersion(): Promise<void> {
    let publicada: string | undefined;
    try {
      const r = await fetch(`${this.RUTA_VERSION}?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!r.ok) return;
      publicada = ((await r.json()) as VersionPublicada)?.build;
    } catch {
      return; // sin conexión o fallo puntual: se reintenta en el siguiente ciclo
    }

    if (!publicada || publicada === BUILD_TIMESTAMP) return;

    // Una sola recarga por versión detectada: si tras recargar el navegador
    // sigue sirviendo la anterior, se evita un bucle de recargas.
    if (this.yaIntentado(publicada)) {
      console.warn(
        'Hay un build nuevo en el servidor, pero el navegador sigue cargando el anterior.',
        { publicada, enEjecucion: BUILD_TIMESTAMP },
      );
      return;
    }
    this.marcarIntento(publicada);
    console.log('Versión nueva detectada:', publicada);
    this.pendiente = 'version';
    await this.aplicarSiProcede();
  }

  /**
   * Aplica la versión pendiente si recargar no pierde nada, es decir fuera de
   * las pantallas con datos sin guardar. Si no toca, no hace nada y se
   * reintenta en la siguiente navegación o, en último término, en la siguiente
   * apertura de la app.
   */
  private async aplicarSiProcede(): Promise<void> {
    const via = this.pendiente;
    if (!via) return;
    const url = this.router.url;
    if (this.RUTAS_CON_DATOS_SIN_GUARDAR.some((r) => url.includes(r))) return;

    this.pendiente = null;
    if (via === 'sw') {
      await this.sw.activateUpdate().catch(() => undefined);
    } else {
      // Se vacían las cachés del SW y se desregistra antes de recargar, para
      // que la recarga baje el index.html y los assets nuevos, no los cacheados.
      await this.limpiarCaches();
    }
    location.reload();
  }

  private comprobarSw(): void {
    this.sw.checkForUpdate().catch(() => {
      /* sin conexión o fallo puntual: se reintenta en el siguiente ciclo */
    });
  }

  /** Desregistra el service worker y borra sus cachés (best-effort). */
  private async limpiarCaches(): Promise<void> {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
      if ('caches' in window) {
        const claves = await caches.keys();
        await Promise.all(claves.map((k) => caches.delete(k)));
      }
    } catch {
      /* si falla, una recarga normal aún puede bastar */
    }
  }

  private yaIntentado(version: string): boolean {
    try {
      return sessionStorage.getItem(this.CLAVE_RECARGA) === version;
    } catch {
      return true; // sin sessionStorage, mejor no arriesgar un bucle
    }
  }

  private marcarIntento(version: string): void {
    try {
      sessionStorage.setItem(this.CLAVE_RECARGA, version);
    } catch {
      /* sin sessionStorage ya se devolvió true en yaIntentado */
    }
  }
}
