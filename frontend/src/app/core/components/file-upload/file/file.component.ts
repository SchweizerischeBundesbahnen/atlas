import { Component, contentChild, input, output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

import { FileSizePipe } from '../file-size/file-size.pipe';

export type FileEvent =
  | File
  | {
      name: string;
      size: number;
    };

@Component({
  selector: 'atlas-file',
  templateUrl: './file.component.html',
  styleUrls: ['./file.component.scss'],
  imports: [FileSizePipe, NgTemplateOutlet],
})
export class FileComponent {
  readonly file = input.required<FileEvent>();
  readonly deleteEnabled = input(false);
  readonly downloadEnabled = input(false);

  readonly fileDeleted = output<FileEvent>();
  readonly downloadFile = output<FileEvent>();

  readonly checkBox = contentChild<TemplateRef<unknown>>('checkBox');

  onDelete() {
    this.fileDeleted.emit(this.file());
  }

  download() {
    this.downloadFile.emit(this.file());
  }
}
