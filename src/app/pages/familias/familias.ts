import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { CartaService } from '../../services/carta.service';
import { LocalService } from '../../services/local.service';
import { CestaService } from '../../services/cesta.service';
import { IdiomaService } from '../../services/idioma.service';
import { EmpresaService } from '../../services/empresa.service';
import { AvisoHorario } from '../../components/aviso-horario/aviso-horario';
import { FotoProducto } from '../../components/foto-producto/foto-producto';
import { SlotPipe } from '../../pipes/slot.pipe';
import { IMAGEN_FAMILIA_GENERICA } from '../../models/carta.models';

/**
 * Segundo nivel de la carta: las familias de un grupo
 * (carta → grupos → familias).
 */
@Component({
  selector: 'app-familias',
  imports: [RouterLink, AvisoHorario, FotoProducto, SlotPipe],
  templateUrl: './familias.html',
  styleUrl: './familias.scss',
})
export class Familias {
  protected readonly carta = inject(CartaService);
  protected readonly idiomas = inject(IdiomaService);
  protected readonly empresa = inject(EmpresaService);
  protected readonly local = inject(LocalService);
  private readonly cesta = inject(CestaService);
  private readonly router = inject(Router);

  /** `codgrupo` recibido desde la ruta (`/grupo/:id`). */
  readonly id = input.required<string>();

  private readonly codgrupo = computed(() => Number(this.id()));

  protected readonly grupo = computed(() => this.carta.grupo(this.codgrupo()));

  protected readonly familias = computed(() =>
    this.carta.familiasDeGrupo(this.codgrupo()),
  );

  protected readonly placeholderFamilia = IMAGEN_FAMILIA_GENERICA;

  constructor() {
    // Para volver aquí desde la cesta con "seguir mirando la carta".
    effect(() => this.carta.recordarGrupo(this.codgrupo()));
  }

  /**
   * Vuelve a la selección de local/carta, limpiando la actual para reelegir.
   * Es el "volver" cuando la carta tiene un solo grupo: la pantalla de grupos
   * se omite, así que no hay nivel intermedio al que regresar. Si hay
   * productos en la cesta, pide confirmación (y la vacía al aceptar).
   */
  async verTodasLasCartas(): Promise<void> {
    if (!(await this.cesta.confirmarPerder())) return;
    this.local.limpiar();
    this.router.navigate(this.empresa.ruta());
  }
}
