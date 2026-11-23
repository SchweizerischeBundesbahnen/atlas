import { Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

import { TranslatePipe } from '@ngx-translate/core';

import { Canton } from '../../../../core/cantons/Canton';

@Component({
  selector: 'atlas-canton-card',
  templateUrl: './canton-card.component.html',
  styleUrls: ['./canton-card.component.scss'],
  imports: [TranslatePipe, NgOptimizedImage],
  providers: [TranslatePipe],
})
export class CantonCardComponent {
  readonly canton = input.required<Canton>();
}
