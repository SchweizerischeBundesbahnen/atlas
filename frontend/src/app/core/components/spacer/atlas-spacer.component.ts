import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'atlas-spacer',
  templateUrl: './atlas-spacer.component.html',
  styleUrls: ['atlas-spacer.component.scss'],
})
export class AtlasSpacerComponent {
  readonly height = input('0');
  readonly divider = input(false);
  readonly styleClasses = computed(() => (this.divider() ? ['spacer', 'divider'] : ['spacer']));
}
