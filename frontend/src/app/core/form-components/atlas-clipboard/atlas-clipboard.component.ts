import { ChangeDetectionStrategy, Component, HostListener, inject, input } from '@angular/core';
import { NotificationService } from '../../notification/notification.service';
import { CdkCopyToClipboard } from '@angular/cdk/clipboard';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'atlas-clipboard',
  templateUrl: './atlas-clipboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './atlas-clipboard.component.scss',
  imports: [CdkCopyToClipboard, TranslatePipe],
  providers: [TranslatePipe],
})
export class AtlasClipboardComponent {
  readonly value = input<string>();
  readonly showMe = input(true);

  private readonly notificationService = inject(NotificationService);

  @HostListener('click')
  onClick() {
    this.notificationService.success('COMMON.COPY_CLIPBOARD_SUCCESS');
  }
}
