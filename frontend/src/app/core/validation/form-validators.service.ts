import { inject, Service } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { email, pattern, required, SchemaPath, SchemaPathTree, validate, validateTree } from '@angular/forms/signals';
import { Moment } from 'moment';
import { DATE_PATTERN } from '../date/date.service';

// Same as the backend's AtlasCharacterSetsRegex.EMAIL_ADDRESS
const ATLAS_EMAIL_ADDRESS_PATTERN =
  /^[\w!#$%&’*+/=?`{|}~^-]+(?:\.[\w!#$%&’*+/=?`{|}~^-]+)*@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,6}$/u;

@Service()
export class FormValidators {
  private readonly translateService = inject(TranslateService);

  // eslint-disable-next-line  @typescript-eslint/no-explicit-any
  public required(path: SchemaPath<any>) {
    return required(path, { message: () => this.translateService.instant('VALIDATION.REQUIRED') });
  }

  // Angular's required treats false as empty, so yes/no choices only fail when unanswered
  public requiredBoolean(path: SchemaPath<boolean | null>) {
    return validate(path, ({ value }) =>
      value() === null || value() === undefined
        ? { kind: 'required', message: this.translateService.instant('VALIDATION.REQUIRED') }
        : null
    );
  }

  public maxLength<T extends string | null>(path: SchemaPath<T>, maxLength: number) {
    return validate(path, ({ value }) => {
      if ((value()?.length ?? 0) > maxLength) {
        return {
          kind: 'maxlength',
          message: this.translateService.instant('VALIDATION.MAXLENGTH', { length: maxLength }),
        };
      }

      return null;
    });
  }

  // Angular's email validator skips empty values, including null
  public email<T extends string | null>(path: SchemaPath<T>) {
    return email(path as SchemaPath<string>, {
      message: () => this.translateService.instant('VALIDATION.PATTERN', { allowedChars: 'E-Mail Format' }),
    });
  }

  // For fields the backend validates with AtlasCharacterSetsRegex.EMAIL_ADDRESS, which is stricter than Angular's
  // email validator (top-level domain required, 2-6 letters). pattern skips empty values, including null
  public atlasEmailAddress<T extends string | null>(path: SchemaPath<T>) {
    return pattern(path as SchemaPath<string>, ATLAS_EMAIL_ADDRESS_PATTERN, {
      message: () => this.translateService.instant('VALIDATION.PATTERN', { allowedChars: 'E-Mail Format' }),
    });
  }

  public numeric(path: SchemaPath<string>) {
    return pattern(path, /^\d*$/u, {
      message: () => this.translateService.instant('VALIDATION.PATTERN', { allowedChars: '0-9' }),
    });
  }

  // Non-numeric values are left to the numeric validator
  public numberRange(path: SchemaPath<string>, min: number, max: number) {
    return validate(path, ({ value }) => {
      if (!/^\d+$/u.test(value())) {
        return null;
      }
      const number = Number(value());
      if (number < min) {
        return { kind: 'min', message: this.translateService.instant('VALIDATION.MIN', { min }) };
      }
      if (number > max) {
        return { kind: 'max', message: this.translateService.instant('VALIDATION.MAX', { max }) };
      }
      return null;
    });
  }

  public ttfnNumber(path: SchemaPath<string>) {
    return pattern(path, /^[.0-9SN]*$/u, {
      message: () => this.translateService.instant('VALIDATION.PATTERN', { allowedChars: '.0-9SN' }),
    });
  }

  public atLeastOneSelected<T>(path: SchemaPath<T[]>) {
    return validate(path, ({ value }) => {
      if (!value() || value().length === 0) {
        return {
          kind: 'required',
          message: this.translateService.instant('VALIDATION.REQUIRED'),
        };
      }

      return null;
    });
  }

  public iso88591(path: SchemaPath<string>) {
    return pattern(path, /^[\u0020-\u00ff]*$/u, {
      message: () => this.translateService.instant('VALIDATION.PATTERN', { allowedChars: 'ISO-8859-1' }),
    });
  }

  public blankOrEmptySpaceSurrounding(path: SchemaPath<string>) {
    return validate(path, ({ value }) => {
      if (value()) {
        if (value().trim().length === 0) {
          return {
            kind: 'whitespaces',
            message: this.translateService.instant('VALIDATION.BLANK'),
          };
        }

        if (value().startsWith(' ') || value().endsWith(' ')) {
          return {
            kind: 'whitespaces',
            message: this.translateService.instant('VALIDATION.WHITESPACES'),
          };
        }
      }

      return null;
    });
  }

  public validToAfterOrEqualValidFrom(
    schemaPath: SchemaPathTree<{ validFrom: Moment | null; validTo: Moment | null }>
  ) {
    return validateTree(schemaPath, (ctx) => {
      const validFromValue = ctx.valueOf(schemaPath.validFrom);
      const validToValue = ctx.valueOf(schemaPath.validTo);

      if (validFromValue !== null && validToValue !== null && validFromValue.isAfter(validToValue)) {
        const dateOrderMessage = this.translateService.instant('VALIDATION.DATE_ORDER_ERROR', {
          validFrom: validFromValue.format(DATE_PATTERN),
          validTo: validToValue.format(DATE_PATTERN),
        });
        return [
          {
            kind: 'dateRange',
            message: dateOrderMessage,
            fieldTree: ctx.fieldTree.validFrom,
          },
          {
            kind: 'dateRange',
            message: dateOrderMessage,
            fieldTree: ctx.fieldTree.validTo,
          },
        ];
      }

      return null;
    });
  }
}
