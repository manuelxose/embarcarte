import type { Localized } from './content.types';

/**
 * MC-26 bilingual copy for the internal transaction preview.
 *
 * Claim discipline (inherited from MC-03/MC-14 and the MC-20 claims guard): no
 * price, no availability, no certification, no compatibility promise and no
 * guarantee. Every sentence about the commercial path says it is refused,
 * synthetic, unverified or blocked — because it is.
 *
 * Presentation only: every state, transition and refusal code is read from the
 * transaction domain (`src/app/marea-commerce/`). Nothing here is a second
 * authority.
 */
const l = (es: string, en: string): Localized => ({ es, en });

export const PAYMENTS_LABELS = {
  heading: l(
    'Transacciones de prueba: pago, factura y suscripción',
    'Test transactions: payment, invoice and subscription',
  ),
  kicker: l('Herramienta interna · MC-26', 'Internal tool · MC-26'),
  intro: l(
    'Esta pantalla inspecciona el dominio de transacciones de MC-26: elegibilidad de compra, máquina de estados de pago, verificación de webhooks, ciclo de factura y ciclo de suscripción. Todo es sintético y de prueba. No existe proveedor real, no se mueve dinero, no se emite ninguna factura legal y no se activa ninguna suscripción real.',
    'This screen inspects the MC-26 transaction domain: checkout eligibility, the payment state machine, webhook verification, the invoice lifecycle and the subscription lifecycle. Everything is synthetic and test-only. No live provider exists, no money moves, no legal invoice is issued and no real subscription is activated.',
  ),
  bannerClassification: l(
    'SINTÉTICO / SOLO PRUEBAS — NO ESTÁ A LA VENTA · SYNTHETIC / TEST ONLY — NOT FOR SALE',
    'SYNTHETIC / TEST ONLY — NOT FOR SALE · SINTÉTICO / SOLO PRUEBAS — NO ESTÁ A LA VENTA',
  ),
  bannerDetail: l(
    'Dominio de transacciones interno con datos sintéticos. Ningún objetivo del catálogo es pedible, no hay campo de tarjeta y no hay ninguna acción de pago ni de pedido real.',
    'Internal transaction domain with synthetic data. No catalogue target is orderable, there is no card field and there is no real payment or order action.',
  ),
  previewLabel: l('Vista previa interna no publicada', 'Internal unpublished preview'),
  skipLink: l('Saltar al contenido de la vista previa', 'Skip to preview content'),
  provisionalBrand: l(
    'MAREA es una marca propuesta · identidad no adoptada · uso público NO_GO',
    'MAREA is a proposed brand · identity not adopted · public use NO_GO',
  ),

  limitsHeading: l('Límites de esta pantalla', 'Limits of this screen'),
  limitNoLiveProvider: l(
    'No hay ningún proveedor de pago conectado: el único adaptador es offline, determinista y no realiza ninguna llamada de red.',
    'No payment provider is connected: the only adapter is offline, deterministic and makes no network call.',
  ),
  limitNoCardData: l(
    'No se recoge, se muestra ni se transmite ningún dato de tarjeta, CVV o banda magnética. El modelo es alojado y tokenizado, y el adaptador sólo referencia un token sintético.',
    'No card, CVV or magnetic-stripe data is collected, displayed or transmitted. The model is hosted and tokenized, and the adapter only references a synthetic token.',
  ),
  limitNoRealOrder: l(
    'No existe botón, formulario ni enlace que cree un pedido, capture un pago o confirmе una compra. Esta pantalla sólo inspecciona estados derivados.',
    'No button, form or link creates an order, captures a payment or confirms a purchase. This screen only inspects derived states.',
  ),
  limitNoDurableStore: l(
    'No hay base de datos durable ni cuenta de cliente: los registros de prueba son estructuras en memoria y no se persisten.',
    'There is no durable database and no customer account: test records are in-memory structures and are not persisted.',
  ),
  limitGatesOpen: l(
    'Las puertas externas siguen abiertas. Un resultado interno correcto no cierra GATE-PAYMENTS ni ninguna otra puerta.',
    'The external gates remain open. A passing internal result closes neither GATE-PAYMENTS nor any other gate.',
  ),

  eligibilityHeading: l(
    'Elegibilidad de compra del catálogo real',
    'Checkout eligibility for the real catalogue',
  ),
  eligibilityIntro: l(
    'La elegibilidad se evalúa con el motor del dominio, que a su vez lee el motor de preparación de MC-25 como única fuente de pedibilidad. Cada edición canónica y cada paquete se evalúa en contexto PRODUCTION: la pantalla no inventa un contexto de prueba para un identificador de producto.',
    'Eligibility is evaluated by the domain engine, which reads the MC-25 readiness engine as the only source of orderability. Every canonical edition and every bundle is evaluated in the PRODUCTION context: the screen does not invent a test context for a product identifier.',
  ),
  eligibilityVerdict: l(
    'NINGÚN OBJETIVO DEL CATÁLOGO ES ELEGIBLE',
    'NO CATALOGUE TARGET IS ELIGIBLE',
  ),
  eligibilityExplanation: l(
    'Todos los objetivos reales se rechazan con el código NOT_ORDERABLE y los motivos de preparación que devuelve el motor. La preparación comercial no es una oferta ni una autorización de venta.',
    'Every real target is refused with the code NOT_ORDERABLE and the readiness reasons returned by the engine. Commercial readiness is not an offer and not a sales authorization.',
  ),
  factCatalogueTargets: l('Objetivos del catálogo evaluados', 'Catalogue targets evaluated'),
  factEligibleTargets: l('Objetivos elegibles', 'Eligible targets'),
  factReadinessVersion: l('Versión del motor de preparación', 'Readiness engine version'),
  factRefusalCodeList: l('Códigos de rechazo del motor de compra', 'Checkout engine refusal codes'),
  tableCaptionEligibility: l(
    'Elegibilidad de compra por objetivo del catálogo',
    'Checkout eligibility per catalogue target',
  ),
  colTarget: l('Objetivo', 'Target'),
  colKind: l('Tipo', 'Kind'),
  colFamily: l('Familia', 'Family'),
  colEligible: l('Elegible', 'Eligible'),
  colCode: l('Código', 'Code'),
  colReasons: l('Motivos de preparación', 'Readiness reasons'),
  kindEdition: l('Edición canónica', 'Canonical edition'),
  kindBundle: l('Paquete', 'Bundle'),
  eligibilityNo: l('NO', 'NO'),
  eligibilityNoReasons: l('Sin motivos devueltos', 'No reasons returned'),
  eligibilityFamilyNone: l('—', '—'),

  testNamespaceHeading: l(
    'Espacio de nombres sintético MC26-TESTONLY-',
    'Synthetic MC26-TESTONLY- namespace',
  ),
  testNamespaceIntro: l(
    'Los objetivos sintéticos viven en un registro congelado y separado. Sólo son elegibles en contexto TEST, nunca son productos y no llevan ningún significado comercial. En contexto PRODUCTION se rechazan con TEST_TARGET_IN_PRODUCTION_CONTEXT; un identificador desconocido se rechaza con UNKNOWN_TARGET.',
    'Synthetic targets live in a separate frozen registry. They are eligible only in the TEST context, they are never products and they carry no commercial meaning. In the PRODUCTION context they are refused with TEST_TARGET_IN_PRODUCTION_CONTEXT; an unknown identifier is refused with UNKNOWN_TARGET.',
  ),
  tableCaptionTestNamespace: l(
    'Objetivos sintéticos de prueba y contexto de ejecución',
    'Synthetic test targets and runtime context',
  ),
  colTargetId: l('Identificador', 'Identifier'),
  colTestContext: l('Contexto TEST', 'TEST context'),
  colProductionContext: l('Contexto PRODUCTION', 'PRODUCTION context'),
  testEligible: l(
    'Elegible sólo como objetivo sintético de prueba',
    'Eligible only as a synthetic test target',
  ),
  testNotProduct: l(
    'No es un producto ni un SKU comercial',
    'It is not a product and not a commercial SKU',
  ),
  unknownTargetLabel: l(
    'Identificador fuera de todo registro',
    'Identifier outside every registry',
  ),
  unknownTargetValue: l('MC26-NOT-A-REGISTERED-TARGET', 'MC26-NOT-A-REGISTERED-TARGET'),
  unknownTargetResult: l(
    'Se rechaza; nunca se aplica un valor por defecto',
    'Refused; no default is ever applied',
  ),
  testTargetCount: l('Objetivos sintéticos registrados', 'Synthetic targets registered'),
  realOrdersCreatable: l('Pedidos reales creables', 'Real orders creatable'),
  realOrdersNo: l('No', 'No'),

  adapterHeading: l('Selección de adaptador de proveedor', 'Provider adapter selection'),
  adapterIntro: l(
    'El contrato de proveedor es una interfaz alojada/tokenizada sin cliente real. La fábrica de adaptadores se ha ejecutado para cada combinación: el adaptador offline sólo se selecciona en contexto TEST y la selección HOSTED se rechaza porque no existe ningún cliente de proveedor.',
    'The provider contract is a hosted/tokenized interface with no live client. The adapter factory was executed for each combination: the offline adapter is selected only in the TEST context and the HOSTED selection is refused because no provider client exists.',
  ),
  tableCaptionAdapter: l(
    'Resultado de la selección de adaptador por contexto',
    'Adapter selection result per context',
  ),
  colSelection: l('Selección', 'Selection'),
  colContext: l('Contexto', 'Context'),
  colAdapterResult: l('Resultado', 'Result'),
  colAdapterCode: l('Código o adaptador', 'Code or adapter'),
  contextTest: l('TEST (prueba)', 'TEST (test)'),
  contextProduction: l('PRODUCTION (producción)', 'PRODUCTION (production)'),
  selectionOffline: l('Adaptador offline de prueba', 'Offline test adapter'),
  selectionHosted: l('Proveedor alojado real', 'Live hosted provider'),
  adapterSelected: l('SELECCIONADO', 'SELECTED'),
  adapterRefused: l('RECHAZADO', 'REFUSED'),
  adapterFactsHeading: l('Hechos del adaptador', 'Adapter facts'),
  factAdapterId: l('Identificador del adaptador', 'Adapter identifier'),
  factAdapterNetwork: l('Capacidad de red', 'Network capability'),
  factAdapterNetworkCalls: l('Llamadas de red realizadas', 'Network calls made'),
  factAdapterProduction: l('Seleccionable en producción', 'Selectable in production'),
  adapterNoNetwork: l('Sin red (false)', 'No network (false)'),
  adapterZeroCalls: l('0', '0'),
  adapterProductionNo: l('No (false)', 'No (false)'),

  moneyHeading: l('Modelo de importes', 'Money model'),
  moneyIntro: l(
    'Los importes se representan sólo como unidades menores enteras con una divisa explícita. No se usa coma flotante y el importe enviado por el cliente nunca es autoritativo: se descarta y el servidor recalcula.',
    'Amounts are represented only as integer minor units with an explicit currency. Floating point is not used and a client-supplied amount is never authoritative: it is discarded and the server recomputes it.',
  ),
  factMoneyRepresentation: l('Representación', 'Representation'),
  factMoneyCurrency: l('Divisa explícita obligatoria', 'Explicit currency required'),
  factMoneyFloat: l('Coma flotante persistida', 'Persisted floating point'),
  moneyCodesHeading: l('Códigos de rechazo de importes', 'Money refusal codes'),
  clientAmountIgnored: l('Nota de resultado', 'Outcome note'),
  yes: l('Sí', 'Yes'),
  no: l('No', 'No'),

  paymentHeading: l('Máquina de estados de pago', 'Payment state machine'),
  paymentIntro: l(
    'Ocho estados y ocho transiciones legales. Cualquier otro par se rechaza con ILLEGAL_PAYMENT_TRANSITION. Sólo un evento verificado del proveedor puede avanzar hacia la captura: una redirección de éxito o una llamada desde el cliente se rechazan con FORGED_PAYMENT_CONFIRMATION.',
    'Eight states and eight legal transitions. Any other pair is refused with ILLEGAL_PAYMENT_TRANSITION. Only a verified provider event can advance toward capture: a success redirect or a client-side callback is refused with FORGED_PAYMENT_CONFIRMATION.',
  ),
  paymentStatesHeading: l('Estados de pago', 'Payment states'),
  tableCaptionPaymentStates: l(
    'Estados de la máquina de pago y su significado',
    'Payment machine states and meaning',
  ),
  colPaymentState: l('Estado', 'State'),
  colPaymentStateRole: l('Significado', 'Meaning'),
  paymentStateCheckoutPending: l(
    'Intención de pedido elegible; no existe sesión de proveedor.',
    'Eligible order intent; no provider session exists.',
  ),
  paymentStateSessionCreated: l(
    'Sesión alojada creada con un identificador sintético; sin datos de tarjeta.',
    'Hosted session created with a synthetic identifier; no card data.',
  ),
  paymentStateAuthorized: l(
    'Evento del proveedor: autorización correcta.',
    'Provider event: authorization succeeded.',
  ),
  paymentStateCaptured: l(
    'Evento del proveedor: fondos capturados. Es el único estado confirmado.',
    'Provider event: funds captured. It is the only confirmed state.',
  ),
  paymentStateFailed: l(
    'Evento del proveedor: rechazo o fallo.',
    'Provider event: declined or failed.',
  ),
  paymentStateCancelled: l(
    'Intención anulada o expirada; nunca confirmada.',
    'Intent voided or expired; never confirmed.',
  ),
  paymentStateRefunded: l(
    'Evento del proveedor: reembolso procesado. Estado terminal, sin segundo reembolso.',
    'Provider event: refund processed. Terminal state, no second refund.',
  ),
  paymentStateReconciliationRequired: l(
    'Evento desconocido, desordenado o con importe o divisa distintos: se enruta aquí y nunca se confirma.',
    'Unknown, out-of-order or amount/currency-mismatched event: routed here and never confirmed.',
  ),
  paymentTransitionsHeading: l('Transiciones legales', 'Legal transitions'),
  tableCaptionPaymentTransitions: l(
    'Tabla de transiciones legales de pago',
    'Legal payment transition table',
  ),
  colFrom: l('Desde', 'From'),
  colTo: l('Hasta', 'To'),
  colTrigger: l('Disparador', 'Trigger'),
  colVerifiedEvent: l('Evento verificado', 'Verified event'),
  verifiedRequired: l(
    'Sí — sólo un evento verificado del proveedor',
    'Yes — only a verified provider event',
  ),
  verifiedNotRequired: l(
    'No — operación interna o expiración de la intención',
    'No — internal operation or intent expiry',
  ),
  triggerCreateSession: l(
    'Crear sesión alojada, con clave de idempotencia',
    'Create hosted session, idempotency-keyed',
  ),
  triggerCancel: l('Cancelar o expirar la intención', 'Cancel or expire the intent'),
  triggerAuthorize: l('Proveedor: autorización', 'Provider: authorization'),
  triggerFail: l('Proveedor: fallo', 'Provider: failure'),
  triggerCapture: l(
    'Proveedor: captura con importe y divisa coincidentes',
    'Provider: capture with matching amount and currency',
  ),
  triggerRefund: l('Proveedor: reembolso', 'Provider: refund'),
  paymentInvariantsHeading: l('Invariantes', 'Invariants'),
  invCapturedOnly: l(
    'CAPTURED sólo se alcanza desde AUTHORIZED.',
    'CAPTURED is reachable only from AUTHORIZED.',
  ),
  invRefundedTerminal: l(
    'REFUNDED no tiene transición de salida: un segundo reembolso se rechaza con DOUBLE_REFUND_REJECTED.',
    'REFUNDED has no outgoing transition: a second refund is refused with DOUBLE_REFUND_REJECTED.',
  ),
  invFrozen: l(
    'Los registros de estado son inmutables; modificarlos se rechaza con MUTATION_REJECTED.',
    'State records are immutable; mutating one is refused with MUTATION_REJECTED.',
  ),
  paymentGuardsHeading: l('Rechazos garantizados', 'Guaranteed refusals'),
  tableCaptionPaymentRefusals: l(
    'Códigos de rechazo de la máquina de pago',
    'Payment machine refusal codes',
  ),
  colGuardMeaning: l('Qué rechaza', 'What it refuses'),
  guardUnknownState: l(
    'Un estado de pago que no pertenece al vocabulario.',
    'A payment state outside the vocabulary.',
  ),
  guardIllegalTransition: l(
    'Un par desde/hasta que no está en la tabla legal.',
    'A from/to pair that is not in the legal table.',
  ),
  guardMutation: l(
    'Un intento de modificar un registro de estado congelado.',
    'An attempt to mutate a frozen state record.',
  ),
  guardForged: l(
    'Una llamada desde el cliente, una redirección de éxito o un evento construido por el llamador —aunque declare verified: true— que afirma una confirmación sin llevar la prueba de procedencia que sólo acuña la reconciliación verificada.',
    'A client-side callback, a success redirect or a caller-built event — even one declaring verified: true — claiming confirmation without the provenance token that only the verified reconciliation path mints.',
  ),
  guardExpired: l(
    'Una confirmación para una intención de pago expirada.',
    'A confirmation for an expired payment intent.',
  ),
  guardDoubleRefund: l(
    'Un segundo reembolso sobre un pago ya reembolsado.',
    'A second refund on an already refunded payment.',
  ),
  paymentNoClientConfirm: l(
    'Esta pantalla no ejecuta ningún pago ni ofrece un control para confirmarlo: la función de confirmación desde el cliente no tiene rama de éxito y siempre devuelve FORGED_PAYMENT_CONFIRMATION.',
    'This screen executes no payment and offers no control to confirm one: the client confirmation function has no success branch and always returns FORGED_PAYMENT_CONFIRMATION.',
  ),
  provenanceProbeLabel: l(
    'Comprobación ejecutada sobre el dominio real, sin acuñar ningún evento verificado: evento construido por el llamador (aunque declare verified: true) y confirmación desde el cliente.',
    'Probe executed against the real domain without minting any verified event: a caller-built event (even one declaring verified: true) and a client-side confirmation.',
  ),
  paymentFactsHeading: l('Hechos del dominio de pago', 'Payment domain facts'),
  factPaymentStates: l('Estados', 'States'),
  factPaymentTransitions: l('Transiciones legales', 'Legal transitions'),
  factPaymentConfirmed: l('Estados confirmados', 'Confirmed states'),
  factPaymentTerminal: l('Estados terminales', 'Terminal states'),
  factPaymentReconciliation: l('Estado de reconciliación', 'Reconciliation state'),
  factPaymentImmutable: l('Registros inmutables', 'Immutable records'),

  webhookHeading: l('Verificación de webhooks', 'Webhook verification'),
  webhookIntro: l(
    'La verificación es determinista y falla cerrada: firma, frescura del sello de tiempo, detección de reenvío y unión con la transacción. La primera comprobación que falla corta el proceso; un evento válido pero descuadrado se enruta a RECONCILIATION_REQUIRED y nunca a un estado confirmado.',
    'Verification is deterministic and fail-closed: signature, timestamp freshness, replay detection and transaction binding. The first failing check short-circuits; a valid but mismatched event is routed to RECONCILIATION_REQUIRED and never to a confirmed state.',
  ),
  webhookOutcomesHeading: l(
    'Resultados de verificación y reconciliación',
    'Verification and reconciliation outcomes',
  ),
  tableCaptionWebhookOutcomes: l(
    'Resultados de la verificación de webhooks',
    'Webhook verification outcomes',
  ),
  colOutcome: l('Resultado', 'Outcome'),
  colOutcomeKind: l('Ámbito', 'Scope'),
  colOutcomeCodes: l('Códigos posibles', 'Possible codes'),
  webhookScopeVerification: l('Verificación', 'Verification'),
  webhookScopeReconciliation: l('Reconciliación', 'Reconciliation'),
  outcomeAccepted: l('Aplicado exactamente una vez.', 'Applied exactly once.'),
  outcomeDuplicate: l(
    'Identificador de evento repetido: se absorbe de forma idempotente y produce un solo efecto.',
    'Repeated event identifier: absorbed idempotently, producing a single effect.',
  ),
  outcomeRejected: l(
    'Fallo de firma, de frescura o de reenvío. Se rechaza.',
    'Signature, freshness or replay failure. Refused.',
  ),
  outcomeReconciliationRequired: l(
    'El evento no cuadra con la intención: se pone en cuarentena y nunca se confirma.',
    'The event does not match the intent: quarantined and never confirmed.',
  ),
  webhookOrderHeading: l('Orden de verificación', 'Verification order'),
  webhookOrderIntro: l(
    'El orden es fijo y la primera comprobación que falla detiene el proceso.',
    'The order is fixed and the first failing check stops the process.',
  ),
  stepSignature: l('1. Presencia y validez de la firma', '1. Signature presence and validity'),
  stepTimestamp: l(
    '2. Frescura del sello de tiempo, con tolerancia de reloj acotada en ambos sentidos',
    '2. Timestamp freshness, with two-sided bounded clock skew',
  ),
  stepReplay: l(
    '3. Reenvío: identificador ya visto con contenido distinto',
    '3. Replay: event id already seen with different content',
  ),
  stepBinding: l(
    '4. Unión con la transacción: intención, importe y divisa',
    '4. Transaction binding: intent, amount and currency',
  ),
  stepTransition: l(
    '5. Legalidad de la transición en el estado actual',
    '5. Transition legality in the current state',
  ),
  webhookSignatureHeading: l('Honestidad sobre la firma', 'Honesty about the signature'),
  webhookSignatureWarning: l(
    'La firma de prueba es un resumen determinista FNV-1a sobre una clave sintética que no es un secreto. No es un HMAC, no es criptográfica y no es un control de seguridad. Una integración real exigiría un secreto HMAC del proveedor, que MC-26 no tiene.',
    'The test signature is a deterministic FNV-1a digest over a synthetic key that is not a secret. It is not an HMAC, not cryptographic and not a security control. A real integration would require a provider HMAC secret, which MC-26 does not have.',
  ),
  factSignatureAlgorithm: l('Algoritmo de firma', 'Signature algorithm'),
  factSigningKeySecret: l('La clave de firma es un secreto', 'Signing key is a secret'),
  webhookSecretNo: l('No (false)', 'No (false)'),

  invoiceHeading: l('Ciclo de vida de la factura', 'Invoice lifecycle'),
  invoiceIntro: l(
    'El techo del ciclo es DRAFT. LEGALLY_ISSUED existe en el vocabulario pero no tiene ninguna transición de entrada: faltan identidad legal verificada, confirmación fiscal y una autoridad de numeración. No se inventa ningún número de factura, tipo de IVA ni identidad legal.',
    'The lifecycle ceiling is DRAFT. LEGALLY_ISSUED exists in the vocabulary but has no inbound transition: verified legal identity, tax confirmation and a numbering authority are all missing. No invoice number, VAT rate or legal identity is invented.',
  ),
  invoiceStatesHeading: l('Estados de factura', 'Invoice states'),
  tableCaptionInvoiceStates: l(
    'Estados de factura y alcanzabilidad',
    'Invoice states and reachability',
  ),
  colInvoiceState: l('Estado', 'State'),
  colReachable: l('Alcanzable en MC-26', 'Reachable in MC-26'),
  reachableYes: l('Sí', 'Yes'),
  reachableNo: l('No — sin transición de entrada', 'No — no inbound transition'),
  invoiceTransitionsHeading: l('Transiciones legales', 'Legal transitions'),
  tableCaptionInvoiceTransitions: l('Transiciones legales de factura', 'Legal invoice transitions'),
  colInvoiceTrigger: l('Disparador', 'Trigger'),
  invoiceTriggerDraft: l(
    'Crear un borrador a partir de una intención sintética',
    'Create a draft from a synthetic intent',
  ),
  invoiceCeiling: l(
    'Techo del ciclo de vida: DRAFT. El estado LEGALLY_ISSUED es inalcanzable por construcción.',
    'Lifecycle ceiling: DRAFT. The LEGALLY_ISSUED state is unreachable by construction.',
  ),
  invoiceBlockedByHeading: l(
    'Por qué no se emite una factura legal',
    'Why no legal invoice is issued',
  ),
  blockLegalIdentity: l(
    'No existe identidad legal verificada del vendedor (GATE-LEGAL-ENTITY abierta).',
    'No verified seller legal identity exists (GATE-LEGAL-ENTITY open).',
  ),
  blockTaxConfirmation: l(
    'No existe confirmación fiscal de IVA, OSS ni inversión del sujeto pasivo.',
    'No tax confirmation exists for VAT, OSS or reverse charge.',
  ),
  blockApprovedPrice: l(
    'No existe ningún precio aprobado: PRICE_APPROVED = NONE.',
    'No approved price exists: PRICE_APPROVED = NONE.',
  ),
  blockNumberingAuthority: l(
    'No existe autoridad de numeración de facturas.',
    'No invoice-numbering authority exists.',
  ),
  invoiceRefusalsHeading: l('Rechazos de factura', 'Invoice refusals'),
  tableCaptionInvoiceRefusals: l(
    'Códigos de rechazo del ciclo de factura',
    'Invoice lifecycle refusal codes',
  ),
  invoiceGuardLegal: l(
    'Cualquier intento de entrar en LEGALLY_ISSUED.',
    'Any attempt to enter LEGALLY_ISSUED.',
  ),
  invoiceGuardIdentity: l(
    'Una emisión sin identidad legal del vendedor.',
    'An issuance without the seller legal identity.',
  ),
  invoiceGuardIllegal: l(
    'Una transición distinta de PREVIEW a DRAFT.',
    'A transition other than PREVIEW to DRAFT.',
  ),
  accountingHeading: l(
    'Modelo de estado contable (almacén de prueba en memoria)',
    'Accounting-state model (in-memory test store)',
  ),
  accountingIntro: l(
    'Cuatro estados contables de prueba. Ningún asiento sale de este almacén en memoria: no hay base de datos durable ni libro legal.',
    'Four test accounting states. No entry leaves this in-memory store: there is no durable database and no legal ledger.',
  ),
  invoiceFactsHeading: l('Hechos del ciclo de factura', 'Invoice lifecycle facts'),
  factInvoiceStates: l('Estados', 'States'),
  factInvoiceCeiling: l('Techo', 'Ceiling'),
  factInvoiceLegallyIssued: l('LEGALLY_ISSUED alcanzable', 'LEGALLY_ISSUED reachable'),

  subscriptionHeading: l(
    'Ciclo de vida de la suscripción de prueba',
    'Test subscription lifecycle',
  ),
  subscriptionIntro: l(
    'El techo es una concesión de prueba sintética con base SYNTHETIC_TEST. Una suscripción real o una concesión real de derecho es inalcanzable: la facturación no está implementada, la compra no está autorizada y no existe ningún cargo recurrente real.',
    'The ceiling is a synthetic test grant with basis SYNTHETIC_TEST. A real subscription or a real entitlement grant is unreachable: billing is not implemented, checkout is not authorized and no live recurring charge exists.',
  ),
  subscriptionStatesHeading: l('Estados del ciclo de prueba', 'Test lifecycle states'),
  tableCaptionSubscriptionStates: l(
    'Estados de suscripción de prueba y alcanzabilidad',
    'Test subscription states and reachability',
  ),
  colSubscriptionState: l('Estado', 'State'),
  colSubscriptionRole: l('Significado', 'Meaning'),
  subscriptionStateDefined: l(
    'Suscripción de prueba definida para una intención sintética; sin facturación.',
    'Test subscription defined for a synthetic intent; no billing.',
  ),
  subscriptionStateGranted: l(
    'Concesión sintética de derecho (SYNTHETIC_TEST, synthetic = true). Es el techo.',
    'Synthetic entitlement grant (SYNTHETIC_TEST, synthetic = true). This is the ceiling.',
  ),
  subscriptionStateExpired: l('La concesión de prueba ha expirado.', 'The test grant has expired.'),
  subscriptionStateRevoked: l(
    'La concesión de prueba ha sido revocada.',
    'The test grant has been revoked.',
  ),
  subscriptionTransitionsHeading: l(
    'Transiciones legales de la suscripción de prueba',
    'Legal test-subscription transitions',
  ),
  tableCaptionSubscriptionTransitions: l(
    'Transiciones legales de suscripción de prueba',
    'Legal test subscription transitions',
  ),
  colSubscriptionTrigger: l('Disparador', 'Trigger'),
  subTriggerGrant: l(
    'Conceder un derecho sintético de prueba',
    'Grant a synthetic test entitlement',
  ),
  subTriggerExpire: l('Expirar la concesión de prueba', 'Expire the test grant'),
  subTriggerRevoke: l('Revocar la concesión de prueba', 'Revoke the test grant'),
  subscriptionUnreachableHeading: l('Estados inalcanzables', 'Unreachable states'),
  subscriptionUnreachableIntro: l(
    'Estos estados aparecen en la arquitectura como inalcanzables y el dominio no los exporta. Ninguna ruta de código puede producirlos.',
    'These states appear in the architecture as unreachable and the domain does not export them. No code path can produce them.',
  ),
  subscriptionInheritedHeading: l(
    'Vocabulario heredado de MC-16 (sólo lectura)',
    'MC-16 inherited vocabulary (read-only)',
  ),
  inheritedPlanLifecycle: l(
    'Ciclo del plan (ACTIVE prohibido)',
    'Plan lifecycle (ACTIVE prohibited)',
  ),
  inheritedBillingMode: l('Modo de facturación', 'Billing mode'),
  inheritedGrantStates: l('Estados de concesión', 'Grant states'),
  inheritedGrantBasis: l('Base de concesión', 'Grant basis'),
  subscriptionRefusalsHeading: l('Rechazos de suscripción', 'Subscription refusals'),
  tableCaptionSubscriptionRefusals: l(
    'Códigos de rechazo del ciclo de suscripción',
    'Subscription lifecycle refusal codes',
  ),
  subGuardRealGrant: l(
    'Una concesión con base distinta de SYNTHETIC_TEST o synthetic = false.',
    'A grant with a basis other than SYNTHETIC_TEST or synthetic = false.',
  ),
  subGuardActivation: l(
    'Activar una suscripción real sin facturación, autorización de compra y plan activo.',
    'Activating a real subscription without billing, checkout authorization and an active plan.',
  ),
  subGuardTestToReal: l(
    'Una suscripción de prueba sintética que produce una concesión real.',
    'A synthetic test subscription producing a real grant.',
  ),
  subGuardIllegalTransition: l(
    'Una transición fuera del ciclo de prueba.',
    'A transition outside the test lifecycle.',
  ),
  subscriptionNoCharge: l(
    'No existe ningún cargo recurrente real, ni renovación automática, ni derecho real. Esta pantalla no activa nada.',
    'No real recurring charge, automatic renewal or real entitlement exists. This screen activates nothing.',
  ),
  subscriptionFactsHeading: l('Hechos del ciclo de suscripción', 'Subscription lifecycle facts'),
  factSubscriptionCeiling: l('Techo', 'Ceiling'),
  factBillingImplemented: l('Facturación implementada', 'Billing implemented'),
  factCheckoutAuthorized: l('Compra autorizada', 'Checkout authorized'),
  factSyntheticOnly: l('Sólo concesiones sintéticas', 'Synthetic grants only'),
  factRealSubscriptions: l('Suscripciones reales activadas', 'Real subscriptions activated'),
  factRealEntitlements: l('Derechos reales concedidos', 'Real entitlements granted'),

  countersHeading: l('Contadores invariantes del contrato', 'Contract invariant counters'),
  countersIntro: l(
    'El contrato exige que estos cuatro contadores permanezcan en cero. No existe proveedor real ni almacén durable, por lo que son una invariante estructural y no una medición de producción.',
    'The contract requires these four counters to remain zero. No live provider and no durable store exist, so they are a structural invariant and not a production measurement.',
  ),
  counterRealOrders: l('Pedidos reales creados', 'Real orders created'),
  counterRealPayments: l('Pagos reales capturados', 'Real payments captured'),
  counterRealInvoices: l('Facturas legales emitidas', 'Legal invoices issued'),
  counterRealSubscriptions: l('Suscripciones reales activadas', 'Real subscriptions activated'),

  gatesHeading: l('Puertas externas (inmutables)', 'External gates (immutable)'),
  gatesIntro: l(
    'Las puertas se preservan abiertas. Ningún resultado interno de este hito las cierra, y una suite de pago simulada correcta no es evidencia de preparación de pago.',
    'The gates are preserved open. No internal result of this milestone closes them, and a passing simulated payment suite is not evidence of payment readiness.',
  ),

  limitationsHeading: l('Limitaciones declaradas', 'Declared limitations'),
  limitationNoProvider: l(
    'No hay proveedor real, ni acuerdo de comerciante, ni autorización de sandbox: el adaptador no realiza ninguna llamada de red.',
    'There is no live provider, merchant agreement or sandbox authorization: the adapter makes no network call.',
  ),
  limitationNoDurableDb: l(
    'No hay base de datos durable ni cuenta de cliente; el almacén de pruebas es en memoria.',
    'There is no durable database and no customer account; the test store is in memory.',
  ),
  limitationNoLegalIssuance: l(
    'No hay emisión legal de facturas, ni identidad legal, ni confirmación fiscal, ni numeración.',
    'There is no legal invoice issuance, legal identity, tax confirmation or numbering.',
  ),
  limitationNoRealSubscription: l(
    'No hay suscripción real, ni cargo recurrente, ni derecho real concedido.',
    'There is no real subscription, recurring charge or real entitlement grant.',
  ),
  limitationNoGateClosed: l(
    'Ninguna puerta externa se cierra; la publicación, el despliegue y la venta siguen sin autorización.',
    'No external gate is closed; publication, deployment and sale remain unauthorized.',
  ),

  provenanceHeading: l('Procedencia', 'Provenance'),
  provenanceIntro: l(
    'Los vocabularios y las decisiones se leen del dominio de transacciones y del motor de preparación; esta pantalla no los reescribe. Las siguientes fuentes son las que gobiernan lo que se muestra.',
    'The vocabularies and decisions are read from the transaction domain and the readiness engine; this screen does not rewrite them. The following sources govern what is displayed.',
  ),
  colSourcePath: l('Fuente', 'Source'),
  colSourceRole: l('Papel', 'Role'),
  sourceScope: l('Alcance, invariantes y puertas externas', 'Scope, invariants and external gates'),
  sourceArchitecture: l('Vocabularios y códigos asignados', 'Assigned vocabularies and codes'),
  sourceDomain: l(
    'Motor de compra, pago, webhook, factura y suscripción',
    'Checkout, payment, webhook, invoice and subscription engine',
  ),
  sourceReadiness: l('Única fuente de pedibilidad (MC-25)', 'Only source of orderability (MC-25)'),
  provenanceNoAuthority: l(
    'Esta pantalla no concede autorización comercial, no publica y no despliega nada.',
    'This screen grants no commercial authorization, publishes nothing and deploys nothing.',
  ),
} as const;

export type PaymentsLabelKey = keyof typeof PAYMENTS_LABELS;

/** Meaning label per payment state. */
export const PAYMENT_STATE_ROLE_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  CHECKOUT_PENDING: 'paymentStateCheckoutPending',
  SESSION_CREATED: 'paymentStateSessionCreated',
  AUTHORIZED: 'paymentStateAuthorized',
  CAPTURED: 'paymentStateCaptured',
  FAILED: 'paymentStateFailed',
  CANCELLED: 'paymentStateCancelled',
  REFUNDED: 'paymentStateRefunded',
  RECONCILIATION_REQUIRED: 'paymentStateReconciliationRequired',
};

/** Label per payment trigger. */
export const PAYMENT_TRIGGER_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  CREATE_SESSION: 'triggerCreateSession',
  CANCEL: 'triggerCancel',
  PROVIDER_AUTHORIZED: 'triggerAuthorize',
  PROVIDER_FAILED: 'triggerFail',
  PROVIDER_CAPTURED: 'triggerCapture',
  PROVIDER_REFUNDED: 'triggerRefund',
};

/** Label per webhook / reconciliation outcome. */
export const OUTCOME_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  ACCEPTED: 'outcomeAccepted',
  DUPLICATE_ABSORBED: 'outcomeDuplicate',
  REJECTED: 'outcomeRejected',
  RECONCILIATION_REQUIRED: 'outcomeReconciliationRequired',
  OK: 'outcomeAccepted',
};

/** Label per payment refusal code. */
export const PAYMENT_REFUSAL_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  UNKNOWN_PAYMENT_STATE: 'guardUnknownState',
  ILLEGAL_PAYMENT_TRANSITION: 'guardIllegalTransition',
  MUTATION_REJECTED: 'guardMutation',
  FORGED_PAYMENT_CONFIRMATION: 'guardForged',
  EXPIRED_CHECKOUT_CONFIRMATION: 'guardExpired',
  DOUBLE_REFUND_REJECTED: 'guardDoubleRefund',
};

/** Label per invoice refusal code. */
export const INVOICE_REFUSAL_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  INVOICE_LEGAL_ISSUANCE_PROHIBITED: 'invoiceGuardLegal',
  INVOICE_REQUIRES_LEGAL_IDENTITY: 'invoiceGuardIdentity',
  ILLEGAL_INVOICE_TRANSITION: 'invoiceGuardIllegal',
};

/** Label per invoice transition trigger. */
export const INVOICE_TRIGGER_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  CREATE_DRAFT: 'invoiceTriggerDraft',
};

/** Meaning label per subscription state. */
export const SUBSCRIPTION_STATE_ROLE_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  TEST_SUBSCRIPTION_DEFINED: 'subscriptionStateDefined',
  TEST_ENTITLEMENT_GRANTED: 'subscriptionStateGranted',
  TEST_ENTITLEMENT_EXPIRED: 'subscriptionStateExpired',
  TEST_ENTITLEMENT_REVOKED: 'subscriptionStateRevoked',
};

/** Label per subscription transition trigger. */
export const SUBSCRIPTION_TRIGGER_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  GRANT_TEST_ENTITLEMENT: 'subTriggerGrant',
  EXPIRE: 'subTriggerExpire',
  REVOKE: 'subTriggerRevoke',
};

/** Label per subscription refusal code. */
export const SUBSCRIPTION_REFUSAL_LABEL_KEYS: Readonly<Record<string, PaymentsLabelKey>> = {
  REAL_ENTITLEMENT_GRANT_PROHIBITED: 'subGuardRealGrant',
  SUBSCRIPTION_ACTIVATION_UNAUTHORIZED: 'subGuardActivation',
  REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED: 'subGuardTestToReal',
  ILLEGAL_SUBSCRIPTION_TRANSITION: 'subGuardIllegalTransition',
};

/** Verification-step label keys, in the domain's fail-closed order. */
export const WEBHOOK_ORDER_LABEL_KEYS: readonly PaymentsLabelKey[] = [
  'stepSignature',
  'stepTimestamp',
  'stepReplay',
  'stepBinding',
  'stepTransition',
];

/** Notice label keys, rendered in the limits region. */
export const PAYMENTS_NOTICE_KEYS: readonly PaymentsLabelKey[] = [
  'limitNoLiveProvider',
  'limitNoCardData',
  'limitNoRealOrder',
  'limitNoDurableStore',
  'limitGatesOpen',
];

/** Limitation label keys, rendered in the limitations section. */
export const PAYMENTS_LIMITATION_KEYS: readonly PaymentsLabelKey[] = [
  'limitationNoProvider',
  'limitationNoDurableDb',
  'limitationNoLegalIssuance',
  'limitationNoRealSubscription',
  'limitationNoGateClosed',
];

/** Invoice blocker label keys. */
export const INVOICE_BLOCKER_KEYS: readonly PaymentsLabelKey[] = [
  'blockLegalIdentity',
  'blockTaxConfirmation',
  'blockApprovedPrice',
  'blockNumberingAuthority',
];
