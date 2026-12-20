import type { LanguageCode } from '../types';

export interface PolicyCopy {
  feedbackEmailLabel: string;
  feedbackEmailNote: string;
  proSupportFeature: string;
  settlementHeading: string;
  settlementText: string;
  supportRowLabel: string;
  supportFree: string;
  supportPro: string;
  supportFamily: string;
  supportBusiness: string;
}

export const POLICY_COPY: Record<LanguageCode, PolicyCopy> = {
  en: {
    feedbackEmailLabel: 'Send text-only email feedback',
    feedbackEmailNote: 'Text-only feedback via email (no voice calls)',
    proSupportFeature: 'Text-only email support (no voice calls)',
    settlementHeading: 'Verification & settlements',
    settlementText:
      'Settlements are processed only after official verification via licensed MoneyGram pickup or incoming bank SWIFT transfer.',
    supportRowLabel: 'Support channel',
    supportFree: 'Self-serve / text-only email feedback',
    supportPro: 'Text-only email support (no voice calls)',
    supportFamily: 'Text-only email support (no voice calls)',
    supportBusiness: 'Priority text-only email & onboarding',
  },
  fa: {
    feedbackEmailLabel: 'ارسال بازخورد متنی با ایمیل',
    feedbackEmailNote: 'بازخورد فقط به‌صورت متنی از طریق ایمیل (بدون تماس صوتی)',
    proSupportFeature: 'پشتیبانی متنی با ایمیل (بدون تماس صوتی)',
    settlementHeading: 'تایید و تسویه‌حساب‌ها',
    settlementText:
      'تسویه‌حساب‌ها فقط پس از تایید رسمی از طریق تحویل مجاز MoneyGram یا حواله بانکی ورودی SWIFT انجام می‌شود.',
    supportRowLabel: 'کانال پشتیبانی',
    supportFree: 'خودخدمت / بازخورد متنی با ایمیل',
    supportPro: 'پشتیبانی متنی ایمیل (بدون تماس صوتی)',
    supportFamily: 'پشتیبانی متنی ایمیل (بدون تماس صوتی)',
    supportBusiness: 'پشتیبانی متنی اولویت‌دار ایمیل',
  },
  ar: {
    feedbackEmailLabel: 'إرسال ملاحظات نصية عبر البريد الإلكتروني',
    feedbackEmailNote: 'ملاحظات نصية فقط عبر البريد الإلكتروني (دون مكالمات صوتية)',
    proSupportFeature: 'دعم نصي عبر البريد الإلكتروني (دون مكالمات صوتية)',
    settlementHeading: 'التحقق والتسويات',
    settlementText:
      'تتم معالجة التسويات فقط بعد التحقق الرسمي عبر استلام MoneyGram المرخّص أو تحويل بنكي وارد عبر SWIFT.',
    supportRowLabel: 'قناة الدعم',
    supportFree: 'خدمة ذاتية / ملاحظات نصية بالبريد',
    supportPro: 'دعم نصي بالبريد الإلكتروني (دون مكالمات صوتية)',
    supportFamily: 'دعم نصي بالبريد الإلكتروني (دون مكالمات صوتية)',
    supportBusiness: 'دعم نصي ذو أولوية عبر البريد الإلكتروني',
  },
  ur: {
    feedbackEmailLabel: 'ای میل کے ذریعے تحریری رائے بھیجیں',
    feedbackEmailNote: 'صرف تحریری ای میل فیڈبیک (کوئی وائس کال نہیں)',
    proSupportFeature: 'صرف تحریری ای میل سپورٹ (کوئی وائس کال نہیں)',
    settlementHeading: 'تصدیق اور ادائیگیاں',
    settlementText:
      'ادائیگیوں کا تصفیہ صرف لائسنس یافتہ MoneyGram پک اپ یا موصول ہونے والے بینک SWIFT ٹرانسفر کے ذریعے باضابطہ تصدیق کے بعد کیا جاتا ہے۔',
    supportRowLabel: 'سپورٹ چینل',
    supportFree: 'سیلف سروس / تحریری ای میل رائے',
    supportPro: 'تحریری ای میل سپورٹ (کوئی وائس کال نہیں)',
    supportFamily: 'تحریری ای میل سپورٹ (کوئی وائس کال نہیں)',
    supportBusiness: 'ترجیحی تحریری ای میل سپورٹ',
  },
  tr: {
    feedbackEmailLabel: 'Yalnızca metin e-posta geri bildirimi gönder',
    feedbackEmailNote: 'E-posta ile yalnızca yazılı geri bildirim (sesli arama yok)',
    proSupportFeature: 'Yalnızca yazılı e-posta desteği (sesli arama yok)',
    settlementHeading: 'Doğrulama ve ödemeler',
    settlementText:
      'Ödemeler yalnızca lisanslı MoneyGram teslimatı veya gelen banka SWIFT transferi üzerinden resmi doğrulama sonrasında işlenir.',
    supportRowLabel: 'Destek kanalı',
    supportFree: 'Self-servis / yazılı e-posta geri bildirimi',
    supportPro: 'Yazılı e-posta desteği (sesli arama yok)',
    supportFamily: 'Yazılı e-posta desteği (sesli arama yok)',
    supportBusiness: 'Öncelikli yazılı e-posta desteği',
  },
  de: {
    feedbackEmailLabel: 'Text-Feedback per E-Mail senden',
    feedbackEmailNote: 'Ausschließlich schriftliches Feedback per E-Mail (keine Sprachanrufe)',
    proSupportFeature: 'Textbasierter E-Mail-Support (keine Sprachanrufe)',
    settlementHeading: 'Verifizierung & Auszahlungen',
    settlementText:
      'Abrechnungen erfolgen ausschließlich nach offizieller Verifizierung über eine lizenzierte MoneyGram-Abholung oder eine eingehende Bank-SWIFT-Überweisung.',
    supportRowLabel: 'Support-Kanal',
    supportFree: 'Selbsthilfe / Text-Feedback per E-Mail',
    supportPro: 'Textbasierter E-Mail-Support (keine Anrufe)',
    supportFamily: 'Textbasierter E-Mail-Support (keine Anrufe)',
    supportBusiness: 'Priorisierter E-Mail-Support (Text)',
  },
  fr: {
    feedbackEmailLabel: 'Envoyer un avis écrit par e-mail',
    feedbackEmailNote: 'Retours écrits uniquement par e-mail (aucun appel vocal)',
    proSupportFeature: 'Support écrit par e-mail uniquement (sans appels vocaux)',
    settlementHeading: 'Vérification et règlements',
    settlementText:
      'Les règlements sont traités uniquement après vérification officielle via un retrait MoneyGram agréé ou un virement bancaire entrant SWIFT.',
    supportRowLabel: 'Canal d’assistance',
    supportFree: 'Autonomie / avis écrit par e-mail',
    supportPro: 'Support écrit par e-mail (sans appels)',
    supportFamily: 'Support écrit par e-mail (sans appels)',
    supportBusiness: 'Support écrit prioritaire par e-mail',
  },
  es: {
    feedbackEmailLabel: 'Enviar comentarios por correo (solo texto)',
    feedbackEmailNote: 'Comentarios por correo solo en texto (sin llamadas de voz)',
    proSupportFeature: 'Soporte por correo solo texto (sin llamadas de voz)',
    settlementHeading: 'Verificación y liquidaciones',
    settlementText:
      'Las liquidaciones se procesan solo tras verificación oficial mediante cobro autorizado por MoneyGram o transferencia bancaria entrante SWIFT.',
    supportRowLabel: 'Canal de soporte',
    supportFree: 'Autoservicio / correo solo texto',
    supportPro: 'Soporte por correo solo texto (sin llamadas)',
    supportFamily: 'Soporte por correo solo texto (sin llamadas)',
    supportBusiness: 'Soporte prioritario por correo solo texto',
  },
  pt: {
    feedbackEmailLabel: 'Enviar feedback por e-mail (somente texto)',
    feedbackEmailNote: 'Feedback apenas em texto por e-mail (sem chamadas de voz)',
    proSupportFeature: 'Suporte por e-mail somente texto (sem chamadas de voz)',
    settlementHeading: 'Verificação e liquidações',
    settlementText:
      'As liquidações são processadas somente após verificação oficial via retirada licenciada MoneyGram ou transferência bancária recebida SWIFT.',
    supportRowLabel: 'Canal de suporte',
    supportFree: 'Autoatendimento / e-mail somente texto',
    supportPro: 'Suporte por e-mail somente texto (sem chamadas)',
    supportFamily: 'Suporte por e-mail somente texto (sem chamadas)',
    supportBusiness: 'Suporte prioritário por e-mail somente texto',
  },
  it: {
    feedbackEmailLabel: 'Invia feedback testuale via email',
    feedbackEmailNote: 'Feedback solo testuale via email (nessuna chiamata vocale)',
    proSupportFeature: 'Supporto email solo testuale (nessuna chiamata vocale)',
    settlementHeading: 'Verifica e pagamenti',
    settlementText:
      'I regolamenti vengono elaborati solo dopo verifica ufficiale tramite ritiro autorizzato MoneyGram o bonifico bancario in entrata SWIFT.',
    supportRowLabel: 'Canale di supporto',
    supportFree: 'Autonomo / feedback email testuale',
    supportPro: 'Supporto email solo testo (nessuna chiamata)',
    supportFamily: 'Supporto email solo testo (nessuna chiamata)',
    supportBusiness: 'Supporto email testuale prioritario',
  },
  ru: {
    feedbackEmailLabel: 'Отправить текстовый отзыв на email',
    feedbackEmailNote: 'Только текстовая обратная связь по email (без голосовых звонков)',
    proSupportFeature: 'Текстовая поддержка по email (без голосовых звонков)',
    settlementHeading: 'Верификация и расчёты',
    settlementText:
      'Расчёты обрабатываются только после официальной проверки через лицензированное получение MoneyGram или входящий банковский перевод SWIFT.',
    supportRowLabel: 'Канал поддержки',
    supportFree: 'Самообслуживание / текстовый email-отзыв',
    supportPro: 'Текстовая email-поддержка (без звонков)',
    supportFamily: 'Текстовая email-поддержка (без звонков)',
    supportBusiness: 'Приоритетная текстовая email-поддержка',
  },
  zh: {
    feedbackEmailLabel: '通过电子邮件发送文字反馈',
    feedbackEmailNote: '仅限电子邮件文字反馈（不提供语音通话）',
    proSupportFeature: '仅限文字邮件支持（无语音通话）',
    settlementHeading: '验证与结算说明',
    settlementText:
      '结算仅在通过持牌 MoneyGram 线下取款或银行入账 SWIFT 电汇完成官方验证后处理。',
    supportRowLabel: '支持渠道',
    supportFree: '自助使用 / 文字邮件反馈',
    supportPro: '仅限文字邮件支持（无语音通话）',
    supportFamily: '仅限文字邮件支持（无语音通话）',
    supportBusiness: '优先文字邮件支持与对接',
  },
  ja: {
    feedbackEmailLabel: 'テキストのみでメール送信',
    feedbackEmailNote: 'フィードバックはメール（テキストのみ・音声通話不可）',
    proSupportFeature: 'テキストのみのメールサポート（音声通話なし）',
    settlementHeading: '本人確認および決済',
    settlementText:
      '決済は、正規の MoneyGram 受取または銀行の SWIFT 被仕向送金による公式確認後にのみ処理されます。',
    supportRowLabel: 'サポート窓口',
    supportFree: 'セルフ利用 / メール（テキストのみ）',
    supportPro: 'メールサポート（テキストのみ・通話なし）',
    supportFamily: 'メールサポート（テキストのみ・通話なし）',
    supportBusiness: '優先テキストメールサポート',
  },
  ko: {
    feedbackEmailLabel: '텍스트 전용 이메일 의견 보내기',
    feedbackEmailNote: '이메일 텍스트 전용 피드백 (음성 통화 미지원)',
    proSupportFeature: '텍스트 전용 이메일 지원 (음성 통화 없음)',
    settlementHeading: '확인 및 정산 안내',
    settlementText:
      '정산은 공식 확인 후 인가된 MoneyGram 수령 또는 입금 은행 SWIFT 송금을 통해서만 처리됩니다.',
    supportRowLabel: '지원 채널',
    supportFree: '셀프 이용 / 텍스트 이메일 의견',
    supportPro: '텍스트 이메일 지원 (음성 통화 없음)',
    supportFamily: '텍스트 이메일 지원 (음성 통화 없음)',
    supportBusiness: '우선 텍스트 이메일 지원',
  },
  hi: {
    feedbackEmailLabel: 'केवल टेक्स्ट ईमेल फ़ीडबैक भेजें',
    feedbackEmailNote: 'ईमेल द्वारा केवल टेक्स्ट फ़ीडबैक (कोई वॉइस कॉल नहीं)',
    proSupportFeature: 'केवल टेक्स्ट ईमेल सहायता (कोई वॉइस कॉल नहीं)',
    settlementHeading: 'सत्यापन और भुगतान निपटान',
    settlementText:
      'निपटान केवल लाइसेंस प्राप्त MoneyGram पिकअप या आने वाले बैंक SWIFT ट्रांसफ़र के माध्यम से आधिकारिक सत्यापन के बाद ही संसाधित किया जाता है।',
    supportRowLabel: 'सहायता माध्यम',
    supportFree: 'स्वयं उपयोग / टेक्स्ट ईमेल फ़ीडबैक',
    supportPro: 'केवल टेक्स्ट ईमेल सहायता (वॉइस कॉल नहीं)',
    supportFamily: 'केवल टेक्स्ट ईमेल सहायता (वॉइस कॉल नहीं)',
    supportBusiness: 'प्राथमिकता टेक्स्ट ईमेल सहायता',
  },
};

export const FEEDBACK_EMAIL = 'sarwarimohammaderfan@gmail.com';
