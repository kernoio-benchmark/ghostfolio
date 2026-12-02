import { ImpersonationStorageService } from '@ghostfolio/client/services/impersonation-storage.service';
import { UserService } from '@ghostfolio/client/services/user/user.service';
import { AccountsResponse, User } from '@ghostfolio/common/interfaces';
import { AccountWithValue } from '@ghostfolio/common/types';
import { DataService } from '@ghostfolio/ui/services';

import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import '@angular/localize/init';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';

import { GfAccountsPageComponent } from './accounts-page.component';

jest.mock('@ghostfolio/client/services/user/user.service', () => ({
  UserService: class {}
}));

jest.mock('@ghostfolio/ui/accounts-table', () => ({
  GfAccountsTableComponent: class {}
}));

jest.mock('@ghostfolio/ui/fab', () => ({
  GfFabComponent: class {}
}));

describe('GfAccountsPageComponent', () => {
  let accountsResponse$: Subject<AccountsResponse>;
  let fixture: ComponentFixture<GfAccountsPageComponent>;
  let stateChanged$: Subject<{ user: User }>;

  const user = {
    accounts: [{ id: 'account-1' }],
    permissions: [],
    scopes: [],
    settings: { isRestrictedView: false }
  } as unknown as User;

  function getHeading() {
    return (fixture.nativeElement as HTMLElement)
      .querySelector('h1')
      .textContent.trim();
  }

  function respondWith(accounts: Partial<AccountWithValue>[]) {
    accountsResponse$.next({
      accounts: accounts as AccountWithValue[],
      activitiesCount: 0,
      totalBalanceInBaseCurrency: 0,
      totalDividendInBaseCurrency: 0,
      totalInterestInBaseCurrency: 0,
      totalValueInBaseCurrency: 0
    } as AccountsResponse);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    accountsResponse$ = new Subject();
    stateChanged$ = new Subject();

    await TestBed.configureTestingModule({
      imports: [GfAccountsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: DataService,
          useValue: { fetchAccounts: () => accountsResponse$ }
        },
        {
          provide: ImpersonationStorageService,
          useValue: { onChangeHasImpersonation: () => of(null) }
        },
        {
          provide: UserService,
          useValue: { getFilters: () => [], stateChanged: stateChanged$ }
        }
      ]
    })
      .overrideComponent(GfAccountsPageComponent, {
        set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
      })
      .compileComponents();

    fixture = TestBed.createComponent(GfAccountsPageComponent);
    fixture.detectChanges();

    stateChanged$.next({ user });
    fixture.detectChanges();
  });

  it('should hide the count while the accounts are loading', () => {
    expect(getHeading()).toBe('Accounts');
  });

  it('should show the number of accounts once they are loaded', () => {
    respondWith([
      { id: 'account-1' },
      { id: 'account-2' },
      { id: 'account-3' }
    ]);

    expect(getHeading()).toBe('Accounts (3)');
  });

  it('should show a count of zero when there are no accounts', () => {
    respondWith([]);

    expect(getHeading()).toBe('Accounts (0)');
  });
});
