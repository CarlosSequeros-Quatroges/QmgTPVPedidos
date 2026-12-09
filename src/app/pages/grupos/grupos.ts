import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { CartaService } from '../../services/carta.service';
import { LocalService } from '../../services/local.service';
import { CestaService } from '../../services/cesta.service';
import { IdiomaService } from '../../services/idioma.service';
import { EmpresaService } from '../../services/empresa.service';
import { AvisoHorario } from '../../components/aviso-horario/aviso-horario';
import { FotoProducto } from '../../components/foto-producto/foto-producto';
import { SlotPipe } from '../../pipes/slot.pipe';
import { Grupo, IMAGEN_GRUPO_GENERICA } from '../../models/carta.models';

/**
 * Primer nivel de la carta: sus grupos (carta → grupos → familias).
 * Al elegir uno se entra a sus familias.
 */
@Component({
  selector: 'app-grupos',
  imports: [RouterLink, AvisoHorario, FotoProducto, SlotPipe],
  templateUrl: './grupos.html',
  styleUrl: './grupos.scss',
})
export class Grupos {
  protected readonly carta = inject(CartaService);
  protected readonly local = inject(LocalService);
  private readonly cesta = inject(CestaService);
  protected readonly idiomas = inject(IdiomaService);
  protected readonly empresa = inject(EmpresaService);
  private readonly router = inject(Router);

  protected readonly placeholderGrupo = IMAGEN_GRUPO_GENERICA;

  constructor() {
    // Con un solo grupo no hay nada que elegir: se entra directo a sus
    // familias. `replaceUrl` evita que el botón atrás del navegador rebote
    // aquí y vuelva a redirigir.
    effect(() => {
      const grupos = this.carta.gruposCarta();
      if (grupos.length === 1) {
        this.router.navigate(this.empresa.ruta('grupo', grupos[0].codgrupo), {
          replaceUrl: true,
        });
      }
    });
  }

  /** Platos visibles del grupo, sumando los de todas sus familias. */
  platosDe(grupo: Grupo): number {
    return this.carta
      .familiasDeGrupo(grupo.codgrupo)
      .reduce((n, f) => n + this.carta.productosDeFamilia(f.codfamilia).length, 0);
  }

  /**
   * Vuelve a la selección de local/carta, limpiando la actual para reelegir.
   * Si hay productos en la cesta, pide confirmación (y la vacía al aceptar).
   */
  async verTodasLasCartas(): Promise<void> {
    if (!(await this.cesta.confirmarPerder())) return;
    this.local.limpiar();
    this.router.navigate(this.empresa.ruta());
  }
}
