import moment from 'moment';
import { Injectable } from '@angular/core';

export const DATE_PATTERN = 'DD.MM.yyyy';
export const DATE_TIME_FORMAT_WITHOUT_SECONDS = 'DD.MM.yyyy HH:mm';
export { MAX_DATE, MIN_DATE } from '@atlas/form';

@Injectable({
  providedIn: 'root',
})
export class DateService {
  static getDateFormatted(date: Date | undefined) {
    return moment(date).format(DATE_PATTERN);
  }

  static differenceInDays(first: Date, second: Date): number {
    return moment(second).diff(moment(first), 'days');
  }
}
