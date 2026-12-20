import type { CheckType, PlanId, ReasonCode, RecommendationKey, VerdictStatus } from '../types';

export interface CheckCardCopy {
  title: string;
  subtitle: string;
  note?: string;
}

export interface PlanCopy {
  name: string;
  audience: string;
  price: string;
  cadence: string;
  limitSummary: string;
  cta: string;
  features: string[];
}

export interface TranslationPack {
  brand: string;
  noticeBanner: string;
  languageLabel: string;
  nav: {
    check: string;
    howItWorks: string;
    roadmap: string;
    history: string;
    pricing: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    localPrivacyNote: string;
  };
  selectorTitle: string;
  selectorSubtitle: string;
  cards: Record<CheckType, CheckCardCopy>;
  form: {
    checkNow: string;
    reset: string;
    loadExample: string;
    exampleLabels: {
      safe: string;
      caution: string;
      danger: string;
    };
    optional: string;
    link: {
      urlLabel: string;
      urlPlaceholder: string;
      senderLabel: string;
      senderPlaceholder: string;
    };
    message: {
      senderLabel: string;
      senderPlaceholder: string;
      textLabel: string;
      textPlaceholder: string;
    };
    caller: {
      notice: string;
      numberLabel: string;
      numberPlaceholder: string;
      identityLabel: string;
      identityPlaceholder: string;
      requestLabel: string;
      requestPlaceholder: string;
      urgencyToggle: string;
      codeOrMoneyToggle: string;
    };
    payment: {
      recipientLabel: string;
      recipientPlaceholder: string;
      amountLabel: string;
      currencyLabel: string;
      methodLabel: string;
      methods: {
        bank_transfer: string;
        card: string;
        crypto: string;
        wallet: string;
        gift_card: string;
        wire: string;
      };
      referenceLabel: string;
      referencePlaceholder: string;
      firstTimeToggle: string;
    };
    qr: {
      payloadLabel: string;
      payloadPlaceholder: string;
      contextLabel: string;
      contextPlaceholder: string;
      uploadImage: string;
      decodingNote: string;
      decodeUnsupported: string;
      decodeFailed: string;
      decodedOk: string;
    };
    file: {
      dropTitle: string;
      dropSubtitle: string;
      orManual: string;
      nameLabel: string;
      namePlaceholder: string;
      sourceLabel: string;
      sourcePlaceholder: string;
      hashing: string;
      hashLabel: string;
      hashPrivacyNote: string;
    };
  };
  verdicts: Record<VerdictStatus, string>;
  verdictSubtitles: Record<VerdictStatus, string>;
  evaluation: {
    title: string;
    emptyTitle: string;
    emptySubtitle: string;
    verdictLabel: string;
    reasonsTitle: string;
    recommendationTitle: string;
    technicalTitle: string;
    fourFactorsTitle: string;
    factors: {
      q1: string;
      q2: string;
      q3: string;
      q4: string;
    };
  };
  recommendations: Record<RecommendationKey, string>;
  reasons: Record<ReasonCode, string>;
  factorText: {
    unknownSender: string;
    claimedSender: string;
    noClearRequest: string;
    localOnlyFile: string;
    riskLow: string;
    riskUnknown: string;
    riskElevated: string;
    riskCritical: string;
  };
  roadmap: {
    title: string;
    subtitle: string;
    levels: {
      step: string;
      title: string;
      status: string;
      description: string;
      capabilities: string[];
    }[];
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    clearAll: string;
    emptyTitle: string;
    emptySubtitle: string;
    reopen: string;
    remove: string;
    storedLocally: string;
    recordsCount: string;
  };
  pricing: {
    title: string;
    subtitle: string;
    localNotice: string;
    currentPlan: string;
    selectedConfirmation: string;
    close: string;
    comparisonTitle: string;
    comparisonCols: {
      feature: string;
      free: string;
      pro: string;
      family: string;
      business: string;
    };
    comparisonRows: {
      label: string;
      free: string;
      pro: string;
      family: string;
      business: string;
    }[];
    plans: Record<PlanId, PlanCopy>;
  };
  footer: {
    disclaimer: string;
    localStorageNote: string;
    openPricing: string;
    backToTop: string;
  };
}
