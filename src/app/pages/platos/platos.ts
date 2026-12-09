import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartaService } from '../../services/carta.service';
import { IdiomaService } from '../../services/idioma.service';
import { EmpresaService } from '../../services/empresa.service';
import { LocPipe } from '../../pipes/loc.pipe';
import { SlotPipe } from '../../pipes/slot.pipe';
import { FotoProducto } from '../../components/foto-producto/foto-producto';

@Component({
  selector: 'app-platos',
  imports: [RouterLink, LocPipe, SlotPipe, FotoProducto],
  templateUrl: './platos.html',
  styleUrl: './platos.scss',
})
export class Platos {
  protected readonly carta = inject(CartaService);
  protected readonly idiomas = inject(IdiomaService);
  protected readonly empresa = inject(EmpresaService);

  /** `codfamilia` recibido desde la ruta (`/familia/:id`). */
  readonly id = input.required<string>();

  private readonly codfamilia = computed(() => Number(this.id()));

  protected readonly familia = computed(() =>
    this.carta.familia(this.codfamilia()),
  );

  protected readonly productos = computed(() =>
    this.carta.productosDeFamilia(this.codfamilia()),
  );

  /** Grupo del que se vino, para volver a sus familias. */
  protected readonly grupoVolver = computed(() =>
    this.carta.grupoDeFamilia(this.codfamilia()),
  );

  constructor() {
    // Para volver a este grupo desde la cesta con "seguir mirando la carta".
    effect(() => this.carta.recordarGrupo(this.grupoVolver()?.codgrupo));
  }
}
