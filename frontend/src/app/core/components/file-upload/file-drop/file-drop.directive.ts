import { Directive, HostListener, output, signal } from '@angular/core';

@Directive({
  selector: '[atlasFileDrop]',
  host: { '[class.fileover]': 'fileOver()' },
})
export class FileDropDirective {
  private readonly fileOverState = signal(false);
  readonly fileOver = this.fileOverState.asReadonly();
  readonly filesDropped = output<FileList>();

  @HostListener('dragover', ['$event']) onDragOver(dragEvent: DragEvent) {
    dragEvent.preventDefault();
    dragEvent.stopPropagation();
    this.fileOverState.set(true);
  }

  @HostListener('dragleave', ['$event'])
  public onDragLeave(dragEvent: DragEvent) {
    dragEvent.preventDefault();
    dragEvent.stopPropagation();
    this.fileOverState.set(false);
  }

  @HostListener('drop', ['$event'])
  public onDrop(dragEvent: DragEvent) {
    dragEvent.preventDefault();
    dragEvent.stopPropagation();
    this.fileOverState.set(false);
    const files = dragEvent.dataTransfer?.files;
    if (files && files.length > 0) {
      this.filesDropped.emit(files);
    }
  }
}
