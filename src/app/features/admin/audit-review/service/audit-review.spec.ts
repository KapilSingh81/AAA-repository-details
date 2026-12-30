import { TestBed } from '@angular/core/testing';

import { AuditReviewService } from './audit-review';

describe('AuditReviewService', () => {
  let service: AuditReviewService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuditReviewService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
