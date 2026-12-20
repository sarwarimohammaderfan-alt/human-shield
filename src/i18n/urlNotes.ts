import type { LanguageCode } from '../types';

export interface UrlSignalNotes {
  hiddenShortener: string;
  userinfoRealHost: string;
  rawIpLabel: string;
  homographLabel: string;
  excessiveLabelsSuffix: string;
}

export const URL_SIGNAL_NOTES: Record<LanguageCode, UrlSignalNotes> = {
  en: {
    hiddenShortener: 'Hidden destination (unverified short link)',
    userinfoRealHost: 'Real host after @:',
    rawIpLabel: 'Direct IP address (unverified host)',
    homographLabel: 'Punycode / IDN homograph',
    excessiveLabelsSuffix: 'labels',
  },
  fa: {
    hiddenShortener: 'مقصد پنهان (لینک کوتاه تایید نشده)',
    userinfoRealHost: 'میزبان واقعی پس از @:',
    rawIpLabel: 'آدرس IP مستقیم (میزبان تایید نشده)',
    homographLabel: 'Punycode / دامنه هم‌شکل جعلی',
    excessiveLabelsSuffix: 'بخش',
  },
  ar: {
    hiddenShortener: 'وجهة مخفية (رابط مختصر غير موثق)',
    userinfoRealHost: 'المضيف الحقيقي بعد @:',
    rawIpLabel: 'عنوان IP مباشر (مضيف غير موثق)',
    homographLabel: 'Punycode / نطاق مقلد',
    excessiveLabelsSuffix: 'أجزاء',
  },
  ur: {
    hiddenShortener: 'خفیہ منزل (غیر تصدیق شدہ مختصر لنک)',
    userinfoRealHost: '@ کے بعد اصل ہوسٹ:',
    rawIpLabel: 'براہ راست IP پتہ (غیر تصدیق شدہ)',
    homographLabel: 'Punycode / مشابہ جعلی ڈومین',
    excessiveLabelsSuffix: 'حصے',
  },
  tr: {
    hiddenShortener: 'Gizli hedef (doğrulanmamış kısa bağlantı)',
    userinfoRealHost: '@ sonrasındaki gerçek ana bilgisayar:',
    rawIpLabel: 'Doğrudan IP adresi (doğrulanmamış)',
    homographLabel: 'Punycode / benzer karakterli alan adı',
    excessiveLabelsSuffix: 'etiket',
  },
  de: {
    hiddenShortener: 'Verstecktes Ziel (unverifizierter Kurzlink)',
    userinfoRealHost: 'Echter Host nach @:',
    rawIpLabel: 'Direkte IP-Adresse (unverifizierter Host)',
    homographLabel: 'Punycode / IDN-Homograph',
    excessiveLabelsSuffix: 'Ebenen',
  },
  fr: {
    hiddenShortener: 'Destination masquée (lien raccourci non vérifié)',
    userinfoRealHost: 'Véritable hôte après @ :',
    rawIpLabel: 'Adresse IP directe (hôte non vérifié)',
    homographLabel: 'Punycode / homographe IDN',
    excessiveLabelsSuffix: 'niveaux',
  },
  es: {
    hiddenShortener: 'Destino oculto (enlace corto sin verificar)',
    userinfoRealHost: 'Host real tras @:',
    rawIpLabel: 'Dirección IP directa (no verificada)',
    homographLabel: 'Punycode / homógrafo IDN',
    excessiveLabelsSuffix: 'etiquetas',
  },
  pt: {
    hiddenShortener: 'Destino oculto (link curto não verificado)',
    userinfoRealHost: 'Host real após @:',
    rawIpLabel: 'Endereço IP direto (não verificado)',
    homographLabel: 'Punycode / homógrafo IDN',
    excessiveLabelsSuffix: 'níveis',
  },
  it: {
    hiddenShortener: 'Destinazione nascosta (link breve non verificato)',
    userinfoRealHost: 'Host reale dopo @:',
    rawIpLabel: 'Indirizzo IP diretto (non verificato)',
    homographLabel: 'Punycode / omografo IDN',
    excessiveLabelsSuffix: 'livelli',
  },
  ru: {
    hiddenShortener: 'Скрытое назначение (непроверенная короткая ссылка)',
    userinfoRealHost: 'Настоящий хост после @:',
    rawIpLabel: 'Прямой IP-адрес (непроверенный хост)',
    homographLabel: 'Punycode / IDN-омограф',
    excessiveLabelsSuffix: 'уровней',
  },
  zh: {
    hiddenShortener: '隐藏目标（未验证的短链接）',
    userinfoRealHost: '@ 后的真实主机：',
    rawIpLabel: '直接 IP 地址（未验证主机）',
    homographLabel: 'Punycode / 国际化仿冒域名',
    excessiveLabelsSuffix: '级标签',
  },
  ja: {
    hiddenShortener: '隠れた宛先（未確認の短縮リンク）',
    userinfoRealHost: '@ の後の実際のホスト:',
    rawIpLabel: '直接 IP アドレス（未確認ホスト）',
    homographLabel: 'Punycode / IDN 類似文字ドメイン',
    excessiveLabelsSuffix: '階層',
  },
  ko: {
    hiddenShortener: '숨겨진 목적지 (미확인 단축 링크)',
    userinfoRealHost: '@ 뒤의 실제 호스트:',
    rawIpLabel: '직접 IP 주소 (미확인 호스트)',
    homographLabel: 'Punycode / 유사 문자 도메인',
    excessiveLabelsSuffix: '단계',
  },
  hi: {
    hiddenShortener: 'छिपा हुआ गंतव्य (असत्यापित शॉर्ट लिंक)',
    userinfoRealHost: '@ के बाद वास्तविक होस्ट:',
    rawIpLabel: 'सीधा IP पता (असत्यापित होस्ट)',
    homographLabel: 'Punycode / समान दिखने वाला डोमेन',
    excessiveLabelsSuffix: 'स्तर',
  },
};
