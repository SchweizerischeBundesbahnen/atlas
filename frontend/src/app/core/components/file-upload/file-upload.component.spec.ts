import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('FileUploadComponent', () => {
  let component: FileUploadComponent;
  let fixture: ComponentFixture<FileUploadComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [translateServiceProvider],
    });

    fixture = TestBed.createComponent(FileUploadComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('acceptedFileExtension', '.pdf');
    fixture.componentRef.setInput('acceptedFileType', ['application/pdf']);
    fixture.componentRef.setInput('maxFileCount', 1);
    fixture.componentRef.setInput('maxFileSize', 10);
    fixture.componentRef.setInput('alreadySavedFileNames', ['savedFile.pdf']);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.errorFiles.length).toBe(0);
    expect(component.uploadedFiles().length).toBe(0);
  });

  it('should add file validating type', () => {
    component.addFileListToFile(getMockFileList('test.csv', { type: 'application/csv' }, ''));

    expect(component.uploadedFiles().length).toBe(0);

    expect(component.errorFiles.length).toBe(1);
    expect(component.errorFiles[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.TYPE');
  });

  it('should add file validating size', () => {
    component.addFileListToFile(getMockFileList('test.pdf', { type: 'application/pdf' }, 'asdfghjklertzui'));

    expect(component.uploadedFiles().length).toBe(0);

    expect(component.errorFiles.length).toBe(1);
    expect(component.errorFiles[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.FILE_SIZE');
  });

  it('should add file validating file count', () => {
    component.addFileListToFile(getMockFileList('test.pdf', { type: 'application/pdf' }, 'as', 2));

    expect(component.uploadedFiles().length).toBe(1);

    expect(component.errorFiles.length).toBe(1);
    expect(component.errorFiles[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.FILE_COUNT');
  });

  it('should add file validating file duplication upload', () => {
    fixture.componentRef.setInput('maxFileCount', 2);
    component.addFileListToFile(getMockFileList('test.pdf', { type: 'application/pdf' }, 'as', 1));
    component.addFileListToFile(getMockFileList('test.pdf', { type: 'application/pdf' }, 'as', 1));

    expect(component.uploadedFiles().length).toBe(1);

    expect(component.errorFiles.length).toBe(1);
    expect(component.errorFiles[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.ALREADY_ADDED');
  });

  it('should add file validating file duplication already saved', () => {
    component.addFileListToFile(getMockFileList('savedFile.pdf', { type: 'application/pdf' }, 'as', 1));

    expect(component.uploadedFiles().length).toBe(0);

    expect(component.errorFiles.length).toBe(1);
    expect(component.errorFiles[0].errorMessage).toBe('COMMON.FILEUPLOAD.ERROR.ALREADY_SAVED');
  });

  it('should add file successfully and delete it', () => {
    const filesChanged = vi.fn();
    component.uploadedFiles.subscribe(filesChanged);

    component.addFileListToFile(getMockFileList('test.pdf', { type: 'application/pdf' }, 'as', 1));
    expect(component.uploadedFiles().length).toBe(1);
    expect(component.errorFiles.length).toBe(0);
    expect(filesChanged).toHaveBeenCalledExactlyOnceWith(component.uploadedFiles());

    component.fileDeleted({ name: 'test.pdf' });
    expect(component.uploadedFiles().length).toBe(0);
    expect(filesChanged).toHaveBeenLastCalledWith([]);
    expect(filesChanged).toHaveBeenCalledTimes(2);
  });

  it('should emit immutable file lists and accept a parent reset without emitting', () => {
    const initialFiles = [new File(['a'], 'initial.pdf', { type: 'application/pdf' })];
    fixture.componentRef.setInput('uploadedFiles', initialFiles);
    fixture.componentRef.setInput('maxFileCount', 2);
    const filesChanged = vi.fn();
    component.uploadedFiles.subscribe(filesChanged);

    component.addFileListToFile(getMockFileList('new.pdf', { type: 'application/pdf' }, 'b'));

    expect(initialFiles).toHaveLength(1);
    expect(component.uploadedFiles().map((file) => file.name)).toEqual(['initial.pdf', 'new.pdf']);
    expect(filesChanged).toHaveBeenCalledExactlyOnceWith(component.uploadedFiles());

    fixture.componentRef.setInput('uploadedFiles', []);
    expect(component.uploadedFiles()).toEqual([]);
    expect(filesChanged).toHaveBeenCalledTimes(1);
  });

  it('should display the download button when isDownloadButtonVisible is true', () => {
    fixture.componentRef.setInput('isDownloadButtonVisible', true);
    fixture.detectChanges();
    const downloadButton = fixture.nativeElement.querySelector('[buttonDataCy="download-csv"]');
    expect(downloadButton).toBeTruthy();
  });

  it('should not display the download button when isDownloadButtonVisible is false', () => {
    fixture.componentRef.setInput('isDownloadButtonVisible', false);
    fixture.detectChanges();
    const downloadButton = fixture.nativeElement.querySelector('[buttonDataCy="download-csv"]');
    expect(downloadButton).toBeNull();
  });

  it('should emit downloadExcelClick event when downloadExcel is called', () => {
    vi.spyOn(component.downloadExcelClick, 'emit').mockImplementation(() => {});

    component.downloadExcel();

    expect(component.downloadExcelClick.emit).toHaveBeenCalled();
  });
});
