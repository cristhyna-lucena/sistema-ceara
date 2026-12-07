# Dicionário técnico dos dados

Gerado de `apps/api/prisma/schema.prisma`. Não contém dados ou segredos. As migrations definem também índices parciais, checks e triggers; consultar os arquivos SQL para essas proteções. Campos de relação não são colunas adicionais.

## users (User)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| name | name | String | Obrigatório |
| email | email | String | Obrigatório |
| passwordHash | password_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| context | context | AccountContext | Obrigatório |
| active | active | Boolean | Obrigatório |
| authzVersion | authz_version | Int | Obrigatório |
| failedAttempts | failed_attempts | Int | Obrigatório |
| lockedUntil | locked_until | DateTime? | Opcional |
| emailVerifiedAt | email_verified_at | DateTime? | Opcional |
| phoneEncrypted | phone_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| createdAt | created_at | DateTime | Obrigatório |
| updatedAt | updated_at | DateTime | Obrigatório |
| roles | Relação | UserRole[] | Lista; Consultar @relation no schema |
| roleGrants | Relação | UserRole[] | Lista; Consultar @relation no schema |
| createdRoles | Relação | Role[] | Lista; Consultar @relation no schema |
| permissionGrants | Relação | RolePermission[] | Lista; Consultar @relation no schema |
| sessions | Relação | AuthSession[] | Lista; Consultar @relation no schema |
| mfa | Relação | MfaCredential[] | Lista; Consultar @relation no schema |
| tokens | Relação | AuthToken[] | Lista; Consultar @relation no schema |
| actingSessions | Relação | ImpersonationSession[] | Lista; Consultar @relation no schema |
| targetSessions | Relação | ImpersonationSession[] | Lista; Consultar @relation no schema |
| links | Relação | BeneficiaryLink[] | Lista; Consultar @relation no schema |
| verifiedLinks | Relação | BeneficiaryLink[] | Lista; Consultar @relation no schema |
| uploads | Relação | File[] | Lista; Consultar @relation no schema |
| applications | Relação | Application[] | Lista; Consultar @relation no schema |
| assignedApplications | Relação | Application[] | Lista; Consultar @relation no schema |
| applicationEvents | Relação | ApplicationEvent[] | Lista; Consultar @relation no schema |
| complements | Relação | ComplementRequest[] | Lista; Consultar @relation no schema |
| acceptances | Relação | LegalAcceptance[] | Lista; Consultar @relation no schema |
| requestedBadges | Relação | Badge[] | Lista; Consultar @relation no schema |
| deliveredBadges | Relação | Badge[] | Lista; Consultar @relation no schema |
| devices | Relação | DeviceToken[] | Lista; Consultar @relation no schema |
| notifications | Relação | Notification[] | Lista; Consultar @relation no schema |
| auditActions | Relação | AuditEvent[] | Lista; Consultar @relation no schema |
| auditEffective | Relação | AuditEvent[] | Lista; Consultar @relation no schema |
| settings | Relação | Setting[] | Lista; Consultar @relation no schema |
| createdBeneficiaries | Relação | Beneficiary[] | Lista; Consultar @relation no schema |
| commandReceipts | Relação | CommandReceipt[] | Lista; Consultar @relation no schema |

## auth_sessions (AuthSession)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| tokenHash | token_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| csrfHash | csrf_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| refreshHash | refresh_hash | String? | Opcional; Hash/referência; não é credencial em texto |
| audience | audience | String | Obrigatório |
| accessExpiresAt | access_expires_at | DateTime? | Opcional |
| refreshTokens | Relação | MobileRefreshToken[] | Lista; Consultar @relation no schema |
| authzVersion | authz_version | Int | Obrigatório |
| expiresAt | expires_at | DateTime | Obrigatório |
| revokedAt | revoked_at | DateTime? | Opcional |
| stepUpAt | step_up_at | DateTime? | Opcional |
| mfaVerifiedAt | mfa_verified_at | DateTime? | Opcional |
| lastSeenAt | last_seen_at | DateTime | Obrigatório |
| createdAt | created_at | DateTime | Obrigatório |
| ip | ip | String? | Opcional |
| userAgent | user_agent | String? | Opcional |
| impersonations | Relação | ImpersonationSession[] | Lista; Consultar @relation no schema |
| devices | Relação | DeviceToken[] | Lista; Consultar @relation no schema |

## mobile_refresh_tokens (MobileRefreshToken)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| sessionId | session_id | String | Obrigatório |
| session | Relação | AuthSession | Obrigatório; Consultar @relation no schema |
| tokenHash | token_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| usedAt | used_at | DateTime? | Opcional |
| createdAt | created_at | DateTime | Obrigatório |

## roles (Role)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| code | code | String | Obrigatório |
| name | name | String | Obrigatório |
| description | description | String? | Opcional |
| active | active | Boolean | Obrigatório |
| protected | protected | Boolean | Obrigatório |
| createdBy | created_by | String? | Opcional |
| creator | Relação | User? | Opcional; Consultar @relation no schema |
| users | Relação | UserRole[] | Lista; Consultar @relation no schema |
| permissions | Relação | RolePermission[] | Lista; Consultar @relation no schema |
| createdAt | created_at | DateTime | Obrigatório |
| updatedAt | updated_at | DateTime | Obrigatório |

## permissions (Permission)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| code | code | String | Obrigatório |
| resource | resource | String | Obrigatório |
| action | action | String | Obrigatório |
| description | description | String | Obrigatório |
| sensitive | sensitive | Boolean | Obrigatório |
| roles | Relação | RolePermission[] | Lista; Consultar @relation no schema |

## user_roles (UserRole)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| roleId | role_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| role | Relação | Role | Obrigatório; Consultar @relation no schema |
| grantedBy | granted_by | String? | Opcional |
| grantor | Relação | User? | Opcional; Consultar @relation no schema |
| grantedAt | granted_at | DateTime | Obrigatório |
| revokedAt | revoked_at | DateTime? | Opcional |

## role_permissions (RolePermission)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| roleId | role_id | String | Obrigatório |
| permissionId | permission_id | String | Obrigatório |
| scope | scope | Scope | Obrigatório |
| grantedBy | granted_by | String? | Opcional |
| grantor | Relação | User? | Opcional; Consultar @relation no schema |
| role | Relação | Role | Obrigatório; Consultar @relation no schema |
| permission | Relação | Permission | Obrigatório; Consultar @relation no schema |

## mfa_credentials (MfaCredential)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| secretEncrypted | secret_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| lastAcceptedStep | last_accepted_step | Int | Obrigatório |
| createdAt | created_at | DateTime | Obrigatório |
| enabledAt | enabled_at | DateTime? | Opcional |
| revokedAt | revoked_at | DateTime? | Opcional |

## impersonation_sessions (ImpersonationSession)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| actorId | actor_id | String | Obrigatório |
| targetId | target_id | String | Obrigatório |
| parentSessionId | parent_session_id | String | Obrigatório |
| actor | Relação | User | Obrigatório; Consultar @relation no schema |
| target | Relação | User | Obrigatório; Consultar @relation no schema |
| parent | Relação | AuthSession | Obrigatório; Consultar @relation no schema |
| reason | reason | String | Obrigatório |
| ticketRef | ticket_ref | String? | Opcional |
| tokenJtiHash | token_jti_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| startedAt | started_at | DateTime | Obrigatório |
| expiresAt | expires_at | DateTime | Obrigatório |
| endedAt | ended_at | DateTime? | Opcional |
| endReason | end_reason | String? | Opcional |
| events | Relação | AuditEvent[] | Lista; Consultar @relation no schema |

## auth_tokens (AuthToken)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| kind | kind | TokenKind | Obrigatório |
| tokenHash | token_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| expiresAt | expires_at | DateTime | Obrigatório |
| usedAt | used_at | DateTime? | Opcional |

## beneficiaries (Beneficiary)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| createdBy | created_by | String? | Opcional |
| creator | Relação | User? | Opcional; Consultar @relation no schema |
| version | version | Int | Obrigatório |
| fullNameEncrypted | full_name_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| socialNameEncrypted | social_name_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| birthDateEncrypted | birth_date_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| cpfHash | cpf_hash | String? | Opcional; Hash/referência; não é credencial em texto |
| cpfEncrypted | cpf_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| addressEncrypted | address_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| contactEncrypted | contact_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| archivedAt | archived_at | DateTime? | Opcional |
| createdAt | created_at | DateTime | Obrigatório |
| updatedAt | updated_at | DateTime | Obrigatório |
| links | Relação | BeneficiaryLink[] | Lista; Consultar @relation no schema |
| applications | Relação | Application[] | Lista; Consultar @relation no schema |
| cards | Relação | Card[] | Lista; Consultar @relation no schema |

## beneficiary_links (BeneficiaryLink)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| beneficiaryId | beneficiary_id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| beneficiary | Relação | Beneficiary | Obrigatório; Consultar @relation no schema |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| kind | kind | LinkKind | Obrigatório |
| status | status | LinkStatus | Obrigatório |
| evidenceFileId | evidence_file_id | String? | Opcional |
| evidence | Relação | File? | Opcional; Consultar @relation no schema |
| verifiedBy | verified_by | String? | Opcional |
| verifiedAt | verified_at | DateTime? | Opcional |
| decisionReasonEncrypted | decision_reason_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| verifier | Relação | User? | Opcional; Consultar @relation no schema |
| revokedAt | revoked_at | DateTime? | Opcional |
| createdAt | created_at | DateTime | Obrigatório |
| updatedAt | updated_at | DateTime | Obrigatório |

## files (File)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| uploadedBy | uploaded_by | String | Obrigatório |
| uploader | Relação | User | Obrigatório; Consultar @relation no schema |
| storageKey | storage_key | String | Obrigatório |
| originalNameEncrypted | original_name_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| mime | mime | String | Obrigatório |
| sizeBytes | size_bytes | BigInt | Obrigatório |
| sha256 | sha256 | String | Obrigatório |
| scanStatus | scan_status | ScanStatus | Obrigatório |
| createdAt | created_at | DateTime | Obrigatório |
| documents | Relação | ApplicationDocument[] | Lista; Consultar @relation no schema |
| evidenceLinks | Relação | BeneficiaryLink[] | Lista; Consultar @relation no schema |
| templateAssets | Relação | CardTemplate[] | Lista; Consultar @relation no schema |
| pdfCards | Relação | Card[] | Lista; Consultar @relation no schema |
| imageCards | Relação | Card[] | Lista; Consultar @relation no schema |
| receipts | Relação | Badge[] | Lista; Consultar @relation no schema |

## document_types (DocumentType)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| code | code | String | Obrigatório |
| label | label | String | Obrigatório |
| required | required | Boolean | Obrigatório |
| active | active | Boolean | Obrigatório |
| allowedMimes | allowed_mimes | String[] | Lista |
| maxBytes | max_bytes | BigInt | Obrigatório |
| documents | Relação | ApplicationDocument[] | Lista; Consultar @relation no schema |

## applications (Application)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| beneficiaryId | beneficiary_id | String | Obrigatório |
| requesterId | requester_id | String | Obrigatório |
| assignedTo | assigned_to | String? | Opcional |
| beneficiary | Relação | Beneficiary | Obrigatório; Consultar @relation no schema |
| requester | Relação | User | Obrigatório; Consultar @relation no schema |
| assignee | Relação | User? | Opcional; Consultar @relation no schema |
| protocol | protocol | String? | Opcional |
| status | status | ApplicationStatus | Obrigatório |
| version | version | Int | Obrigatório |
| submissionNumber | submission_number | Int | Obrigatório |
| submittedAt | submitted_at | DateTime? | Opcional |
| formSnapshotEncrypted | form_snapshot_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| createdAt | created_at | DateTime | Obrigatório |
| updatedAt | updated_at | DateTime | Obrigatório |
| versions | Relação | ApplicationVersion[] | Lista; Consultar @relation no schema |
| documents | Relação | ApplicationDocument[] | Lista; Consultar @relation no schema |
| events | Relação | ApplicationEvent[] | Lista; Consultar @relation no schema |
| complements | Relação | ComplementRequest[] | Lista; Consultar @relation no schema |
| card | Relação | Card? | Opcional; Consultar @relation no schema |
| notifications | Relação | Notification[] | Lista; Consultar @relation no schema |
| sourceCardId | source_card_id | String? | Opcional |
| requestKind | request_kind | String | Obrigatório |
| sourceCard | Relação | Card? | Opcional; Consultar @relation no schema |

## application_versions (ApplicationVersion)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| applicationId | application_id | String | Obrigatório |
| application | Relação | Application | Obrigatório; Consultar @relation no schema |
| version | version | Int | Obrigatório |
| snapshotEncrypted | snapshot_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| submittedAt | submitted_at | DateTime | Obrigatório |

## application_documents (ApplicationDocument)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| applicationId | application_id | String | Obrigatório |
| documentTypeId | document_type_id | String | Obrigatório |
| fileId | file_id | String | Obrigatório |
| application | Relação | Application | Obrigatório; Consultar @relation no schema |
| documentType | Relação | DocumentType | Obrigatório; Consultar @relation no schema |
| file | Relação | File | Obrigatório; Consultar @relation no schema |
| version | version | Int | Obrigatório |
| reviewStatus | review_status | ReviewStatus | Obrigatório |
| noteEncrypted | note_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |

## application_events (ApplicationEvent)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| applicationId | application_id | String | Obrigatório |
| actorId | actor_id | String | Obrigatório |
| application | Relação | Application | Obrigatório; Consultar @relation no schema |
| actor | Relação | User | Obrigatório; Consultar @relation no schema |
| action | action | String | Obrigatório |
| fromStatus | from_status | ApplicationStatus? | Opcional |
| toStatus | to_status | ApplicationStatus? | Opcional |
| reasonEncrypted | reason_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| occurredAt | occurred_at | DateTime | Obrigatório |

## complement_requests (ComplementRequest)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| applicationId | application_id | String | Obrigatório |
| reviewerId | reviewer_id | String | Obrigatório |
| application | Relação | Application | Obrigatório; Consultar @relation no schema |
| reviewer | Relação | User | Obrigatório; Consultar @relation no schema |
| instructionsEncrypted | instructions_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| items | items | Json | Obrigatório |
| status | status | ComplementStatus | Obrigatório |
| responseEncrypted | response_encrypted | String? | Opcional; Conteúdo cifrado; requer chave original |
| respondedAt | responded_at | DateTime? | Opcional |

## legal_versions (LegalVersion)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| kind | kind | LegalKind | Obrigatório |
| version | version | Int | Obrigatório |
| content | content | String | Obrigatório |
| sha256 | sha256 | String | Obrigatório |
| publishedAt | published_at | DateTime | Obrigatório |
| acceptances | Relação | LegalAcceptance[] | Lista; Consultar @relation no schema |

## legal_acceptances (LegalAcceptance)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| legalVersionId | legal_version_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| legalVersion | Relação | LegalVersion | Obrigatório; Consultar @relation no schema |
| acceptedAt | accepted_at | DateTime | Obrigatório |

## card_templates (CardTemplate)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| version | version | Int | Obrigatório |
| layout | layout | Json | Obrigatório |
| active | active | Boolean | Obrigatório |
| assetFileId | asset_file_id | String? | Opcional |
| asset | Relação | File? | Opcional; Consultar @relation no schema |
| cards | Relação | Card[] | Lista; Consultar @relation no schema |

## cards (Card)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| beneficiaryId | beneficiary_id | String | Obrigatório |
| applicationId | application_id | String | Obrigatório |
| templateId | template_id | String | Obrigatório |
| beneficiary | Relação | Beneficiary | Obrigatório; Consultar @relation no schema |
| application | Relação | Application | Obrigatório; Consultar @relation no schema |
| template | Relação | CardTemplate | Obrigatório; Consultar @relation no schema |
| number | number | String | Obrigatório |
| lifecycleRequests | Relação | Application[] | Lista; Consultar @relation no schema |
| version | version | Int | Obrigatório |
| status | status | CardStatus | Obrigatório |
| issuedAt | issued_at | DateTime? | Opcional |
| validUntil | valid_until | DateTime? | Opcional |
| snapshotEncrypted | snapshot_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| pdfFileId | pdf_file_id | String? | Opcional |
| imageFileId | image_file_id | String? | Opcional |
| pdf | Relação | File? | Opcional; Consultar @relation no schema |
| image | Relação | File? | Opcional; Consultar @relation no schema |
| verificationTokenHash | verification_token_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| verificationTokenEncrypted | verification_token_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| previousCardId | previous_card_id | String? | Opcional |
| previous | Relação | Card? | Opcional; Consultar @relation no schema |
| successors | Relação | Card[] | Lista; Consultar @relation no schema |
| badges | Relação | Badge[] | Lista; Consultar @relation no schema |

## badges (Badge)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| cardId | card_id | String | Obrigatório |
| card | Relação | Card | Obrigatório; Consultar @relation no schema |
| status | status | BadgeStatus | Obrigatório |
| requestedBy | requested_by | String | Obrigatório |
| requester | Relação | User | Obrigatório; Consultar @relation no schema |
| requestedAt | requested_at | DateTime | Obrigatório |
| deliveredBy | delivered_by | String? | Opcional |
| deliverer | Relação | User? | Opcional; Consultar @relation no schema |
| deliveredAt | delivered_at | DateTime? | Opcional |
| receiptFileId | receipt_file_id | String? | Opcional |
| receipt | Relação | File? | Opcional; Consultar @relation no schema |
| cancellationReason | cancellation_reason | String? | Opcional |

## device_tokens (DeviceToken)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| platform | platform | Platform | Obrigatório |
| tokenEncrypted | token_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| tokenHash | token_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| revokedAt | revoked_at | DateTime? | Opcional |
| sessionId | session_id | String? | Opcional |
| session | Relação | AuthSession? | Opcional; Consultar @relation no schema |
| projectId | project_id | String? | Opcional |
| registeredAt | registered_at | DateTime | Obrigatório |
| deliveries | Relação | PushDelivery[] | Lista; Consultar @relation no schema |

## push_deliveries (PushDelivery)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| notificationId | notification_id | String | Obrigatório |
| notification | Relação | Notification | Obrigatório; Consultar @relation no schema |
| deviceId | device_id | String | Obrigatório |
| device | Relação | DeviceToken | Obrigatório; Consultar @relation no schema |
| sessionId | session_id | String | Obrigatório |
| status | status | String | Obrigatório |
| attempts | attempts | Int | Obrigatório |
| receiptChecks | receipt_checks | Int | Obrigatório |
| ticketId | ticket_id | String? | Opcional |
| nextRunAt | next_run_at | DateTime | Obrigatório |
| leaseUntil | lease_until | DateTime? | Opcional |
| createdAt | created_at | DateTime | Obrigatório |

## notifications (Notification)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| type | type | String | Obrigatório |
| title | title | String | Obrigatório |
| body | body | String | Obrigatório |
| applicationId | application_id | String? | Opcional |
| application | Relação | Application? | Opcional; Consultar @relation no schema |
| readAt | read_at | DateTime? | Opcional |
| createdAt | created_at | DateTime | Obrigatório |
| deliveries | Relação | PushDelivery[] | Lista; Consultar @relation no schema |

## jobs (Job)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| kind | kind | JobKind | Obrigatório |
| dedupeKey | dedupe_key | String | Obrigatório |
| payload | payload | Json | Obrigatório |
| status | status | JobStatus | Obrigatório |
| attempts | attempts | Int | Obrigatório |
| nextRunAt | next_run_at | DateTime | Obrigatório |
| leaseUntil | lease_until | DateTime? | Opcional |
| lastError | last_error | String? | Opcional |

## audit_events (AuditEvent)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| actorId | actor_id | String? | Opcional |
| effectiveUserId | effective_user_id | String? | Opcional |
| impersonationId | impersonation_id | String? | Opcional |
| actor | Relação | User? | Opcional; Consultar @relation no schema |
| effective | Relação | User? | Opcional; Consultar @relation no schema |
| impersonation | Relação | ImpersonationSession? | Opcional; Consultar @relation no schema |
| action | action | String | Obrigatório |
| entityType | entity_type | String? | Opcional |
| entityId | entity_id | String? | Opcional |
| result | result | String | Obrigatório |
| correlationId | correlation_id | String | Obrigatório |
| occurredAt | occurred_at | DateTime | Obrigatório |
| metadata | metadata | Json? | Opcional |

## settings (Setting)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| key | key | String | Obrigatório |
| value | value | Json | Obrigatório |
| updatedBy | updated_by | String? | Opcional |
| updater | Relação | User? | Opcional; Consultar @relation no schema |
| updatedAt | updated_at | DateTime | Obrigatório |

## rate_limits (RateLimit)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| key | key | String | Obrigatório |
| count | count | Int | Obrigatório |
| expiresAt | expires_at | DateTime | Obrigatório |

## command_receipts (CommandReceipt)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| userId | user_id | String | Obrigatório |
| user | Relação | User | Obrigatório; Consultar @relation no schema |
| action | action | String | Obrigatório |
| entityId | entity_id | String | Obrigatório |
| key | key | String | Obrigatório |
| bodyHash | body_hash | String | Obrigatório; Hash/referência; não é credencial em texto |
| result | result | Json | Obrigatório |
| createdAt | created_at | DateTime | Obrigatório |

## outbound_emails (OutboundEmail)

| Campo | Coluna SQL ou relação | Tipo Prisma | Observação |
|---|---|---|---|
| id | id | String | Obrigatório |
| recipientEncrypted | recipient_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| bodyEncrypted | body_encrypted | String | Obrigatório; Conteúdo cifrado; requer chave original |
| subject | subject | String | Obrigatório |
| sentAt | sent_at | DateTime? | Opcional |
| createdAt | created_at | DateTime | Obrigatório |

## Recuperação e portabilidade

O pacote de código não contém dados. A transferência dos dados requer banco, objetos privados e chaves originais protegidos e coerentes no mesmo ponto de recuperação. O ensaio sintético de `npm run test:restore` confere esquema, proteções, metadados, objeto cifrado, integridade, chave original e negação de acesso anônimo. Não constitui backup do banco real nem mede RPO/RTO de produção.
