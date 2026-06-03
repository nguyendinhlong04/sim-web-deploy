export type AreaCheckService = "softbank_hikari" | "softbank_air";
export type AreaCheckHousingType = "apartment" | "house";

export type AreaCheckState =
  | "INIT"
  | "SERVICE_SELECTED"
  | "SEARCHING_POSTAL"
  | "ADDRESS_CANDIDATES_READY"
  | "BANCHI_INPUT_REQUIRED"
  | "RESOLVING_RESULT"
  | "RESULT_READY"
  | "FAILED";

export type AreaCheckAction =
  | "SEARCH_BY_POSTAL"
  | "SELECT_ADDRESS_CANDIDATE"
  | "INPUT_ADDRESS_NUM"
  | "GO_BACK";

export type AreaCheckResultStatus = "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN";

export type AreaCheckFallbackType =
  | "OPEN_UPSTREAM"
  | "RETRY_LATER"
  | "CONTACT_SUPPORT";

export type AreaCheckFallback = {
  type: AreaCheckFallbackType;
  message: string;
  upstreamUrl: string;
  prefill?: {
    service?: AreaCheckService;
    housingType?: AreaCheckHousingType;
    postalCode?: string;
  };
};

export type AreaCheckErrorCode =
  | "FEATURE_DISABLED"
  | "VALIDATION_ERROR"
  | "SESSION_NOT_FOUND"
  | "SESSION_EXPIRED"
  | "INVALID_STATE_TRANSITION"
  | "CONCURRENT_STEP_RUNNING"
  | "NO_ADDRESS_FOUND"
  | "UPSTREAM_TIMEOUT"
  | "UPSTREAM_CHANGED"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "INTERNAL_ERROR";

export type AddressCandidate = {
  id: string;
  label: string;
};

export type FletsProvider = "ntt_east" | "ntt_west";

// Serializable upstream state. For West this is the whole flow (cookies + csrf +
// accumulated selection) so any instance can continue via pure-node fetch. For
// East it is just the selection path (the live browser page stays instance-local).
export type AreaCheckUpstream = {
  cookies?: string;
  csrf?: string;
  sel?: Record<string, string>;
  level?: string;
  chomeList?: Array<Record<string, string>>;
  eastPath?: string[];
  // Residential proxy URL (with creds) this session's NTT traffic routes through.
  // Carried in the encrypted state token so every pure-node step uses the same IP.
  proxyUrl?: string;
};

export type ServiceResult = {
  serviceName: string;
  status: AreaCheckResultStatus;
  statusText: string;
};

export type AreaCheckResult = {
  status: AreaCheckResultStatus;
  title: string;
  details: string[];
  serviceResults: ServiceResult[];
  sourceUrl: string;
};

export type AreaCheckSession = {
  id: string;
  locale: string;
  service: AreaCheckService;
  housingType: AreaCheckHousingType;
  state: AreaCheckState;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
  lock: boolean;
  provider?: FletsProvider;
  postalCode?: string;
  addressCandidates?: AddressCandidate[];
  selectedCandidateId?: string;
  result?: AreaCheckResult;
  upstream?: AreaCheckUpstream;
  lastErrorCode?: AreaCheckErrorCode;
  lastRawTextSnippet?: string;
  lastRawHtmlSnippet?: string;
};

export type AreaCheckErrorResponse = {
  errorCode: AreaCheckErrorCode;
  message: string;
  state?: AreaCheckState;
  retryable: boolean;
  fallback?: AreaCheckFallback;
};
