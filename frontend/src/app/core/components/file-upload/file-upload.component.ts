import { Component, computed, ElementRef, input, model, output, signal, viewChild } from '@angular/core';
import { NgStyle } from '@angular/common';

import { TranslatePipe } from '@ngx-translate/core';

import { AtlasButtonComponent } from '../button/atlas-button.component';
import { DownloadIconComponent } from '../../form-components/download-icon/download-icon.component';
import { UploadIconComponent } from '../../form-components/upload-icon/upload-icon.component';
import { FileUploadError } from './file-upload-error';
import { FileDropDirective } from './file-drop/file-drop.directive';
import { FileSizePipe } from './file-size/file-size.pipe';
import { FileComponent } from './file/file.component';

const ERROR_TYPE = 'COMMON.FILEUPLOAD.ERROR.TYPE';
const ERROR_FILE_SIZE = 'COMMON.FILEUPLOAD.ERROR.FILE_SIZE';
const ERROR_FILE_COUNT = 'COMMON.FILEUPLOAD.ERROR.FILE_COUNT';
const ERROR_ALREADY_ADDED = 'COMMON.FILEUPLOAD.ERROR.ALREADY_ADDED';
const ERROR_ALREADY_SAVED = 'COMMON.FILEUPLOAD.ERROR.ALREADY_SAVED';

@Component({
  selector: 'atlas-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss'],
  imports: [
    FileDropDirective,
    AtlasButtonComponent,
    DownloadIconComponent,
    UploadIconComponent,
    FileComponent,
    NgStyle,
    TranslatePipe,
    FileSizePipe,
  ],
  providers: [TranslatePipe],
})
export class FileUploadComponent {
  readonly acceptedFileExtension = input.required<string>();

  readonly acceptedFileType = input.required<string[]>();

  readonly maxFileSize = input.required<number>();

  readonly maxFileCount = input.required<number>();

  readonly uploadedFiles = model<File[]>([]);

  readonly alreadySavedFileNames = input<string[]>([]);

  readonly isDownloadButtonVisible = input<boolean>(false);
  readonly isDownloadButtonDisabled = input<boolean>(false);

  readonly downloadExcelClick = output<void>();

  private readonly errorFilesState = signal<FileUploadError[]>([]);
  readonly errorFiles = this.errorFilesState.asReadonly();

  readonly fileInputRef = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  readonly combinedFileSize = computed(() => this.uploadedFiles().reduce((sum, file) => sum + file.size, 0));

  onFilesDropped(fileList: FileList): void {
    this.addFileListToFile(fileList);
  }

  selectFilesFromSystem(): void {
    this.fileInputRef().nativeElement.click();
  }

  onFileInputChanged($event: Event): void {
    const element = $event.target as HTMLInputElement;
    const fileList = element.files;
    if (fileList) {
      this.addFileListToFile(fileList);
    }
    element.value = '';
  }

  addFileListToFile(fileList: FileList): void {
    const errors: FileUploadError[] = [];
    const accepted: File[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const item = fileList.item(i);
      if (item && this.validateFile(item, accepted, errors)) {
        accepted.push(item);
      }
    }

    this.errorFilesState.set(errors);

    if (accepted.length > 0) {
      this.uploadedFiles.set([...this.uploadedFiles(), ...accepted]);
    }
  }

  fileDeleted(file: { name: string }): void {
    this.uploadedFiles.set(this.uploadedFiles().filter((item) => item.name !== file.name));
    this.clearErrors();
  }

  downloadExcel(): void {
    this.downloadExcelClick.emit();
  }

  private validateFile(file: File, pending: readonly File[], errors: FileUploadError[]): boolean {
    const current = [...this.uploadedFiles(), ...pending];

    if (!this.acceptedFileType().includes(file.type)) {
      errors.push(this.buildError(file, ERROR_TYPE));
      return false;
    }
    const combinedSize = current.reduce((sum, item) => sum + item.size, 0);
    if (combinedSize + file.size > this.maxFileSize()) {
      errors.push(this.buildError(file, ERROR_FILE_SIZE));
      return false;
    }
    if (current.length >= this.maxFileCount()) {
      if (errors.some((error) => error.errorMessage === ERROR_FILE_COUNT)) {
        return false;
      }
      errors.push(this.buildError(file, ERROR_FILE_COUNT));
      return false;
    }
    if (current.some((item) => item.name === file.name)) {
      errors.push(this.buildError(file, ERROR_ALREADY_ADDED));
      return false;
    }
    if (this.alreadySavedFileNames().some((name) => name === file.name)) {
      errors.push(this.buildError(file, ERROR_ALREADY_SAVED));
      return false;
    }
    return true;
  }

  private buildError(file: File, errorMessage: string): FileUploadError {
    return { errorMessage, file, maxFileCount: this.maxFileCount() };
  }

  private clearErrors(): void {
    this.errorFilesState.set([]);
  }
}
