import { Component, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { TimetableHearingStatementV2 } from '../../../../api';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { TableComponent } from '../../../../core/components/table/table.component';
import { TableColumn } from '../../../../core/components/table/table-column';
import { Router } from '@angular/router';
import { Pages } from '../../../pages';
import { Cantons } from '../../../../core/cantons/Cantons';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { StatementTableHandler } from '../../util/statement-table-handler';

@Component({
  selector: 'atlas-statement-select',
  imports: [TableComponent, TranslatePipe],
  templateUrl: './statement-select.component.html',
})
export class StatementSelectComponent extends StatementTableHandler {
  readonly selectedStatements = model.required<number[]>();
  readonly removeOptionEnabled = input(true);
  readonly showRemoveOption = input(true);

  private readonly timetableHearingStatementInternalService = inject(TimetableHearingStatementInternalService);
  private readonly router = inject(Router);

  readonly defaultTableColumns: TableColumn<TimetableHearingStatementV2>[] = [
    ...this.defaultStatementColumns,
    {
      headerTitle: '',
      value: 'etagVersion',
      disabled: true,
      button: {
        icon: 'bi bi-trash',
        clickCallback: this.removeStatement,
        applicationType: 'TIMETABLE_HEARING',
        buttonDataCy: 'removeStatement',
        title: 'COMMON.DELETE',
        buttonType: 'icon',
        disabled: () => !this.removeOptionEnabled(),
      },
    },
  ];

  readonly statements = signal<TimetableHearingStatementV2[]>([]);

  readonly tableColumns = computed<TableColumn<TimetableHearingStatementV2>[]>(() => {
    if (this.showRemoveOption()) {
      return this.defaultTableColumns;
    }
    return this.defaultTableColumns.slice(0, -1);
  });

  constructor() {
    super();
    // The selected statement ids are the only reload trigger. loadStatementsToTable() runs
    // untracked so that writing `statements` can never re-enter this effect.
    effect(() => {
      this.selectedStatements();
      untracked(() => this.loadStatementsToTable());
    });
  }

  removeStatement(statement: TimetableHearingStatementV2): void {
    const updatedStatementIds = this.selectedStatements().filter((id) => id !== statement.id);
    this.selectedStatements.set(updatedStatementIds);
  }

  goToStatement(statement: TimetableHearingStatementV2) {
    this.router
      .navigate([
        Pages.TTH.path,
        Cantons.fromSwissCanton(statement.swissCanton)?.path,
        Pages.TTH_ACTIVE.path,
        Pages.TTH_STATEMENTS.path,
        statement.id,
      ])
      .then();
  }

  loadStatementsToTable(): void {
    const selectedStatementIds = this.selectedStatements();
    if (selectedStatementIds.length === 0) {
      this.statements.set([]);
      return;
    }
    forkJoin(
      selectedStatementIds.map((id) => this.timetableHearingStatementInternalService.getStatement(id))
    ).subscribe((statements) => {
      this.statements.set(statements);
    });
  }
}
