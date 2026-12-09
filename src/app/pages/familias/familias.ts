import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartaService } from '../../services/carta.service';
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

  /** `codgrupo` recibido desde la ruta (`/grupo/:id`). */
  readonly id = input.required<string>();

  private readonly codgrupo = computed(() => Number(this.id()));

  protected readonly grupo = computed(() => this.carta.grupo(this.codgrupo()));

  protected readonly familias = computed(() =>
    this.carta.familiasDeGrupo(this.codgrupo()),
  );

  protected readonly placeholderFamilia = IMAGEN_FAMILIA_GENERICA;
}
