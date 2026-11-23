import { inputBinding, provideZonelessChangeDetection, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FileDropDirective } from './file-drop/file-drop.directive';
import { FileUploadComponent } from './file-upload.component';
import { translateServiceProvider } from '../../../app.testing.mocks';

function getMockFileList(fileName: string, properties: FilePropertyBag, fileBits = '', filecount = 1): FileList {
  const items: Array<File> = [];
  for (let i = 0; i < filecount; i++) {
    items.push(new File([fileBits], fileName, properties));
  }

  return {
    [Symbol.iterator](): ArrayIterator<File> {
      return items[Symbol.iterator]();
    },
    item(index: number): File | null {
      return items[index];
    },
    length: items.length,
  };
}

const PDF: FilePropertyBag = { type: 'application/pdf' };

describe('FileUploadComponent', () => {
  let component: FileUploadComponent;
  let fixture: ComponentFixture<FileUploadComponent>;

  let acceptedFileType: WritableSignal<string[]>;
  let maxFileCount: WritableSignal<number>;
  let maxFileSize: WritableSignal<number>;
  let alreadySavedFileNames: WritableSignal<string[]>;
  let isDownloadButtonVisible: WritableSignal<boolean>;
  let uploadedFiles: WritableSignal<File[]>;

  /** Renders the file list; under zoneless CD this is the only flush the tests rely on. */
  const settle = (): Promise<void> => fixture.whenStable();

  const renderedFileNames = (): string[] =>
    fixture.debugElement.queryAll(By.css('atlas-file')).map((el) => el.nativeElement.textContent.trim());

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), translateServiceProvider],
    });

    acceptedFileType = signal<string[]>(['application/pdf']);
    maxFileCount = signal(1);
    maxFileSize = signal(10);
    alreadySavedFileNames = signal<string[]>(['savedFile.pdf']);
    isDownloadButtonVisible = signal(false);
    uploadedFiles = signal<File[]>([]);

    const acceptedFileTypeName: keyof FileUploadComponent = 'acceptedFileType';
    const maxFileCountName: keyof FileUploadComponent = 'maxFileCount';
    const maxFileSizeName: keyof FileUploadComponent = 'maxFileSize';
    const alreadySavedFileNamesName: keyof FileUploadComponent = 'alreadySavedFileNames';
    const isDownloadButtonVisibleName: keyof FileUploadComponent = 'isDownloadButtonVisible';
    const acceptedFileExtensionName: keyof FileUploadComponent = 'acceptedFileExtension';
    const uploadedFilesName: keyof FileUploadComponent = 'uploadedFiles';

    fixture = TestBed.createComponent(FileUploadComponent, {
      bindings: [
        inputBinding(acceptedFileTypeName, acceptedFileType),
        inputBinding(maxFileCountName, maxFileCount),
        inputBinding(maxFileSizeName, maxFileSize),
        inputBinding(alreadySavedFileNamesName, alreadySavedFileNames),
        inputBinding(isDownloadButtonVisibleName, isDownloadButtonVisible),
        inputBinding(acceptedFileExtensionName, () => '.pdf'),
        inputBinding(uploadedFilesName, uploadedFiles),
      ],
    });
    component = fixture.componentInstance;
    await settle();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.errorFiles().length).toBe(0);
    expect(component.uploadedFiles().length).toBe(0);
  });

  describe('validation error paths', () => {
    it('should reject file with non accepted type', () => {
      component.addFileListToFile(getMockFileList('test.csv', { type: 'application/csv' }));

      expect(component.uploadedFiles().length).toBe(0);
      expect(component.errorFiles().length).toBe(1);
      expect(component.errorFiles()[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.TYPE');
    });

    it('should reject file exceeding maxFileSize', () => {
      component.addFileListToFile(getMockFileList('test.pdf', PDF, 'asdfghjklertzui'));

      expect(component.uploadedFiles().length).toBe(0);
      expect(component.errorFiles().length).toBe(1);
      expect(component.errorFiles()[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.FILE_SIZE');
    });

    it('should reject surplus files exceeding maxFileCount with a single error', () => {
      component.addFileListToFile(getMockFileList('test.pdf', PDF, 'as', 2));

      expect(component.uploadedFiles().length).toBe(1);
      expect(component.errorFiles().length).toBe(1);
      expect(component.errorFiles()[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.FILE_COUNT');
      expect(component.errorFiles()[0].maxFileCount).toBe(1);
    });

    it('should reject duplicate file name', async () => {
      maxFileCount.set(2);
      await settle();

      component.addFileListToFile(getMockFileList('test.pdf', PDF, 'as'));
      component.addFileListToFile(getMockFileList('test.pdf', PDF, 'as'));

      expect(component.uploadedFiles().length).toBe(1);
      expect(component.errorFiles().length).toBe(1);
      expect(component.errorFiles()[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.ALREADY_ADDED');
    });

    it('should reject file that is already saved', () => {
      component.addFileListToFile(getMockFileList('savedFile.pdf', PDF, 'as'));

      expect(component.uploadedFiles().length).toBe(0);
      expect(component.errorFiles().length).toBe(1);
      expect(component.errorFiles()[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.ALREADY_SAVED');
    });

    it('should render already saved and newly uploaded files in one list', async () => {
      maxFileCount.set(2);
      component.addFileListToFile(getMockFileList('new.pdf', PDF, 'as'));
      await settle();

      expect(renderedFileNames().length).toBe(1);
      expect(renderedFileNames()[0]).toContain('new.pdf');

      component.addFileListToFile(getMockFileList('savedFile.pdf', PDF, 'as'));
      await settle();

      expect(component.uploadedFiles().map((file) => file.name)).toEqual(['new.pdf']);
      expect(component.errorFiles()[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.ALREADY_SAVED');
    });

    it('should clear previous errors on a new upload attempt', () => {
      component.addFileListToFile(getMockFileList('test.csv', { type: 'application/csv' }));
      expect(component.errorFiles().length).toBe(1);

      component.addFileListToFile(getMockFileList('ok.pdf', PDF, 'as'));
      expect(component.errorFiles().length).toBe(0);
    });
  });

  describe('zoneless change detection', () => {
    it('should re-render file list after drop without zone triggered change detection', async () => {
      const dropZone = fixture.debugElement.query(By.directive(FileDropDirective)).nativeElement as HTMLElement;
      const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: getMockFileList('dropped.pdf', PDF, 'as') },
      });

      expect(renderedFileNames().length).toBe(0);

      dropZone.dispatchEvent(dropEvent);
      await settle();

      expect(component.uploadedFiles().map((file) => file.name)).toEqual(['dropped.pdf']);
      expect(renderedFileNames().length).toBe(1);
      expect(renderedFileNames()[0]).toContain('dropped.pdf');
    });

    it('should re-render file list after native file input change', async () => {
      const fileInput = fixture.debugElement.query(By.css('input[type=file]')).nativeElement as HTMLInputElement;
      Object.defineProperty(fileInput, 'files', {
        value: getMockFileList('picked.pdf', PDF, 'as'),
        configurable: true,
      });

      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();

      expect(renderedFileNames().length).toBe(1);
      expect(renderedFileNames()[0]).toContain('picked.pdf');
    });

    it('should re-render error list without zone triggered change detection', async () => {
      const dropZone = fixture.debugElement.query(By.directive(FileDropDirective)).nativeElement as HTMLElement;
      const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: getMockFileList('bad.csv', { type: 'application/csv' }) },
      });

      dropZone.dispatchEvent(dropEvent);
      await settle();

      expect(fixture.debugElement.query(By.css('.errors'))).toBeTruthy();
      expect(renderedFileNames().length).toBe(0);
    });

    it('should remove file from rendered list after delete', async () => {
      component.addFileListToFile(getMockFileList('test.pdf', PDF, 'as'));
      await settle();
      expect(renderedFileNames().length).toBe(1);

      component.fileDeleted({ name: 'test.pdf' });
      await settle();

      expect(component.uploadedFiles().length).toBe(0);
      expect(renderedFileNames().length).toBe(0);
    });
  });

  describe('backward compatible API', () => {
    it('should emit uploadedFilesChange on add and on delete', async () => {
      const emitted: File[][] = [];
      component.uploadedFiles.subscribe((files) => emitted.push(files));

      component.addFileListToFile(getMockFileList('test.pdf', PDF, 'as'));
      await settle();
      component.fileDeleted({ name: 'test.pdf' });
      await settle();

      expect(emitted.length).toBe(2);
      expect(emitted[0].map((file) => file.name)).toEqual(['test.pdf']);
      expect(emitted[1]).toEqual([]);
    });

    it('should expose combined file size of uploaded files', async () => {
      maxFileCount.set(2);
      maxFileSize.set(100);
      await settle();

      component.addFileListToFile(getMockFileList('a.pdf', PDF, 'abc'));
      component.addFileListToFile(getMockFileList('b.pdf', PDF, 'de'));

      expect(component.combinedFileSize()).toBe(5);
    });

    it('should open the native file dialog', () => {
      const click = vi.spyOn(component.fileInputRef().nativeElement, 'click').mockImplementation(() => {});

      component.selectFilesFromSystem();

      expect(click).toHaveBeenCalled();
    });

    it('should emit immutable file lists and accept a parent reset without emitting', async () => {
      const initialFiles = [new File(['a'], 'initial.pdf', { type: 'application/pdf' })];
      uploadedFiles.set(initialFiles);
      maxFileCount.set(2);
      await settle();
      const filesChanged = vi.fn();
      component.uploadedFiles.subscribe(filesChanged);

      component.addFileListToFile(getMockFileList('new.pdf', { type: 'application/pdf' }, 'b'));

      expect(initialFiles).toHaveLength(1);
      expect(component.uploadedFiles().map((file) => file.name)).toEqual(['initial.pdf', 'new.pdf']);
      expect(filesChanged).toHaveBeenCalledExactlyOnceWith(component.uploadedFiles());

      uploadedFiles.set([]);
      await settle();
      expect(component.uploadedFiles()).toEqual([]);
      expect(filesChanged).toHaveBeenCalledTimes(1);
    });

    it('should display the download button when isDownloadButtonVisible is true', async () => {
      isDownloadButtonVisible.set(true);
      await settle();

      expect(fixture.nativeElement.querySelector('[buttonDataCy="download-csv"]')).toBeTruthy();
    });

    it('should not display the download button when isDownloadButtonVisible is false', async () => {
      isDownloadButtonVisible.set(false);
      await settle();

      expect(fixture.nativeElement.querySelector('[buttonDataCy="download-csv"]')).toBeNull();
    });

    it('should emit downloadExcelClick event when downloadExcel is called', () => {
      const emit = vi.spyOn(component.downloadExcelClick, 'emit').mockImplementation(() => {});

      component.downloadExcel();

      expect(emit).toHaveBeenCalled();
    });
  });
});
